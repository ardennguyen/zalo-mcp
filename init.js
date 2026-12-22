'use strict';
// `zalo-mcp init`: put the engine's Agent Skills and an MCP client's config where each AI client reads them.
// It only writes files the user asked for, never starts the server, and never prints a token.
//
//   zalo-mcp init --skills claude|agents|both [--scope project|user] [--dir <path>] [--only a,b] [--cli]
//   zalo-mcp init --client claude|codex|antigravity [--scope project|user] [--dir <path>] [--name zalo]
//                 [--account <id>] [--url <https://host/mcp> [--token-env ZALO_MCP_TOKEN]] [--force]
const fs = require('fs');
const os = require('os');
const path = require('path');

const USAGE = `Usage:
  zalo-mcp init --skills claude|agents|both [--scope project|user] [--dir <path>] [--only <skill,...>] [--cli]
  zalo-mcp init --client claude|codex|antigravity [--scope project|user] [--dir <path>] [--name zalo]
                [--account <id>] [--url <https://host/mcp> [--token-env ZALO_MCP_TOKEN]] [--force]

  --skills   copy the engine's skills to .claude/skills (claude: Claude Code), .agents/skills (agents: Codex,
             Antigravity) or both
  --client   add this server to the client's MCP config (repeat it, or give a comma list, for several)
  --scope    project (default: the folder --dir names, else the current one) or user (your home folder)
  --dir      the project folder to write into
  --only     only these skills (by folder name; naming zalo-cli installs it)
  --cli      also install zalo-cli, the skill for an agent in a shell; an MCP client does not need it
  --name     the server's name in the client (default zalo; letters, digits and - only)
  --account  the account the server serves (stdio): passed to zalo-mcp as --account
  --url      serve over HTTP instead: the server's MCP address; the bearer token comes from --token-env
  --force    replace a server entry of the same name, or a skill folder that is not one of these skills`;

// zalo_wait_for_message waits up to 300 s; a client timeout must outlast it.
const TOOL_TIMEOUT_SEC = 330;
// Reads that change nothing on Zalo: the configs let them run without asking.
const READ_TOOLS = [
  'zalo_get_messages', 'zalo_wait_for_message', 'zalo_mark_read', 'zalo_list_threads', 'zalo_list_conversations',
  'zalo_search_threads', 'zalo_get_history', 'zalo_search_messages', 'zalo_get_group_members', 'zalo_lookup_user',
  'zalo_view_media', 'zalo_coverage', 'zalo_sync_status',
];

class InitError extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

function parseArgs(argv) {
  const opts = { skills: null, clients: [], scope: 'project', dir: null, only: null, cli: false, name: 'zalo', account: null,
    url: null, tokenEnv: 'ZALO_MCP_TOKEN', force: false, help: false };
  const value = (i, flag) => {
    const v = argv[i + 1];
    if (v === undefined || v.startsWith('--')) throw new InitError(`${flag} needs a value.\n\n${USAGE}`, 2);
    return v;
  };
  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    let inline;
    const eq = arg.indexOf('=');
    if (arg.startsWith('--') && eq > 0) {
      inline = arg.slice(eq + 1);
      arg = arg.slice(0, eq);
    }
    const take = () => (inline !== undefined ? inline : (i++, value(i - 1, arg)));
    switch (arg) {
      case '--skills': opts.skills = take(); break;
      case '--client': opts.clients.push(...take().split(',').filter(Boolean)); break;
      case '--scope': opts.scope = take(); break;
      case '--dir': opts.dir = take(); break;
      case '--only': opts.only = take().split(',').filter(Boolean); break;
      case '--name': opts.name = take(); break;
      case '--account': opts.account = take(); break;
      case '--url': opts.url = take(); break;
      case '--token-env': opts.tokenEnv = take(); break;
      case '--force': opts.force = true; break;
      case '--cli': opts.cli = true; break;
      case '-h': case '--help': opts.help = true; break;
      default: throw new InitError(`Unknown option for init: ${argv[i]}\n\n${USAGE}`, 2);
    }
  }
  if (opts.help) return opts;
  if (opts.cli && !opts.skills) throw new InitError(`--cli goes with --skills.\n\n${USAGE}`, 2);
  if (!opts.skills && !opts.clients.length) throw new InitError(`Say what to set up: --skills and/or --client.\n\n${USAGE}`, 2);
  if (opts.skills && !['claude', 'agents', 'both'].includes(opts.skills)) {
    throw new InitError(`--skills takes claude, agents or both, not ${opts.skills}.`, 2);
  }
  for (const c of opts.clients) {
    if (!['claude', 'codex', 'antigravity'].includes(c)) {
      throw new InitError(`--client takes claude, codex or antigravity, not ${c}.`, 2);
    }
  }
  if (!['project', 'user'].includes(opts.scope)) throw new InitError(`--scope takes project or user, not ${opts.scope}.`, 2);
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(opts.name)) {
    throw new InitError('--name takes lowercase letters, digits and - (some clients refuse _ in a server name).', 2);
  }
  if (opts.account !== null && !/^[1-9][0-9]*$/.test(opts.account)) {
    throw new InitError('--account requires one full numeric account ID (not a name or alias).', 2);
  }
  if (opts.url !== null) {
    let u;
    try { u = new URL(opts.url); } catch { throw new InitError(`--url is not a URL: ${opts.url}`, 2); }
    if (!['http:', 'https:'].includes(u.protocol)) throw new InitError('--url must be an http(s) address.', 2);
    if (opts.account !== null) throw new InitError('--account is for a local (stdio) server; an HTTP server serves its own account.', 2);
  }
  if (!/^[A-Z_][A-Z0-9_]*$/.test(opts.tokenEnv)) throw new InitError('--token-env takes an environment variable name.', 2);
  return opts;
}

const projectDir = (opts) => path.resolve(opts.dir || process.cwd());
const baseDir = (opts) => (opts.scope === 'user' && !opts.dir ? os.homedir() : projectDir(opts));
const shown = (p) => {
  const home = os.homedir();
  return p.startsWith(home + path.sep) ? `~${path.sep}${path.relative(home, p)}` : p;
};

/** The `name:` a SKILL.md declares, or null. */
function skillName(file) {
  try {
    const m = /^---\r?\n[\s\S]*?^name:\s*(\S+)\s*$/m.exec(fs.readFileSync(file, 'utf8'));
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/**
 * Whether a skill is for shell use rather than for an MCP client: its frontmatter metadata (one line of JSON) says
 * "mcp": "false", as the engine's zalo-cli does (the engine does not serve such a skill over MCP either). zalo-cli
 * counts as one by name too, for engines released before the marker.
 */
function cliSkill(name, file) {
  if (name === 'zalo-cli') return true;
  try {
    const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(file, 'utf8'));
    const line = fm && /^metadata:[ \t]*(\{.*\})[ \t]*$/m.exec(fm[1]);
    return Boolean(line) && JSON.parse(line[1]).mcp === 'false';
  } catch {
    return false;
  }
}

function installSkills(opts, engineDir, out) {
  const src = path.join(engineDir, 'skills');
  let version = '?';
  try { version = JSON.parse(fs.readFileSync(path.join(engineDir, 'package.json'), 'utf8')).version || '?'; } catch { /* shown as ? */ }
  if (!fs.existsSync(src)) {
    throw new InitError(`The installed engine (zalo-agent-cli ${version}) ships no skills/ folder. Update zalo-mcp to a version whose engine has them.`);
  }
  const all = fs.readdirSync(src, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(src, e.name, 'SKILL.md')))
    .map((e) => e.name)
    .sort();
  const unknown = (opts.only || []).filter((n) => !all.includes(n));
  if (unknown.length) throw new InitError(`No such skill: ${unknown.join(', ')}. The engine has: ${all.join(', ')}.`, 2);
  // By default the skills for MCP clients; a skill for shell use (zalo-cli) only with --cli or by name in --only.
  const chosen = opts.only
    ? all.filter((n) => opts.only.includes(n))
    : all.filter((n) => opts.cli || !cliSkill(n, path.join(src, n, 'SKILL.md')));
  const roots = { claude: ['.claude'], agents: ['.agents'], both: ['.claude', '.agents'] }[opts.skills];
  for (const root of roots) {
    const dest = path.join(baseDir(opts), root, 'skills');
    // Check every folder before writing any, so a refusal leaves nothing half done.
    for (const name of chosen) {
      const target = path.join(dest, name);
      if (fs.existsSync(target) && skillName(path.join(target, 'SKILL.md')) !== name && !opts.force) {
        throw new InitError(`${shown(target)} exists and is not this skill; --force replaces it.`);
      }
    }
    for (const name of chosen) {
      const target = path.join(dest, name);
      fs.rmSync(target, { recursive: true, force: true });
      fs.mkdirSync(dest, { recursive: true });
      fs.cpSync(path.join(src, name), target, { recursive: true });
    }
    out.push(`Skills (${chosen.length}, engine ${version}) -> ${shown(dest)}: ${chosen.join(', ')}`);
  }
}

function readJson(file) {
  if (!fs.existsSync(file)) return {};
  const text = fs.readFileSync(file, 'utf8');
  if (!text.trim()) return {};
  try {
    const v = JSON.parse(text);
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
  } catch { /* reported below */ }
  throw new InitError(`${shown(file)} is not a JSON object; fix or move it first (nothing was changed).`);
}

function writeServerJson(file, name, entry, force, mode) {
  const cfg = readJson(file);
  const servers = cfg.mcpServers && typeof cfg.mcpServers === 'object' ? cfg.mcpServers : {};
  if (servers[name] && !force) throw new InitError(`${shown(file)} already has a server named ${name}; --force replaces it, --name picks another.`);
  cfg.mcpServers = { ...servers, [name]: entry };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(cfg, null, 2)}\n`, mode ? { mode } : undefined);
  if (mode) fs.chmodSync(file, mode);
}

const stdioArgs = (opts) => (opts.account ? ['--account', opts.account] : []);

function clientClaude(opts, out) {
  if (opts.scope === 'user') {
    const cmd = opts.url
      ? `claude mcp add --scope user --transport http ${opts.name} ${opts.url} --header "Authorization: Bearer $${opts.tokenEnv}"`
      : `claude mcp add --scope user ${opts.name} -- zalo-mcp${stdioArgs(opts).map((a) => ` ${a}`).join('')}`;
    out.push(`Claude Code keeps user-scope servers in its own settings; run:\n  ${cmd}`);
    return;
  }
  const file = path.join(projectDir(opts), '.mcp.json');
  const entry = opts.url
    ? { type: 'http', url: opts.url, headers: { Authorization: `Bearer \${${opts.tokenEnv}}` } }
    : { command: 'zalo-mcp', args: stdioArgs(opts) };
  writeServerJson(file, opts.name, entry, opts.force);
  out.push(`Claude Code: server ${opts.name} -> ${shown(file)}${opts.url ? ` (token from $${opts.tokenEnv})` : ''}`);
}

const tomlString = (s) => JSON.stringify(s);
const tomlHeader = (line) => {
  const m = /^\s*\[\[?\s*([^\]]+?)\s*\]\]?\s*(#.*)?$/.exec(line);
  return m ? m[1] : null;
};

function codexBlock(opts) {
  const t = `mcp_servers.${opts.name}`;
  const lines = [`[${t}]`];
  if (opts.url) {
    lines.push(`url = ${tomlString(opts.url)}`, `bearer_token_env_var = ${tomlString(opts.tokenEnv)}`);
  } else {
    lines.push('command = "zalo-mcp"', `args = [${stdioArgs(opts).map(tomlString).join(', ')}]`);
  }
  lines.push(`tool_timeout_sec = ${TOOL_TIMEOUT_SEC}`, 'startup_timeout_sec = 30', 'default_tools_approval_mode = "writes"');
  for (const tool of READ_TOOLS) lines.push('', `[${t}.tools.${tool}]`, 'approval_mode = "approve"');
  return lines.join('\n');
}

function clientCodex(opts, out) {
  const home = process.env.CODEX_HOME ? path.resolve(process.env.CODEX_HOME) : path.join(os.homedir(), '.codex');
  const file = opts.scope === 'user' && !opts.dir ? path.join(home, 'config.toml') : path.join(baseDir(opts), '.codex', 'config.toml');
  const own = `mcp_servers.${opts.name}`;
  const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const lines = text.split(/\r?\n/);
  const ours = (h) => h === own || h.startsWith(`${own}.`);
  if (lines.some((l) => { const h = tomlHeader(l); return h && ours(h); })) {
    if (!opts.force) throw new InitError(`${shown(file)} already has [${own}]; --force replaces it, --name picks another.`);
  }
  // Drop our server's tables (with --force); keep everything else as written.
  const kept = [];
  let skipping = false;
  for (const l of lines) {
    const h = tomlHeader(l);
    if (h) skipping = ours(h);
    if (!skipping) kept.push(l);
  }
  while (kept.length && kept[kept.length - 1].trim() === '') kept.pop();
  const body = `${kept.length ? `${kept.join('\n')}\n\n` : ''}${codexBlock(opts)}\n`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body);
  out.push(`Codex: [${own}] -> ${shown(file)}${opts.url ? ` (token from $${opts.tokenEnv})` : ''}` +
    (opts.scope === 'project' || opts.dir ? '\n  Codex reads a project\'s .codex/config.toml only once you trust the project.' : ''));
}

function clientAntigravity(opts, out) {
  const file = opts.scope === 'user' && !opts.dir
    ? path.join(os.homedir(), '.gemini', 'config', 'mcp_config.json')
    : path.join(baseDir(opts), '.agents', 'mcp_config.json');
  let entry;
  let mode;
  let note = '';
  if (opts.url) {
    // Antigravity sends headers as written (no variable expansion): the token goes into the file, readable by you only.
    const token = process.env[opts.tokenEnv];
    entry = { serverUrl: opts.url, headers: { Authorization: `Bearer ${token || 'CHANGE_ME'}` }, timeoutSeconds: TOOL_TIMEOUT_SEC };
    if (token) {
      mode = 0o600;
      note = ` (token from $${opts.tokenEnv}, file mode 600)`;
    } else {
      note = `\n  $${opts.tokenEnv} is not set: replace CHANGE_ME in the file with the server's token.`;
    }
  } else {
    entry = { command: 'zalo-mcp', args: stdioArgs(opts), timeoutSeconds: TOOL_TIMEOUT_SEC };
  }
  writeServerJson(file, opts.name, entry, opts.force, mode);
  out.push(`Antigravity: server ${opts.name} -> ${shown(file)}${note}\n` +
    `  To run its reads without asking, add to "permissions.allow" in ~/.gemini/antigravity-cli/settings.json: ` +
    `${READ_TOOLS.map((t) => `"mcp(${opts.name}/${t})"`).join(', ')} (or "mcp(${opts.name}/*)" for every tool; ` +
    'guarded actions are still asked about by the server).');
}

/**
 * Run `zalo-mcp init`. Returns the exit code; prints what it wrote.
 * @param {string[]} argv the arguments after `init`
 * @param {{engineDir: string}} ctx the installed engine's package folder
 */
function runInit(argv, { engineDir }) {
  try {
    const opts = parseArgs(argv);
    if (opts.help) {
      console.log(USAGE);
      return 0;
    }
    const out = [];
    if (opts.skills) installSkills(opts, engineDir, out);
    for (const c of opts.clients) ({ claude: clientClaude, codex: clientCodex, antigravity: clientAntigravity })[c](opts, out);
    console.log(out.join('\n'));
    return 0;
  } catch (err) {
    if (!(err instanceof InitError)) throw err;
    console.error(err.message);
    return err.code;
  }
}

module.exports = { runInit, parseArgs, READ_TOOLS, TOOL_TIMEOUT_SEC };

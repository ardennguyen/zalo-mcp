const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, mkdirSync, copyFileSync, cpSync, writeFileSync, rmSync, readFileSync, readdirSync, chmodSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

// Run the real launcher against a disposable engine. No packages, credentials,
// Zalo connection, or user config are needed or read. `dotEnv` is written as the
// install folder's .env; `env` replaces the environment the launcher starts with;
// `dotenv: true` puts the real dotenv package beside it, as an install has it.
function run(args, engine = true, source = 'console.log(JSON.stringify(process.argv.slice(2)));', opts = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'zalo-wrapper-test-'));
  try {
    copyFileSync(path.join(__dirname, '..', 'mcp-server.js'), path.join(dir, 'mcp-server.js'));
    copyFileSync(path.join(__dirname, '..', 'init.js'), path.join(dir, 'init.js'));
    if (opts.dotEnv !== undefined) writeFileSync(path.join(dir, '.env'), opts.dotEnv);
    if (opts.dotenv) {
      cpSync(path.dirname(require.resolve('dotenv/package.json')), path.join(dir, 'node_modules', 'dotenv'), {
        recursive: true,
      });
    }
    if (engine) {
      const cli = path.join(dir, 'node_modules', '@ardennguyen', 'zalo-agent-cli');
      const bin = path.join(dir, 'node_modules', '.bin');
      mkdirSync(cli, { recursive: true });
      mkdirSync(bin, { recursive: true });
      writeFileSync(path.join(bin, process.platform === 'win32' ? 'zalo-agent.cmd' : 'zalo-agent'), '');
      writeFileSync(path.join(cli, 'package.json'), JSON.stringify({ bin: { 'zalo-agent': 'engine.cjs' } }));
      writeFileSync(path.join(cli, 'engine.cjs'), source);
      // `skills`: {folder: {relative path: content}} as the engine's skills/ folder.
      for (const [skill, files] of Object.entries(opts.skills || {})) {
        for (const [rel, content] of Object.entries(files)) {
          mkdirSync(path.dirname(path.join(cli, 'skills', skill, rel)), { recursive: true });
          writeFileSync(path.join(cli, 'skills', skill, rel), content);
        }
      }
    }
    return spawnSync(process.execPath, [path.join(dir, 'mcp-server.js'), ...args], {
      encoding: 'utf8', timeout: 10000, windowsHide: true, ...(opts.env && { env: opts.env }),
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

for (const args of [['--account', '1234567890123456789'], ['--account=1234567890123456789']]) {
  test(`forwards exact string ID with ${args[0]}`, () => {
    const result = run(args);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), ['mcp', 'start', '--account', '1234567890123456789']);
  });
}

test('omitting account preserves engine default', () => {
  const result = run([]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), ['mcp', 'start']);
});

test('account composes with HTTP and masked authorization', () => {
  const result = run(['--http', '4567', '--auth', 'test-token', '--account', '101']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), ['mcp', 'start', '--account', '101', '--http', '4567', '--auth', 'test-token']);
  assert.ok(!result.stderr.includes('test-token'));
});

test('forwards additional mcp start and global storage flags (--host, --config, --data-dir, --media-dir, --no-self-heal)', () => {
  const result = run([
    '--http',
    '--host', '0.0.0.0',
    '--config', '/tmp/mcp.json',
    '--config-dir', '/etc/zalo',
    '--credentials-dir', '/etc/zalo-creds',
    '--data-dir', '/var/lib/zalo',
    '--media-dir', '/mnt/media',
    '--oa-dir', '/etc/zalo-oa',
    '--no-self-heal',
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    JSON.parse(result.stdout),
    [
      'mcp', 'start',
      '--http', '3847',
      '--host', '0.0.0.0',
      '--config', '/tmp/mcp.json',
      '--config-dir', '/etc/zalo',
      '--credentials-dir', '/etc/zalo-creds',
      '--data-dir', '/var/lib/zalo',
      '--media-dir', '/mnt/media',
      '--oa-dir', '/etc/zalo-oa',
      '--no-self-heal',
    ]
  );
});

for (const args of [
  ['login'],
  ['--data-dir', '/mnt/db', '--credentials-dir', '/mnt/creds', 'login'],
  ['--config-dir=/etc/zalo', '--json', 'account', 'list'],
  ['--account', '101', 'msg', 'list', '--json'],
  ['--account=202', 'status'],
  ['msg', 'list', '--json'],
  ['oa', 'init', '--app-id', '123', '--secret', 'abc'],
  ['oa', 'refresh'],
  ['listen', '--account', '101'],
  ['mcp', 'start', '--http', '3847'],
  ['bank', 'accounts', '-l', '5'],
  ['mcp', 'wait', '--timeout', '30'],
  ['group', 'leave', '123', '-s'],
  ['friend', 'qr', '101', '202'],
  ['listen', '--events', 'message,typing,upload'],
  ['--help'],
  ['-h'],
  ['--version'],
  ['-V'],
]) {
  test(`passes CLI commands and flags through verbatim: ${JSON.stringify(args)}`, () => {
    const result = run(args);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), args);
  });
}

for (const args of [
  ['--account'], ['--account='], ['--account', '--http'], ['--account', 'alias'],
  ['--account', '0'], ['--account', '-1'], ['--account', '01'], ['--account', '1.5'],
  ['--account', '1e3'], ['--account', '101', '--account=202'],
]) {
  test(`refuses invalid account before install: ${JSON.stringify(args)}`, () => {
    const result = run(args, false);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /full numeric account ID/);
    assert.doesNotMatch(result.stderr, /Running npm install|Starting Zalo/);
    assert.equal(result.stdout, '');
  });
}

test('an engine rejecting the flag fails rather than retrying without it', () => {
  const result = run(['--account', '101'], true, "console.error('unknown option --account'); process.exit(1);");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /unknown option --account/);
  assert.equal(result.stdout, '');
});

// The engine takes more secrets on the command line than the bearer token: the OAuth client secret
// and, since 2.5.3, the webhook signing secret. The launcher logs the command it starts to stderr
// (client logs, systemd journal), so none of them may appear there; the engine still gets them.
for (const [flag, value] of [
  ['--auth', 'tok-123'],
  ['--client-secret', 'cs-456'],
  ['--webhook-secret', 'wh-789'],
  ['--webhook', 'https://crm.example.com/hooks/tok-321'],
]) {
  for (const spelling of ['separate', 'equals']) {
    test(`never logs the value of ${flag} (${spelling}) but still forwards it`, () => {
      const args = spelling === 'separate' ? ['--http', '4567', flag, value] : ['--http', '4567', `${flag}=${value}`];
      const result = run(args);
      assert.equal(result.status, 0, result.stderr);
      assert.ok(!result.stderr.includes(value), `${flag} value leaked into stderr: ${result.stderr}`);
      assert.match(result.stderr, /Starting Zalo MCP Server via/);
      const forwarded = JSON.parse(result.stdout);
      assert.ok(spelling === 'separate' ? forwarded.includes(value) : forwarded.includes(`${flag}=${value}`));
    });
  }
}

// The README promises stdio by default; the install writes ZALO_MCP_HTTP_PORT into the folder's .env as the port
// `--http` uses without one. Handed on, the engine read it as "serve HTTP", so a stdio client config got an HTTP server.
const ENGINE_ENV = "console.log(JSON.stringify({ argv: process.argv.slice(2), port: process.env.ZALO_MCP_HTTP_PORT ?? null, mine: process.env.MINE ?? null }));";
const baseEnv = () => {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith('ZALO_MCP_HTTP_PORT') || k === 'MINE') delete env[k];
  return env;
};

for (const dotenv of [false, true]) {
  test(`no arguments serves stdio although the folder's .env names an HTTP port (${dotenv ? 'dotenv' : 'built-in reader'})`, () => {
    const result = run([], true, ENGINE_ENV, { dotEnv: 'ZALO_MCP_HTTP_PORT=3999\nZALO_MCP_HTTP_PORT_101=4000\n', env: baseEnv(), dotenv });
    assert.equal(result.status, 0, result.stderr);
    // stdout is the JSON-RPC channel: only the engine's own output may reach it (dotenv 17 logs unless quiet).
    assert.deepEqual(JSON.parse(result.stdout), { argv: ['mcp', 'start'], port: null, mine: null });
  });
}

test("--http without a port takes the .env port", () => {
  const result = run(['--http'], true, ENGINE_ENV, { dotEnv: 'ZALO_MCP_HTTP_PORT=3999\n', env: baseEnv() });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).argv, ['mcp', 'start', '--http', '3999']);
});

test('a port set in the real environment keeps the engine meaning, and wins over the .env', () => {
  const env = { ...baseEnv(), ZALO_MCP_HTTP_PORT: '4001', MINE: 'shell' };
  const result = run([], true, ENGINE_ENV, { dotEnv: 'ZALO_MCP_HTTP_PORT=3999\nMINE=file\n', env });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { argv: ['mcp', 'start'], port: '4001', mine: 'shell' });
});

// The pin: package.json names the engine version exactly (no range; 3.x, as 2.x has another MCP contract), which every
// npm reads, published or not, so `npm install -g`, the install and update scripts and a git clone all serve that
// engine. package-lock.json is the repo's lock (CI's `npm ci`); npm never publishes it, so installs do not use it.
const ENGINE = '@ardennguyen/zalo-agent-cli';

test('package.json pins one exact engine version, and the lock agrees', () => {
  const pkg = require('../package.json');
  const pinned = pkg.dependencies[ENGINE];
  assert.match(pinned, /^3\.\d+\.\d+$/, `an exact engine 3.x version, not a range: ${pinned}`);
  const lock = JSON.parse(readFileSync(path.join(__dirname, '..', 'package-lock.json'), 'utf8'));
  assert.equal(lock.packages[''].dependencies[ENGINE], pinned);
  assert.equal(lock.packages[`node_modules/${ENGINE}`].version, pinned);
  assert.equal(lock.packages[''].version, pkg.version);
});

test('the package carries what an install needs and no lock file npm would ignore', () => {
  const packed = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: path.join(__dirname, '..'), encoding: 'utf8', timeout: 60000, shell: process.platform === 'win32',
  });
  assert.equal(packed.status, 0, packed.stderr);
  // npm 10 prints an array of packs, npm 12 an object keyed by package name.
  const out = JSON.parse(packed.stdout);
  const pack = Array.isArray(out) ? out[0] : out[require('../package.json').name];
  assert.ok(pack && Array.isArray(pack.files), `unexpected npm pack output: ${packed.stdout.slice(0, 300)}`);
  const files = pack.files.map((f) => f.path);
  for (const f of ['package.json', 'mcp-server.js', 'init.js', 'zalo-mcp.sh', 'zalo-mcp.ps1', '.env.example']) {
    assert.ok(files.includes(f), `${f} not in the package: ${files.join(', ')}`);
  }
  assert.ok(!files.includes('npm-shrinkwrap.json'), 'npm-shrinkwrap.json is packed');
});

test('the installers download and self-update no shrinkwrap', () => {
  for (const f of ['zalo-mcp.sh', 'zalo-mcp.ps1']) {
    const src = readFileSync(path.join(__dirname, '..', f), 'utf8');
    assert.doesNotMatch(src, /"npm-shrinkwrap\.json"/, `${f} still lists npm-shrinkwrap.json`);
    assert.doesNotMatch(src, /zalo-agent-cli@latest/, `${f} installs the newest engine`);
  }
});

// A stand-in npm on PATH that records each call and succeeds, so the scripts run without the registry.
function runScript(files, args, extra = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'zalo-wrapper-script-'));
  for (const f of files) copyFileSync(path.join(__dirname, '..', f), path.join(dir, f));
  for (const [name, body] of Object.entries(extra)) writeFileSync(path.join(dir, name), body);
  const bin = path.join(dir, 'bin');
  mkdirSync(bin);
  writeFileSync(path.join(bin, 'npm'), '#!/bin/sh\necho "$*" >> "$NPM_LOG"\nexit 0\n');
  chmodSync(path.join(bin, 'npm'), 0o755);
  const log = path.join(dir, 'npm.log');
  const result = spawnSync('bash', ['zalo-mcp.sh', ...args], {
    cwd: dir, encoding: 'utf8', timeout: 30000,
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, NPM_LOG: log },
  });
  let calls = [];
  try { calls = readFileSync(log, 'utf8').trim().split('\n'); } catch { /* npm never ran */ }
  return { dir, result, calls };
}

test('clean keeps package.json (the pin) and drops the folder lock', { skip: process.platform === 'win32' }, () => {
  const { dir, result } = runScript(['zalo-mcp.sh', 'package.json'], ['clean'], { 'package-lock.json': '{}' });
  try {
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.deepEqual(require(path.join(dir, 'package.json')).dependencies, require('../package.json').dependencies);
    assert.throws(() => readFileSync(path.join(dir, 'package-lock.json')), /ENOENT/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// The scripts install by package.json alone, as `npm install -g` does: npm 10 installing by a lock compiles the
// engine's database module, which needs no build, and fails without a compiler.
const LOCK_FREE = /^install --no-package-lock --no-audit --no-fund$/;

test('init installs by package.json alone and drops a stale lock or shrinkwrap', { skip: process.platform === 'win32' }, () => {
  const { dir, result, calls } = runScript(['zalo-mcp.sh', 'package.json', '.env.example'], ['init', '--mcp-port', '3847'], {
    'package-lock.json': '{}', 'npm-shrinkwrap.json': '{}',
  });
  try {
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.ok(calls.some((c) => LOCK_FREE.test(c)), `no lock-free npm install: ${calls.join(' | ')}`);
    assert.ok(!calls.some((c) => c.startsWith('ci')), `npm ci: ${calls.join(' | ')}`);
    assert.throws(() => readFileSync(path.join(dir, 'npm-shrinkwrap.json')), /ENOENT/, 'a stale shrinkwrap stays');
    assert.throws(() => readFileSync(path.join(dir, 'package-lock.json')), /ENOENT/, 'a stale lock stays');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('update installs the version package.json pins, never the newest one', { skip: process.platform === 'win32' }, () => {
  // A lock left by an earlier install: update installs by the (new) package.json alone.
  const { dir, result, calls } = runScript(['zalo-mcp.sh', 'package.json', '.env.example'], ['update'], {
    'package-lock.json': '{}',
  });
  try {
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.ok(calls.some((c) => LOCK_FREE.test(c)), `no lock-free npm install: ${calls.join(' | ')}`);
    assert.ok(!calls.some((c) => c.startsWith('ci')), `npm ci by the old lock: ${calls.join(' | ')}`);
    assert.ok(!calls.some((c) => c.includes('zalo-agent-cli@')), `installed an engine by name: ${calls.join(' | ')}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// `zalo-mcp init`: the engine's skills and the clients' configs, written where each client reads them.
const SKILL = (name) => `---\nname: ${name}\ndescription: Test skill ${name}. Use it in tests.\n---\n\n# ${name}\n`;
const SKILLS = {
  'zalo-messaging': { 'SKILL.md': SKILL('zalo-messaging'), 'references/files.md': '# Files\n' },
  'zalo-official': { 'SKILL.md': SKILL('zalo-official') },
};
const ENGINE_ECHO = 'console.log(JSON.stringify(process.argv.slice(2)));';

function withTmp(fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'zalo-wrapper-init-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('init --skills both copies every skill, references included, to .claude/skills and .agents/skills', () => withTmp((dir) => {
  const result = run(['init', '--skills', 'both', '--dir', dir], true, ENGINE_ECHO, { skills: SKILLS });
  assert.equal(result.status, 0, result.stderr);
  for (const root of ['.claude', '.agents']) {
    for (const [skill, files] of Object.entries(SKILLS)) {
      for (const [rel, content] of Object.entries(files)) {
        assert.equal(readFileSync(path.join(dir, root, 'skills', skill, rel), 'utf8'), content, `${root}/${skill}/${rel}`);
      }
    }
  }
  // It never reached the engine: the stand-in would have printed its argv.
  assert.doesNotMatch(result.stdout, /^\[/m);
  assert.match(result.stdout, /zalo-messaging, zalo-official/);
}));

// zalo-cli is for an agent in a shell: the engine never serves it over MCP, and init installs it only when asked.
const CLI_SKILL = '---\nname: zalo-cli\ndescription: The CLI. Use it in a shell.\nmetadata: {"mcp": "false", "openclaw": {}}\n---\n\n# zalo-cli\n';
const SKILLS_WITH_CLI = {
  ...SKILLS,
  'zalo-cli': { 'SKILL.md': CLI_SKILL, 'references/msg.md': '# msg\n' },
  'zalo-shell-extra': { 'SKILL.md': SKILL('zalo-shell-extra').replace('description:', 'metadata: {"mcp": "false"}\ndescription:') },
};

test('init --skills installs the MCP skills only; --cli or --only zalo-cli adds the CLI skill', () => withTmp((dir) => {
  const skillsDir = path.join(dir, '.claude', 'skills');
  const plain = run(['init', '--skills', 'claude', '--dir', dir], true, ENGINE_ECHO, { skills: SKILLS_WITH_CLI });
  assert.equal(plain.status, 0, plain.stderr);
  assert.deepEqual(readdirSync(skillsDir).sort(), ['zalo-messaging', 'zalo-official']);
  assert.match(plain.stdout, /Skills \(2,/);

  const withCli = run(['init', '--skills', 'claude', '--cli', '--dir', dir], true, ENGINE_ECHO, { skills: SKILLS_WITH_CLI });
  assert.equal(withCli.status, 0, withCli.stderr);
  assert.deepEqual(readdirSync(skillsDir).sort(), ['zalo-cli', 'zalo-messaging', 'zalo-official', 'zalo-shell-extra']);
  assert.equal(readFileSync(path.join(skillsDir, 'zalo-cli', 'references', 'msg.md'), 'utf8'), '# msg\n');

  rmSync(skillsDir, { recursive: true, force: true });
  const named = run(['init', '--skills', 'claude', '--only', 'zalo-cli', '--dir', dir], true, ENGINE_ECHO, { skills: SKILLS_WITH_CLI });
  assert.equal(named.status, 0, named.stderr);
  assert.deepEqual(readdirSync(skillsDir), ['zalo-cli']);

  const alone = run(['init', '--cli', '--dir', dir], true, ENGINE_ECHO, { skills: SKILLS_WITH_CLI });
  assert.equal(alone.status, 2);
  assert.match(alone.stderr, /--cli goes with --skills/);
}));

test('init --skills --only installs just those, replaces its own older copy, and refuses an unknown name', () => withTmp((dir) => {
  const old = path.join(dir, '.claude', 'skills', 'zalo-messaging');
  mkdirSync(path.join(old, 'references'), { recursive: true });
  writeFileSync(path.join(old, 'SKILL.md'), SKILL('zalo-messaging').replace('# zalo-messaging', '# old'));
  writeFileSync(path.join(old, 'references', 'stale.md'), 'stale');
  const ok = run(['init', '--skills', 'claude', '--only', 'zalo-messaging', '--dir', dir], true, ENGINE_ECHO, { skills: SKILLS });
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(readFileSync(path.join(old, 'SKILL.md'), 'utf8'), SKILLS['zalo-messaging']['SKILL.md']);
  assert.throws(() => readFileSync(path.join(old, 'references', 'stale.md')), /ENOENT/, 'a stale reference stays behind');
  assert.throws(() => readFileSync(path.join(dir, '.claude', 'skills', 'zalo-official', 'SKILL.md')), /ENOENT/);
  assert.throws(() => readFileSync(path.join(dir, '.agents', 'skills', 'zalo-messaging', 'SKILL.md')), /ENOENT/);

  const bad = run(['init', '--skills', 'claude', '--only', 'zalo-nope', '--dir', dir], true, ENGINE_ECHO, { skills: SKILLS });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /No such skill: zalo-nope/);
}));

test('init --skills leaves a folder of the same name that is not the skill, unless --force', () => withTmp((dir) => {
  const mine = path.join(dir, '.agents', 'skills', 'zalo-official');
  mkdirSync(mine, { recursive: true });
  writeFileSync(path.join(mine, 'notes.md'), 'my own notes');
  const refused = run(['init', '--skills', 'agents', '--dir', dir], true, ENGINE_ECHO, { skills: SKILLS });
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /is not this skill; --force replaces it/);
  assert.equal(readFileSync(path.join(mine, 'notes.md'), 'utf8'), 'my own notes');
  // Checked before anything was written: the other skill is not there either.
  assert.throws(() => readFileSync(path.join(dir, '.agents', 'skills', 'zalo-messaging', 'SKILL.md')), /ENOENT/);
  const forced = run(['init', '--skills', 'agents', '--dir', dir, '--force'], true, ENGINE_ECHO, { skills: SKILLS });
  assert.equal(forced.status, 0, forced.stderr);
  assert.equal(readFileSync(path.join(mine, 'SKILL.md'), 'utf8'), SKILLS['zalo-official']['SKILL.md']);
}));

test('init --skills on an engine without skills says so and writes nothing', () => withTmp((dir) => {
  const result = run(['init', '--skills', 'both', '--dir', dir]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ships no skills\/ folder/);
  assert.deepEqual(require('node:fs').readdirSync(dir), []);
}));

test('init with nothing to do, or an unknown option, prints the usage and exits 2', () => {
  for (const args of [['init'], ['init', '--client', 'cursor'], ['init', '--skills', 'all'], ['init', '--bogus']]) {
    const result = run(args);
    assert.equal(result.status, 2, `${args.join(' ')}: ${result.stderr}`);
    assert.match(result.stderr, /zalo-mcp init|takes/);
    assert.equal(result.stdout, '');
  }
});

test('init --client claude merges a stdio server into .mcp.json and keeps the others', () => withTmp((dir) => {
  writeFileSync(path.join(dir, '.mcp.json'), JSON.stringify({ mcpServers: { other: { command: 'x' } } }));
  const result = run(['init', '--client', 'claude', '--dir', dir, '--account', '1234567890123456789']);
  assert.equal(result.status, 0, result.stderr);
  const cfg = JSON.parse(readFileSync(path.join(dir, '.mcp.json'), 'utf8'));
  assert.deepEqual(cfg.mcpServers.other, { command: 'x' });
  assert.deepEqual(cfg.mcpServers.zalo, { command: 'zalo-mcp', args: ['--account', '1234567890123456789'] });

  const again = run(['init', '--client', 'claude', '--dir', dir]);
  assert.equal(again.status, 1);
  assert.match(again.stderr, /already has a server named zalo/);
  assert.deepEqual(JSON.parse(readFileSync(path.join(dir, '.mcp.json'), 'utf8')), cfg, 'a refusal changed the file');
}));

test('init --client claude over HTTP writes the token as ${VAR}, never its value', () => withTmp((dir) => {
  const env = { ...process.env, ZALO_MCP_TOKEN: 'secret-token-value-123' };
  const result = run(['init', '--client', 'claude', '--dir', dir, '--url', 'https://zalo.example.com/mcp', '--name', 'zalo-shop'], true, ENGINE_ECHO, { env });
  assert.equal(result.status, 0, result.stderr);
  const text = readFileSync(path.join(dir, '.mcp.json'), 'utf8');
  assert.deepEqual(JSON.parse(text).mcpServers['zalo-shop'], {
    type: 'http', url: 'https://zalo.example.com/mcp', headers: { Authorization: 'Bearer ${ZALO_MCP_TOKEN}' },
  });
  assert.ok(!text.includes('secret-token-value-123') && !result.stdout.includes('secret-token-value-123'));
}));

test('init --client codex adds its tables to config.toml, keeps the rest, and --force replaces only its own', () => withTmp((home) => {
  const file = path.join(home, '.codex', 'config.toml');
  mkdirSync(path.dirname(file), { recursive: true });
  const before = 'model = "gpt"\n\n[mcp_servers.other]\ncommand = "x"\n';
  writeFileSync(file, before);
  const env = { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: '' };
  const first = run(['init', '--client', 'codex', '--scope', 'user', '--account', '101'], true, ENGINE_ECHO, { env });
  assert.equal(first.status, 0, first.stderr);
  const text = readFileSync(file, 'utf8');
  assert.ok(text.startsWith(before.trimEnd()), 'the existing settings changed');
  assert.match(text, /\[mcp_servers\.zalo\]\ncommand = "zalo-mcp"\nargs = \["--account", "101"\]\ntool_timeout_sec = 330\n/);
  assert.match(text, /\[mcp_servers\.zalo\.tools\.zalo_wait_for_message\]\napproval_mode = "approve"/);
  assert.doesNotMatch(text, /tools\.zalo_(undo|delete_message|write|sync)\]/, 'a guarded tool runs without asking');

  const refused = run(['init', '--client', 'codex', '--scope', 'user'], true, ENGINE_ECHO, { env });
  assert.equal(refused.status, 1);
  assert.equal(readFileSync(file, 'utf8'), text);

  const forced = run(['init', '--client', 'codex', '--scope', 'user', '--url', 'https://zalo.example.com/mcp', '--force'], true, ENGINE_ECHO, { env });
  assert.equal(forced.status, 0, forced.stderr);
  const after = readFileSync(file, 'utf8');
  assert.ok(after.includes('[mcp_servers.other]\ncommand = "x"'), 'another server was dropped');
  assert.equal(after.split('[mcp_servers.zalo]').length, 2, 'two [mcp_servers.zalo] tables');
  assert.match(after, /url = "https:\/\/zalo\.example\.com\/mcp"\nbearer_token_env_var = "ZALO_MCP_TOKEN"/);
  assert.doesNotMatch(after, /--account/);
}));

test('init --client antigravity writes serverUrl and the token from the environment, printing neither', () => withTmp((dir) => {
  const env = { ...process.env, ZALO_MCP_TOKEN: 'secret-token-value-456' };
  const result = run(['init', '--client', 'antigravity', '--dir', dir, '--url', 'https://zalo.example.com/mcp'], true, ENGINE_ECHO, { env });
  assert.equal(result.status, 0, result.stderr);
  const file = path.join(dir, '.agents', 'mcp_config.json');
  const server = JSON.parse(readFileSync(file, 'utf8')).mcpServers.zalo;
  assert.deepEqual(server, {
    serverUrl: 'https://zalo.example.com/mcp', headers: { Authorization: 'Bearer secret-token-value-456' }, timeoutSeconds: 330,
  });
  assert.ok(!result.stdout.includes('secret-token-value-456') && !result.stderr.includes('secret-token-value-456'));
  if (process.platform !== 'win32') assert.equal(require('node:fs').statSync(file).mode & 0o777, 0o600);
  assert.match(result.stdout, /mcp\(zalo\/zalo_get_messages\)/);

  const stdio = run(['init', '--client', 'antigravity', '--dir', dir, '--name', 'zalo-two', '--account', '202']);
  assert.equal(stdio.status, 0, stdio.stderr);
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')).mcpServers['zalo-two'], {
    command: 'zalo-mcp', args: ['--account', '202'], timeoutSeconds: 330,
  });
}));

test('init refuses a server name with _ and an account with --url', () => {
  for (const args of [['init', '--client', 'codex', '--name', 'zalo_main'], ['init', '--client', 'claude', '--url', 'https://h.example/mcp', '--account', '101']]) {
    const result = run(args);
    assert.equal(result.status, 2, `${args.join(' ')}: ${result.stderr}`);
  }
});

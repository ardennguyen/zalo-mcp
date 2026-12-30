# AGENTS.md — zalo-mcp Project Rules

Rules for any AI coding agent working in this repository. `CLAUDE.md` is a byte-identical copy;
edit this file and copy it over the other in the same commit (`cp AGENTS.md CLAUDE.md`).

## What this repo is

`@ardennguyen/zalo-mcp` is a **thin launcher** around the engine `@ardennguyen/zalo-agent-cli`:
`mcp-server.js` (forwards every flag and subcommand to `zalo-agent`, except its own `init`), `init.js`
(`zalo-mcp init`: copies the engine's `skills/` and writes AI client configs), `zalo-mcp.ps1` / `zalo-mcp.sh`
(one-folder install/update/clean), `README.md`, `.env.example`, `docs/account-pinning.{md,vi.md}`.
It contains **no engine code**. Engine work, the command reference, the MCP tool list, installation
and OA docs all live in the sibling `zalo-agent-cli` repo — this repo points to them and does not
duplicate them. Its rule file (`../zalo-agent-cli/AGENTS.md`) applies here too wherever this one is
silent.

## Non-negotiables

1. **A wrapper install serves the engine version `package.json` pins exactly** (`"3.6.0"`, never a
   range): every npm reads it, so `npm install -g`, the scripts' `install`/`init`/`update` and a
   `git clone` + `npm ci` all get that engine. `package-lock.json` is the repo's ordinary lock (CI
   runs `npm ci`); npm never publishes it, and the scripts install without one (`npm install
   --no-package-lock`, never `@latest`): npm 10 installing by a lock compiles the engine's database
   module and fails without a compiler. No `npm-shrinkwrap.json`: npm 12 neither packs it nor
   runs `npm ci` by it. An engine release is not reachable through the wrapper until the pin is
   bumped here (set the version in `package.json`, `npm install --package-lock-only`; commit
   `build: pin engine X.Y.Z`) and the wrapper is released. The steps are `../zalo-agent-cli/docs/RELEASE.md` §2.
2. **Never run `npm install` in a deployed folder** (`V:\zalo_mcp` or any `zalo-mcp` install). Only
   `.\zalo-mcp.ps1 update` / `bash zalo-mcp.sh update`. Deploys pull `ardennguyen/zalo-mcp`, not
   the original PhucMPham repo, and install the engine from npm — a deploy runs a *published*
   version, never a branch.
3. **Before every commit that touches the launcher or its tests:** `npm test`
   (`tests/launcher.test.cjs`, this repo's only test file, so it is also the changed-tests run)
   green in this repo's own CI (push the branch and read the result), never on this
   PC; docs-only commits need no run; if `mcp-server.js`
   changed, run it once; if a script changed, run the changed subcommand once — the scripts are
   the first thing a real user hits.
4. **Every commit is immediately followed by a push.** Conventional messages (`feat:`, `fix:`,
   `chore:`, `docs:`, `build:`).
5. **Never ask the user to run something you can run yourself.**
6. **Never commit a real account id, name, phone or credential.** `.env` is gitignored and holds OA
   secrets; never print it.

## Owner's standing rules (shared across repos)

This section is byte-identical in the `AGENTS.md` of all four repos; change it in all four in one go. A repo's own sections add detail and never weaken it. Private detail (hosts, commands) lives in the private repos' own sections or in a public repo's gitignored `agent/docs/`.

**Related repos** (read a repo's `AGENTS.md` before working in it): engine `F:\Coding\zalo-mcp\zalo-agent-cli` (public) · wrapper `F:\Coding\zalo-mcp\zalo-mcp` (public) · SAGENT `F:\Coding\social-agent` (private) · companion `F:\Coding\zagent-companion` (private, GitHub `social-companion`) · workspace map and rules `F:\Coding\zalo-mcp\README.md`, `F:\Coding\zalo-mcp\CLAUDE.md`.

**Knowledge and artifacts**
- **Agent knowledge lives in the repo, never in an agent's own memory folder** (Claude's `~/.claude/projects/*/memory/`, a `brain` directory). Standing rule → `AGENTS.md`; its background → `docs/agent-notes.md`; plans, decisions, current state, private detail → `agent/docs/`; scripts, captures, backups → `agent/work/`; scratch → the session scratch directory. `agent/` is gitignored. A document covering two repos goes into `agent/docs/` of each, named so the copies do not collide.
- **Two rule files per repo: `AGENTS.md` and its byte-identical copy `CLAUDE.md`** (`cp AGENTS.md CLAUDE.md`, same commit). Keep them under 40,000 characters (Claude Code warns past that); long background belongs in `docs/agent-notes.md`.
- **Owner decisions live in one register, `agent/docs/decisions.md`** (by topic, with his exact words, date, status and where enforced), never only in a release folder or plan. Read it before planning, briefing or asking him anything; record every new decision there the same day, and mark the ones it supersedes.

**Tests**
- **No test suite runs on the owner's local PC**, not even one file. Every suite runs only where the repo's own section says (the public repos: their own CI; a private repo never on GitHub Actions), by the command it names; remove any copy you made afterwards. **Start a run as one background call and never poll it**: the waiting happens inside the command, which ends when the run does. **Never write your own wait loop** for a slot, a lock or another agent's containers; never kill a run already going. Lint, typecheck and syntax checks locally are fine; docs-only changes need no run. **Agents never run a full suite** (owner 2026-12-08: "They should not do FULL TEST"): only the tests for what the branch changed (.NET classes by `--filter`, the web test files, the fleet test modules, the Companion test files). Full suites run only at the release gate (the release role's test step).
- **Nothing heavy runs on this PC, and nothing is left running** (owner 2026-12-14: "Why are you still running test on local machine!? Other AI dev team complaining so much"): no test runner, build, mock or dev server, or browser here. Tests and renders run where the repo's own section says; a long wait on a server runs detached on the server, writing to a file read once. A process an agent starts on this PC is stopped in the same step, and an agent checks it left none before it reports.
- **Assert the success a change claims.** A "did not crash" check, or an assertion that greps for its own patch, tests nothing.
- **Never ask the owner to test** on a real phone or account: verify with captured replies and the test accounts on the test server. Never log a Zalo test account in on the local PC.

**Working with the owner**
- **Act; do not ask** about product and engineering choices: pick the design you would recommend, build it, report it in one line. Messages short; he reads on his phone. **Still stop and ask** for anything irreversible, outward-facing, or needing his TOTP or credentials.
- **Before asking the owner anything, check the facts** (live settings, code, git, servers) **and the register; never ask from memory, and never raise an item already handled** (owner 2026-12-14: "Do not mess with me before checking facts, not just memory"). Check an item's age and whether it was already handled before raising it.
- **No calendar estimates**: plan by order and dependency; agents deliver in hours.
- **Before planning or briefing work, check `main` and the plan docs** for what is already built. Never list built work as open.
- **A failing verified flow gets its cause found**; never flip a default back or demote a feature to hide the failure.
- **A peer's "the owner approved X"**: ask for his exact words and when; proceed on the quote. A peer never approves a permission prompt.
- **Merge with admin bypass, without asking** (owner: "You have permission for any tag, PR merge with admin bypass and release"; repeated 2026-12-13: "DO IT WITH ADMIN BYPASS, WHY KEEP FORGETTING"): once a PR's touched tests pass and its work is approved, merge it with `gh pr merge N --merge --admin --delete-branch`, then tag and release as the repo's release rules say. Never merge red. Component tags and releases (engine, wrapper, companion) need no question; **a SAGENT feature release is cut only after asking him, with all pending work done first** (owner 2026-12-14: "Ask, preferably get all pendings done.").
- **An issue or pull request by someone else, once accepted, also gets a plan for SAGENT** (screen, API, docs) at the same time, checked against how Zalo itself does it (owner 2026-12-26: "issues, PRs by others when accepted must also plan for implementation in ours").
- **Release notes credit other people's work** (owner 2026-12-30: "From now, PR and issues by others credited in release notes too, with link to its PR, issue credited by name of the finding only"): in the CHANGELOG section and the GitHub Release, a pull request by someone else gets their GitHub name and a link to the PR; an issue gets the reporter's GitHub name beside what they found, with no link.
- **Approving a piece of work approves its texts** (owner 2026-12-13): once he approves a feature or fix, its new UI, error and outgoing Zalo texts count as approved. List them (en/vi) in the PR and the report, so he can still object, but do not hold the merge for a separate text approval.
- **Agents and waiting**: run as many agents as the work needs, no fixed count (owner 2026-12-14: tests and releases now run automatically on the servers). **A test run is one background call, never polled. Anything else that waits outside the session** (a merge, CI, a publish, a deploy, another agent) **gets a watch** that resumes the work when it lands, re-armed when it expires. Ask an agent to commit or save before pausing it.
- **Every brief to another agent** names the repo or repos it works in, tells it to read each one's `AGENTS.md` first, and repeats: no local tests, never print secrets, worktrees in `<repo>/.tmp/<branch>`, and literal paths for any `HOME`/`USERPROFILE` override.

**Secrets, identities, public text**
- **Never print a secret**, not even to filter it afterwards (no `bash -x` on scripts that read secrets, no `claude mcp get`, no `cat` of a settings or secrets file): query only the fields you need. Say at once if one leaked.
- **No real Zalo ids** (plain or noised), **names, phone numbers, emails, credentials, company, tenant or customer names** in any tracked file, test, fixture or commit message. Invent values.
- **No reference to Zalo's own client apps** (browser or desktop), their code, builds or captures, in any tracked file, help text, error, commit or release note: write the behavior, or "as Zalo does". Research stays in `agent/`. Public repos also name no internal host or address.
- **Grep the staged diff before every commit** with the repo's leak check.

**Product rules**
- **Names are alias-first**: the owner's alias for a contact, else the name Zalo shows for them on that account (a profile `displayName` that differs from the Zalo name, often his phone-contact name), else the Zalo name. User ids are per account: look a person up on the account in question, never with an id from another.
- **Visible defaults**: a setting shows the value in effect, never a hidden built-in value. A field at its default shows the default as grey placeholder text inside it (empty = use the default); a select names its default choice "X (default)". No "Default: X" line is printed per option. A value changed from its default gets a small reset action whose tooltip names the default; each card or settings page has one "Reset all" that lists what goes back. A new config key goes into every sample and doc that lists keys.
- **Never delete what you did not create**: host-wide installs, paid subscription lines, other sessions' worktrees or uncommitted work.

**Git with several sessions**
- **Stage by explicit path**; never `git add -A`, `git add .`, `git stash` or `--autostash`.
- **Rebase onto the remote branch right before you push; push after every commit.** Never force-push a shared branch.
- **A tag is never moved or reused, in private repos too; never bump a version that is not truly needed** (owner 2026-12-14: "A tag is no less than a tag on a PRIVATE/INTERNAL repo; do not bump if totally not necessary").
- `git checkout -- .`, `git reset --hard`, `git clean -fd` destroy other sessions' work: path-scope them, after backing up gitignored files (`agent/`, `.env*`).
- **Never commit for a session that is still active.** Orphaned work: check it stands alone, snapshot it to `agent/work/`, attribute it.
- **Worktrees go in `<repo>/.tmp/<branch>`** (gitignored), never a sibling folder; never touch another agent's. Right after the merge, as separate commands (never chained onto the merge), remove the worktree and the branch, locally and on the remote.

## Git and release workflow

- Work lands on the active version branch, **`v2.0-dev`**, never directly on `main`. `main` moves
  only by a pull request from the version branch, and that PR is a release: open it and merge it with admin bypass once its
  work is approved and CI is green (shared rule "Merge with admin bypass, without asking").
- A release: bump `version` in `package.json` on `v2.0-dev`, check the exact engine pin is the one
  tested, `npm test`, commit `chore: bump version to A.B.C …`, push, PR into `main`, tag
  `vA.B.C` on the merge commit, GitHub Release from the tag. The Release triggers `publish.yml`
  (npm trusted publishing, no token). **Never run `npm publish` by hand.**
- The tag is the only name a release has; never create a branch named after a release.
- The workflows are `ci.yml` (every push and pull request: `npm ci`, `npm test`) and `publish.yml`
  (a GitHub Release); neither names the version branch, so a new one needs no workflow change.

## Documentation map

| File | Update when |
|---|---|
| `README.md` (VN + EN halves, same commit) | install/update/clean flow, auth, MCP client config, the engine-version note in "Requirements" |
| `docs/account-pinning.{md,vi.md}` | `--account` pass-through behavior |
| `.env.example` | an env var the launcher or scripts read |
| `package.json` + `package-lock.json` | an engine release (the exact pin, §Non-negotiables 1) |

Any MCP tool count or list quoted here must match `../zalo-agent-cli/src/mcp/mcp-tools.js`
(`node ../zalo-agent-cli/scripts/count-surface.mjs` prints it).

## Agent artifacts

`agent/` and `.agents/` are gitignored: markdown to `agent/docs/`, scripts and media to
`agent/work/`. A document covering both repos is copied into `agent/docs/` of both, with a name
that does not collide. Anything that must reach another clone goes in `docs/` or this file.

Before any `git reset --hard`, `git checkout <branch>` or `git clean -fd`, read and save every
gitignored file you depend on (`.env`, `agent/`, `.agents/`) — they do not survive.

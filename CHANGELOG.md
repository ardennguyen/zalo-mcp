# Changelog

All notable changes to `@ardennguyen/zalo-mcp`. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions are the npm versions and git tags.

The wrapper carries no engine code: what the MCP tools and CLI commands do is recorded in the engine's
[CHANGELOG](https://github.com/ardennguyen/zalo-agent-cli/blob/main/CHANGELOG.md). This file records
what changed in the wrapper and which engine it installs. Releases before 2.1.0 are described on
[GitHub Releases](https://github.com/ardennguyen/zalo-mcp/releases).

## [Unreleased]

## [3.10.3] — 2026-12-31

Installs engine 4.10.3 (pinned exactly in `package.json`). An upgrade needs no change, and is advised if agents limited to
some conversations, a conversation hold or the hidden-chats setting matter to you.

**Security:** ids are read the same way everywhere (`BAD_ID`), a message, reminder, poll or note is checked in the
conversation it is in, where the engine knows it (`WRONG_CONVERSATION`; forwarding names another one on purpose), and more reads follow the hidden-chats setting. Also: a large account's daemon
no longer stands still while its conversations are listed, and tags and quotes of messages from the phone name their person
again. See the engine's CHANGELOG.

## [3.10.2] — 2026-12-30

Installs engine 4.10.2 (pinned exactly in `package.json`). **Security:** an HTTP server started with no token, API key or
OAuth now serves its own machine only, its containers and virtual machines included; web pages of other sites and other
machines get `403`. **If you connect from another machine, or through a proxy or tunnel, without a token, set one**
(`ZALO_MCP_AUTH_TOKEN`). With a token nothing changes. See the engine's CHANGELOG.

## [3.10.1] — 2026-12-30

Installs engine 4.10.1 (pinned exactly in `package.json`). An upgrade needs no change, and is advised where the account
folders lie on a network filesystem.

A server no longer ends with `SQLITE_BUSY` while a backup or an export reads its message database: messages wait in memory
and are stored when it is free. A start waits for a held database before it logs in, and a full disk loses no message in
silence. New for an assistant: `SEND_NOT_STARTED` on a `zalo_send_message` with a `clientId` means that nothing was sent and
the same id may be tried again. See the engine's CHANGELOG.

## [3.10.0] — 2026-12-29

Installs engine 4.10.0 (pinned exactly in `package.json`). An upgrade needs no change. The first start afterwards takes a
little longer, once: two indexes are built over the stored messages, some seconds for a very large account.

New for an assistant: a message that goes out at most once (`clientId`), a reply to a part of a message (`quotePart`), a
caption for each photo, a whole folder as one, starred messages, a pin moved to the top, and the messages that mention the
account or were reacted to, over every conversation. Files are now uploaded before anything of their message goes out, so a
broken upload has sent nothing. Hiding a chat asks for the PIN first. No message is passed over any more after a jump to an
old one. See the engine's CHANGELOG.

## [3.9.0] — 2026-12-28

Installs engine 4.9.0 (pinned exactly in `package.json`). An upgrade needs no change unless an account has a storage limit
(`quota.*`): after the grace period the limit now deletes stored photos and files only, never messages, and nothing of the
last 14 days. `quota.purgeMessages: true` and `quota.keepMediaDays: 0` bring the old rules back.

New for an assistant: a conversation's photos, files or links page by page (`zalo_get_history` with `gallery`), GIFs, a
sticker search that finds what Zalo's search finds, reactions given several times at once, and an album forwarded as one.
My Documents, Official Accounts and Zalo Bots are no longer called strangers. The first start of an account builds an index
of its photos, files and links in the background. See the engine's CHANGELOG.

ClawHub is no longer named in the README: the engine is not published there any more.

## [3.8.0] — 2026-12-28

Installs engine 4.8.0 (pinned exactly in `package.json`). Personal accounts need no change. A message written as Markdown
takes Zalo's colors, sizes, underline and numbered lists (`{red}text{/red}`), and an assistant can read them in
`markdown`. Older messages of a group are asked from Zalo page by page. `zalo_official` says when a send can cost money.

If you use an Official Account, read this first: its login file is now encrypted, so stop every program that uses the
folder before you update. An older version cannot read the file, a Linux server without a desktop keyring needs a key
provider, and a host that serves several users must assign the logins with `ZALO_OFFICIAL_LOGINS_<ownId>`. See the
engine's CHANGELOG.

## [3.7.0] — 2026-12-28

Installs engine 4.7.0 (pinned exactly in `package.json`). An upgrade needs no change. The conversation list, a page of
messages and the search by name no longer wait for Zalo: names come from the store, and a reply that still misses one
says `namesPending: true`. The first start of an account builds two indexes over its messages, once (some seconds per
million messages). If Zalo ever refuses a sign-in because of a check this client cannot pass, the server says so
(`client_check_required`) instead of trying again. See the engine's CHANGELOG.

## [3.6.0] — 2026-12-27

Installs engine 4.6.0 (pinned exactly in `package.json`). An upgrade needs no change. A poll's or a note's line in a chat
now names its item (`poll`, `note`), so a client can open it; a line about a note or a pinned message is no longer given as
a `reminder`; long reminder ids keep every digit. See the engine's CHANGELOG.

## [3.5.0] — 2026-12-27

Installs engine 4.5.0 (pinned exactly in `package.json`). An upgrade needs no change, except for a script that reads the
reason word of a refusal: `strangers_refused` is now only code 122, and the other codes it stood for have their own words.
Several messages can be recalled at once; a chat that blocks sharing is not forwarded from and is left out of an export;
the account's sticker packs can be listed; a contact card can carry the phone number; a sync that waits for the phone can
ask it again. See the engine's CHANGELOG.

## [3.4.0] — 2026-12-26

Installs engine 4.4.0 (pinned exactly in `package.json`). An upgrade needs no change. A sync says where it is, in percent,
and names what stopped it (the phone refused, was busy, was low on storage or signed out); `account status` lists what Zalo
allows the account, and the limits checked before a send now follow it, so a longer quick message shortcut, product name or
list of phone numbers than Zalo takes is refused first. The queue of attachments still to download is read much faster on
large caches. The fleet controller signs accounts out and removes them again. See the engine's CHANGELOG.

## [3.3.1] — 2026-12-26

Installs engine 4.3.1 (pinned exactly in `package.json`). An upgrade needs no change. A picture that was just sent can be
opened again when Zalo's file server did not have it yet the first time, and messages restored from the phone show their
bold text and colors. See the engine's CHANGELOG.

## [3.3.0] — 2026-12-26

Installs engine 4.3.0 (pinned exactly in `package.json`). **Check auto-reply rules you made for friends or strangers with
an earlier version:** the two audiences were named wrongly, so a rule for friends may be answering strangers. Forwards go
out as Zalo sends them, without uploading the file again; a message sent to a conversation with auto-delete on disappears
like the ones sent from the phone; changing one field of an auto-reply rule, quick message, product or profile no longer
resets the others. A chat client gets what it needs to draw messages, contacts, groups, pins and polls (`details: true`)
and live events (`clientEvents`, off by default). A script reading `listen` must use `threadId` of a friend request as the
other person. See the engine's CHANGELOG.

## [3.2.0] — 2026-12-25

Installs engine 4.2.0 (pinned exactly in `package.json`). An upgrade needs no change: everything new is off or additive.
The owner can say what each agent may do on its own (`routing.agents[i].powers`): only answer, or work on the account,
and who confirms its risky actions. Messages an engine before 4.1.0 missed are asked for again, a catch-up that did not
finish is tried again on the same connection, and `zalo_cloud` accepts `msgIds`. See the engine's CHANGELOG.

## [3.1.0] — 2026-12-25

Installs engine 4.1.0 (pinned exactly in `package.json`). An upgrade needs no change: everything new is off or additive.
History says who reacted, which sticker and how a text is formatted; the conversation list comes with last messages,
unread counts and pins; `clientEvents` gives a chat client the account's own messages, reactions and reads live; one
exact sticker can be sent. A message missed in a dropped connection is no longer skipped when a new one arrives first,
and a file fetched from zCloud is no longer damaged at its end. See the engine's CHANGELOG.

## [3.0.0] — 2026-12-22

Installs engine 4.0.0 (pinned exactly in `package.json`), a major release of the engine, so the wrapper's major moves
with it. The MCP server runs on the 2.x MCP library and speaks protocol 2026-07-28 beside 2025-11-25 and older; a
guarded action's question is asked inside the call, `zalo_sync` runs as a task, and the Agent Skills are served over
MCP. Breaking for agents and routing setups: `callId` is no longer a tool input (send `forMsgId`); in a group a typed
call needs a mention of the account first; an agent is called by its routes' trigger words only; `routing.mentionCalls`
defaults to `{self: false, all: true}`. The engine's CHANGELOG has the full list under "Upgrading from 3.x".

#### Added

- **`zalo-mcp init`** sets up AI clients (a wrapper command; the engine has no `init` of its own). `--skills claude|agents|both` copies the engine's Agent Skills (`skills/<name>/`) into `.claude/skills` (Claude Code) and/or `.agents/skills` (Codex, Antigravity), of the project (`--dir`, default the current folder) or the user (`--scope user`); `--only` picks some; a folder of the same name that is not that skill is left alone unless `--force`. `--client claude|codex|antigravity` adds this server to the client's config and keeps everything else in the file: Claude Code's project `.mcp.json` (with `--scope user` it prints the `claude mcp add` command), Codex's `config.toml` (`[mcp_servers.<name>]` with `tool_timeout_sec = 330`, `startup_timeout_sec`, `default_tools_approval_mode = "writes"` and the read-only tools approved), Antigravity's `mcp_config.json` (`timeoutSeconds: 330`; prints the `permissions.allow` rules). `--account <id>` for a local server, `--url` (+ `--token-env`, default `ZALO_MCP_TOKEN`) for an HTTP one: the token stays a variable where the client expands one, and is written only into Antigravity's file (mode 600), never printed. An existing server of the same name is kept unless `--force`. Skills need an engine release that ships `skills/`; `init` says so when the installed one does not.

#### Changed

- **`init --skills` installs the skills for MCP clients only**; `zalo-cli`, the skill for an agent that runs the CLI in a shell, comes with `--cli` (or by name in `--only`). A skill is for shell use when its frontmatter metadata says `"mcp": "false"` (the engine leaves such a skill out of its MCP skills list too); `zalo-cli` counts as one by name for engines released before that marker.
- **README: Claude Code reads MCP servers from `.mcp.json` or `claude mcp add`**, not `~/.claude/settings.json` as the README said; new Codex and Antigravity sections and the Agent Skills.
- The README's engine note names the engine this release installs (4.0.0) and what 4.0 changes for agents.

## [2.11.0] — 2026-12-22

Installs engine 3.17.0 (pinned exactly in `package.json`). A restore decrypts the phone's data with the engine's own decryptor and protobuf schema (the downloaded module kept as the fallback chunk by chunk) and falls back to the newest cached decryption assets when they cannot be fetched; the protocol version follows Zalo's current one by itself; a running daemon fetches the account's zCloud key on its own; the Companion can hand a message to another agent (`zalo_inbox` `handoff`); a reply quoting an agent's message goes back to that agent, and the owner's own reply calls an agent only by quoting a message that agent sent. See the engine's CHANGELOG.

#### Changed

- The README's engine note names the engine this release installs (3.17.0).

## [2.10.3] — 2026-12-18

Installs engine 3.16.3 (pinned exactly in `package.json`). Reminders, notes and polls are open to a `reply` caller for their everyday actions (`zalo_reminder` `create`, `zalo_note` `create`, `zalo_poll` `create`, `vote`, `unvote`, `add_options`, `share`); editing, removing, pinning and locking still need `full`. See the engine's CHANGELOG.

#### Changed

- The README's engine note names the engine this release installs (3.16.3).

## [2.10.2] — 2026-12-16

Installs engine 3.16.2 (pinned exactly in `package.json`). An account Zalo locked or restricted is its own state, `locked`, held with no Zalo connection until its owner acts (requests refused `ACCOUNT_LOCKED`). See the engine's CHANGELOG.

#### Changed

- The README's engine note names the engine this release installs (3.16.2).

## [2.10.1] — 2026-12-16

Installs engine 3.16.1 (pinned exactly in `package.json`). A daemon whose saved login Zalo refuses at start now stays up signed out (its port and status served, requests refused `SIGNED_OUT`) instead of exiting 1 and being restarted in a loop; `listen` exits 4. See the engine's CHANGELOG.

#### Changed

- The README's engine note names the engine this release installs (3.16.1).

## [2.10.0] — 2026-12-15

Installs engine 3.16.0 (pinned exactly in `package.json`). Forgetting a conversation (`conv forget`, `zalo_conversation` `forget`) now deletes its whole downloaded media folder and reports true counts; an account stopped through the fleet controller's admin API stays stopped until an explicit start (a Zalo Bot wake, the lease reconciler and the systemd unit leave it down; the daemon exits 6, which units written by the engine's `fleet generate` now keep down). See the engine's CHANGELOG.

#### Changed

- The README's engine note names the engine this release installs (3.16.0).

## [2.9.0] — 2026-12-15

Installs engine 3.15.0 (pinned exactly in `package.json`). A phone restore decodes Zalo's new sync protocol build again (the engine now runs on google-protobuf 4.0.3), and batches that arrive but do not decode end the run as `decode-failed` instead of being reported as an empty window (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.15.0).

## [2.8.0] — 2026-12-14

Installs engine 3.14.0 (pinned exactly in `package.json`). In a group, a plain-name call to another user's assistant ("Bot B, hi") now counts as addressed elsewhere. The call words of the agent handling My Documents honour `routing.callForms`. A send made by a CLI command beside the daemon, or one brought back by a catch-up, is known as the engine's own message and never as the owner typing (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.14.0).

## [2.7.0] — 2026-12-13

Installs engine 3.13.0 (pinned exactly in `package.json`): in a group, each account's responders get only what is addressed to that account (a message addressed elsewhere, or the owner's own group message that calls no one, goes to nobody); a real Zalo mention of the account calls its Companion (`routing.mentionCalls`); a responder's call words take `@`, `#` or both (`routing.callForms`) (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.13.0).

## [2.6.0] — 2026-12-13

Installs engine 3.12.0 (pinned exactly in `package.json`): a Zalo Bot's notices while its account is open elsewhere take two more keys, `bots.kickedNotice.timeZone` (the IANA time zone `{since}` is told in; unset: `Asia/Ho_Chi_Minh`, as before) and `bots.kickedNotice.ownerSignedOut` (the owner's text when the account was signed out; unset: `owner`, as before) (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.12.0).

## [2.5.0] — 2026-12-10

Installs engine 3.11.0 (pinned exactly in `package.json`): the owner's Behaviour rules alone decide what an agent may do, and no conversation is assigned, claimed or opened any more; every tool takes `forMsgId`, the message a tool call answers, decided by that message's sender's rule; a tool call naming no message acts as the owner on every signed-in connection, and only an agent on a server that asks for no token is refused conversation content (`FOR_MSG_REQUIRED`); a Zalo Bot answers with a notice while its account is open elsewhere, and a daemon started after a kick stays off Zalo until it is taken back (`fleet start|restart --take-back`); idle HTTP connections are kept 75 s, so a proxy in front no longer gets a reset and a 502 (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.11.0).

## [2.4.1] — 2026-12-08

Installs engine 3.10.1 (pinned exactly in `package.json`): a route's trigger is a list of words (`match.trigger.words`, at most 10), and a `#word` calls from anywhere in a message (a route's word, an agent's short name or a call name such as `#AI`; two different responders named that way call none) (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.10.1).

## [2.4.0] — 2026-12-08

Installs engine 3.10.0 (pinned exactly in `package.json`): the admin API reads a Zalo Bot's own name from its token before it is linked (`POST /access/<ownId>/bots/check`), the owner's own request gives a routed agent every guideline (narrowest first: the conversation's, then its other person's, then the rest), and an account's `logging.supportContent` grant shows the incoming messages at the default log level (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.10.0).

## [2.3.2] — 2026-12-07

Installs engine 3.9.2 (pinned exactly in `package.json`): `@[userId]` tags in a caption (a photo, a file, a link, a video) now tag the person on the phones too; `msg send-voice` sends a local `.aac`/`.m4a` file; two accounts of one owner never wake each other's AI, and an AI message is never taken for a person on any account (`routing.aiMarks`, `routing.peers`, `routing.callNames`, `zalo_inbox` `origin`) (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.9.2).

## [2.3.1] — 2026-12-07

Installs engine 3.9.1 (pinned exactly in `package.json`): a request from the account's Companion with the header `X-Zalo-Call: none` answers none of its calls and acts for the owner (unless it names a `callId`, which makes it that call's request again), `zalo_inbox` `done` with `callId` closes only that call, and `done` takes `msgId` so a call a newer message came on stays open (`kept`) (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.9.1) and its 39 MCP tools.

## [2.3.0] — 2026-12-06

Installs engine 3.9.0 (pinned exactly in `package.json`): the call model (a call is the permission; calls close by `zalo_inbox` `done` or the owner's `@end`), one audience model for the Behaviour groups and the guidelines, `zalo_send_message` sends a voice message from an `.aac` or `.m4a` file, the "approver password" is now the "confirmation password", a Zalo Bot taken over by another app is noticed and never fought over, connected apps and API keys show when they were last used and unused ones are cleaned up, and the browser pages take a deployment's brand (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.9.0) and its 39 MCP tools.

#### Fixed

- A `.gitattributes` keeps every text file LF on checkout, whatever `core.autocrlf` says: a clone on Windows no longer turns `zalo-mcp.sh` into a CRLF copy that bash cannot run.

## [2.2.9] — 2026-12-05

Installs engine 3.8.1 (pinned exactly in `package.json`): per-agent routing privacy covers every tool that acts in a conversation, a `conversation_gone` event (deleted, disbanded, left, removed; ids only) reaches the event stream and the webhook, `zalo_lookup_user` `self` returns `myDocumentsId`, `zalo_get_history` reads My Documents with `me`, and long cleanups write the database log back in small steps (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.8.1) and its 39 MCP tools.

## [2.2.8] — 2026-12-03

Installs engine 3.8.0 (pinned exactly in `package.json`): chats stay unread unless someone asks to mark them read (`readMarks`), a daemon's log holds no private content (with a timed support view, `logging.supportContent`), the routed agents get the owner's guidelines, the Chat history brief and the assistant's shared features (`zalo_inbox` `guidelines`, `brief`, `assistant`, `owner_access`), a sync no longer holds the daemon, and the boards stage skips conversations the account no longer has (see the engine's CHANGELOG).

#### Changed

- The README's engine note names the engine this release installs (3.8.0) and its 39 MCP tools.

## [2.2.7] — 2026-12-01

Installs engine 3.7.3 (pinned exactly in `package.json`): a webhook Zalo Bot's messages reach the daemon again, and the routing views answer again.

## [2.2.6] — 2026-12-01

Installs engine 3.7.2 (pinned exactly in `package.json`): a daemon no longer freezes while its storage usage is read or a sync checks attachments, a conversation deleted on another device can be cleared from the cache by `sync-cloud --full` (previewed with `--dry-run`), and a whole-group delete clears only that group.

## [2.2.5] — 2026-12-01

Installs engine 3.7.1 (pinned exactly in `package.json`): a full sync of a large account no longer stops a pool daemon on its own lease, and a stall line in the log says how full the heap was.

## [2.2.4] — 2026-11-30

Installs engine 3.7.0 (pinned exactly in `package.json`): Zalo Bot as a fourth official surface (`bot …`), bots running in an account's daemon beside its login, and the routing events the fleet controller publishes (see the engine's CHANGELOG).

## [2.2.3] — 2026-11-30

Installs engine 3.6.3 (pinned exactly in `package.json`): routing answers only the tagged message and holds no conversation, deletions match Zalo's (delete for me and whole-conversation deletes), and labels can be created, renamed and deleted (see the engine's CHANGELOG).

## [2.2.2] — 2026-11-29

Installs engine 3.6.2 (pinned exactly in `package.json`): the companion is a service and never taken for away, and a message for an offline client waits for it (see the engine's CHANGELOG).

#### Changed

- **Node 26 (the current LTS line) is the recommended runtime.** CI runs the tests on Node 26 as well as Node 22, and releases run on Node 26; Node 22.19 or later still works.

## [2.2.1] — 2026-11-27

Installs engine 3.6.1 (pinned exactly in `package.json`): fixes to 3.6.0's sync, among them the decode worker the 3.6.0 package left out (see the engine's CHANGELOG).

## [2.2.0] — 2026-11-27

Installs engine 3.6.0 (pinned exactly in `package.json`): a sync from the phone runs at the pace Zalo itself does (see the engine's CHANGELOG).

## [2.1.1] — 2026-11-27

Installs engine 3.5.1 (pinned exactly in `package.json`).

### Fixed

- **`zalo-mcp` with no arguments serves stdio, as documented.** The installers write
  `ZALO_MCP_HTTP_PORT` into the folder's `.env` as the port `--http` uses when given none, and the
  launcher handed it on to the engine, which reads it as "serve HTTP": every stdio client config
  (Claude Desktop, Claude Code, Cursor) started an HTTP server instead. That `.env` value is now
  used only by `--http`; a port set in the real environment or in `<CONFIG_DIR>/.env` still means
  HTTP, as the engine documents. dotenv 17 also printed a line on stdout (the stdio JSON-RPC
  channel) when it read the `.env`; it is quiet now, and the built-in reader no longer overwrites
  a variable already set.
- **The engine pin reaches every install.** The pin is the engine version a wrapper release was
  tested with. It lived in `package-lock.json`, which npm never publishes and the scripts did not
  use (`install` fetched only `package.json`, `update` installed `@latest`, `clean` deleted the
  lock), so installs floated to whatever engine was newest. `package.json` now names the engine
  version exactly instead of the `^3.0.0` range, which every npm version reads: `npm install -g`,
  `install`/`init` and `update` (by `package.json` alone, as `npm install -g` does; never
  `@latest`) install exactly the pinned engine, and `clean` keeps it. `package-lock.json` stays
  the repository's lock for CI.

## [2.1.0] — 2026-11-15

### What's changed since v2.0.9

- **Requires engine 3.0.0** (`@ardennguyen/zalo-agent-cli` `^3.0.0`). The engine replaces zca-js with
  its own Zalo engine, built from and tracking Zalo's current protocol, so it keeps working with
  the latest Zalo version without waiting for a third-party library.
- **37 MCP tools**, ten of them new (`zalo_conversation`, `zalo_profile`, `zalo_auto_reply`,
  `zalo_quick_message`, `zalo_catalog`, `zalo_bank`, `zalo_cloud`, `zalo_sticker`, `zalo_link`,
  `zalo_official`): every CLI command has an MCP action, the Official Account, ZBS and Social
  commands included.
- **Destructive actions are asked about first.** Guarded MCP actions take `confirm` and `dryRun`, and
  `confirmMode` (`agent`, `human` or `off`) decides who confirms; destructive CLI commands run through
  `zalo-mcp` need `--yes` and exit 2 without it.
- README (Vietnamese and English) and `docs/account-pinning` updated for the new engine.
- **Node 22.19.0 or later**, as the engine needs; `zalo-mcp.ps1` / `zalo-mcp.sh` check the minor version too.
- The startup log masks the webhook URL (`--webhook`, `-w`) besides `--auth`, `--client-secret` and `--webhook-secret`.
- Dependencies resolved past published advisories (`npm audit --omit=dev`: 0).

### Usage notices

- **Breaking, MCP clients:** read `msgId` (not `id` or `messageId`) and `userId` (not `uid`); send
  `threadType` as `"dm"` or `"group"` (a number is refused); every id is a string. The new tools,
  `zalo_friend`, `zalo_group` and `zalo_send_message` refuse an input they do not take.
- **Scripts that run destructive commands** through `zalo-mcp` add `--yes`.
- **`ZALO_QR_FLOW=legacy` is refused** by engine 3.0.0; remove it from `.env`.
- Update with `npm install -g @ardennguyen/zalo-mcp@latest`, or `.\zalo-mcp.ps1 update` /
  `./zalo-mcp.sh update` in a one-folder install.

[Unreleased]: https://github.com/ardennguyen/zalo-mcp/compare/v3.10.3...v2.0-dev
[3.10.3]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.10.3
[3.10.2]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.10.2
[3.10.1]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.10.1
[3.10.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.10.0
[3.9.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.9.0
[3.8.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.8.0
[3.7.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.7.0
[3.6.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.6.0
[3.5.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.5.0
[3.4.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.4.0
[3.3.1]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.3.1
[3.3.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.3.0
[3.2.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.2.0
[3.1.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.1.0
[3.0.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v3.0.0
[2.11.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.11.0
[2.10.3]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.10.3
[2.10.2]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.10.2
[2.10.1]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.10.1
[2.10.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.10.0
[2.9.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.9.0
[2.8.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.8.0
[2.7.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.7.0
[2.6.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.6.0
[2.5.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.5.0
[2.4.1]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.4.1
[2.4.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.4.0
[2.3.2]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.3.2
[2.3.1]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.3.1
[2.3.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.3.0
[2.2.9]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.2.9
[2.2.8]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.2.8
[2.2.7]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.2.7
[2.2.6]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.2.6
[2.2.5]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.2.5
[2.2.4]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.2.4
[2.2.3]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.2.3
[2.2.2]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.2.2
[2.2.1]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.2.1
[2.2.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.2.0
[2.1.1]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.1.1
[2.1.0]: https://github.com/ardennguyen/zalo-mcp/releases/tag/v2.1.0

# Claude Code — Installed Plugins & Skills

_Snapshot taken 2026-08-20. Not part of the ArefinLab Student Portal product — this documents the local Claude Code CLI environment used to build it._

## Plugin scope

All plugins below are installed at **`Scope: user`** — i.e. local to this machine/user account, not shared via any project config. None are "global" in the sense of being checked into a repo or shared with a team. No action needed.

## Plugin marketplaces added

- `thedotmack` — source for `claude-mem`
- `claude-plugins-official` — source for `context7`, `code-review`, `frontend-design`, `security-guidance`, `superpowers`, `vercel`
- `voltagent-subagents` (`VoltAgent/awesome-claude-code-subagents`) — source for the three `voltagent-*` plugins

## Installed plugins

| Plugin | Version | Scope | What it adds |
|---|---|---|---|
| `claude-mem` | 13.15.2 | user | Persistent memory/search across sessions (corpus search, timeline, standup, etc.) |
| `code-review` | unknown | user | PR/diff code review skill |
| `context7` | unknown | user | Live library/framework documentation lookup |
| `ecc` | 2.2.0 | user | Large agent/skill/hook collection (~440+ skills, ~70 agents) — build/test/review workflows, language patterns, orchestration, ops tooling |
| `frontend-design` | unknown | user | Frontend design skill |
| `security-guidance` | 2.0.7 | user | Security review guidance |
| `superpowers` | 6.3.0 | user | Process skills: brainstorming, TDD, systematic debugging, plan-writing, git worktrees, code review workflow |
| `vercel` | 0.45.1 | user | Vercel deploy/env/status skills + AI/Next.js/performance agents |
| `voltagent-core-dev` | 1.0.2 | user | 11 full-stack agents: API design, backend/frontend/fullstack dev, GraphQL, microservices, mobile, Electron, UI design, WebSockets |
| `voltagent-lang` | 1.0.4 | user | ~30 language/framework specialist agents (TypeScript, Python, Go, Rust, Java, C#, PHP, Rails, Swift, Kotlin, Next.js, React, Vue, Angular, SQL, PowerShell, etc.) |
| `voltagent-qa-sec` | 1.1.1 | user | ~15 QA/security agents: code review, pentesting, security/compliance auditing, chaos engineering, accessibility testing, debugging, performance |

## MCP servers connected

- `playwright` — browser automation (added via `claude mcp add playwright npx @playwright/mcp@latest`)
- `claude-in-chrome`, Google Drive/Gmail/Calendar, and various `plugin_ecc_*` / `plugin_vercel_*` MCP tools — bundled with existing plugins, not newly added this session

## Skills (bundled per-plugin, not installed individually)

| Source | Approx. skill count | Notes |
|---|---|---|
| `ecc` | ~440+ | Largest set — language patterns, build/test/review workflows, orchestration, ops |
| `vercel` | ~30 | Deploy, env, Next.js, AI SDK, storage, etc. |
| `claude-mem` | ~18 | Memory search, timeline, standup, weekly digests |
| `superpowers` | 13 | Brainstorming, TDD, debugging, plan-writing, git worktrees |
| `frontend-design`, `code-review` | 1 each | Single-purpose skills |
| Built-in (not plugin-sourced) | ~15 | `design`, `dataviz`, `artifact-design`, `update-config`, `run`, `init`, `security-review`, `claude-api`, `claude-in-chrome`, `loop`, `schedule`, `keybindings-help`, `fewer-permission-prompts`, `simplify`, `technical-rewrite`, `push-main` |

## Session config changes (not plugins)

- Default model set to **Sonnet 5**
- Default effort level set to **medium**

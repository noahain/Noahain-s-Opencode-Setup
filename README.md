# Noahain's OpenCode Setup

AI coding agent configuration for [OpenCode](https://opencode.ai). Includes subagent definitions, skill packages, behavioral guidelines, plugins, commands, and MCP servers.

## Repository layout

A clone contains the setup files at the repository root:

```
├── opencode.json           # agents, plugins, MCP servers, policies
├── cli.json                # terminal / TUI preferences
├── dcp.jsonc               # Deep Context Preservation config
├── AGENTS.md               # behavioral guidelines (loaded as instructions)
├── .env.example            # environment variables for API keys
├── commands/               # custom commands
├── prompts/                # system prompts for each subagent
├── skills/                 # 127 reusable skill packages
├── plugins/                # custom plugins
│   └── deepseek-files.ts   # DeepSeek Files API uploads for attachments
├── package.json
└── bun.lock
```

On the maintainer's machine the working tree is checked out one level down:

```
Noahain's Opencode Setup/
└── setup/                  # the repository working tree
```

Opening the parent `Noahain's Opencode Setup` folder in OpenCode uses only the global config. Opening `setup/` directly would also load this repo's `opencode.json` as a project config.

## Installation

Clone or symlink this repository into your OpenCode config directory:

```powershell
# Windows (symlink requires Developer Mode or an elevated shell)
New-Item -ItemType SymbolicLink -Path "$env:USERPROFILE\.config\opencode" -Target "<path-to-this-repo>"
```

```sh
# macOS / Linux
ln -s "/path/to/Noahain's Opencode Setup/setup" ~/.config/opencode
```

Then export the API keys listed in `.env.example` (or set them as system environment variables) before starting OpenCode. `opencode.json` references `CONTEXT7_API_KEY` with `{env:CONTEXT7_API_KEY}` substitution; `deepseek-files` uses the connected DeepSeek provider or `DEEPSEEK_API_KEY`. OpenCode creates `service.json`, `node_modules/`, and `backups/` on first run; they are gitignored.

## Subagents

| Agent | Model | Access | Purpose |
|---|---|---|---|
| `vibe-tester` | `jarvisai/gpt-6-astra` | shell | Spec validation & gap analysis |
| `git-agent` | `opencode/muse-ember-1.1-free` | shell | Git operations |
| `docs-fetcher` | `opencode/muse-ember-1.1-free` | none | Documentation lookup |
| `test-engineer` | `opencode/muse-ember-1.1-free` | shell | Build/test/lint |
| `spec-verifier` | `opencode/deepseek-v4.1-flash-free` | shell | Spec compliance |
| `code-reviewer` | `jarvisai/gpt-6-astra` | shell | Code quality review |

All subagents deny `edit` on `*`. Context compaction is configured under `agents.compaction` with `opencode/muse-ember-1.1-free`.

## Commands

| Command | Purpose |
|---|---|
| `/full-autonomy` | Hands-off setup, testing, and experimentation (still asks before destructive actions) |
| `/impeccable` | Frontend design review and improvement |
| `/learned` | Summarize session learnings into `AGENTS.md` blocks |
| `/rpd` | Fewest model requests: inline work over subagents, skip optional checks |
| `/skillhelp` | Recommend skills for the current task |
| `/subagent-driven-development` | Gate completion with `vibe-tester`, `spec-verifier`, and `code-reviewer` |

## MCP servers

| Server | Purpose | Auth |
|---|---|---|
| Context7 | Library documentation queries | `CONTEXT7_API_KEY` |
| Chrome DevTools | Browser automation (attaches to your Chrome) | None |
| cua-driver | Background GUI automation (`cua-driver.exe mcp`) | None |
| figma | Figma design/code bridge | OAuth via `/mcps` (disabled in config) |
| monoloth | Monolith app MCP server | None |
| Roblox_Studio | Roblox Studio MCP via `%LOCALAPPDATA%\Roblox\mcp.bat` | None |

`cua-driver` and `monoloth` use absolute local paths (`C:\Users\nova1\...\cua-driver.exe` and `F:\Coding Projects\Monolith\src-tauri\target\debug\monoloth.exe`); update them for another machine.

## Plugins

- `superpowers` — skill-based development workflow
- `@tarquinen/opencode-dcp` — deep context preservation
- `opencode-wakatime` — WakaTime activity tracking
- `opencode-handoff` — session handoff
- `plugins/deepseek-files.ts` — uploads attachments through the DeepSeek Files API and rewrites them as file references

## Policies

- `provider.use` for `nvidia` is denied.

## Notes

- The repository is public. Never commit real API keys, `.env`, or `service.json`.
- Provider definitions are intentionally omitted from the public config. Agents reference `jarvisai/*` and `opencode/*` models, so configure those providers in your own OpenCode setup.
- `AGENTS.md` holds the behavioral guidelines: delegation rules, autonomous bug fixing, verification requirements, and the opt-in mode commands (`/rpd`, `/subagent-driven-development`, `/full-autonomy`).

## License

MIT

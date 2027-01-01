# quickband: instructions for agents

A side panel for Claude Code in the terminal, on macOS: a mod (function-hooks plugin) in TypeScript/TSX. What it does is in
[README.md](README.md), the details in [docs/](docs/). Where the work stands is in `progress.md`, if you have it: a
local file of the maintainer that is not in the repository. Read it first.

## One public repository

- `YigitBolat/quickband-claude-code` is the only repository: development, history and releases. Everything pushed here can be read by anyone,
  branches, pull requests and commit messages too.
- People install from `main`. What is merged there reaches them with their next update: merge only what works.
- Before every push look through the whole diff and the commit messages. Not allowed: keys and tokens, e-mail addresses, home folder paths, links to
  Claude sessions, chats, screenshots with real data, names of other projects.
- Commits carry the GitHub noreply address, merges too: `gh pr merge --merge --author-email <the noreply address of git config user.email>`.
- The maintainer's own Claude Code loads the mod from this checkout, so the checked out `main` runs there.
- Before 1.0.1 the mod was made in another repository, which is archived. Its history is not brought here.

## Layout

| Path | What |
|---|---|
| `.claude-plugin/` | manifests and the icon. `types/` in it is written by Claude Code and ignored |
| `hooks/` | the code, each module with its `*.test.ts(x)` beside it. `register.tsx` is the entry and already too large: new code goes into modules |
| `themes/` | written from `hooks/palette.ts` by `node tools/themes.mjs`, not by hand |
| `tools/` | helper scripts: `themes.mjs`, `bump-version.py` |
| `assets/`, `docs/` | pictures of the READMEs; documentation |

Beside the repository, on the maintainer's Mac only: `../extras/` (reports, drawings, measurements). It is never published. Keep
it clean. What is no longer needed goes to the macOS Trash (`trash <path>`, never `rm`).

The backup is GitHub: every branch and tag is pushed. There are no separate backup files.

## Work

- Never on `main`: one branch per piece of work, in `.worktrees/<branch>`. Commit there, push, open a pull request.
- The owner decides on each merge, tag and release: ask, and wait for the yes. Remove the worktree after the merge; the branch stays.
- Before a pull request: `claude plugin test .`, `claude plugin validate .` and `node tools/themes.mjs --check`.
  Many tests watch the clock. On a busy machine some time out: run those again by themselves before you call them broken.
- The mod makes no network call of its own and deletes nothing for good. Both READMEs change together.

## Versions

`X.Y.Z` says how finished an update is, not what kind it is:

- `X`: full release. `Y`: beta, a tested update. `Z`: alpha, a small update that is not fully tested yet.
- Raising a number sets the ones after it to 0. A tested fix after a full release raises `Y` (1.0.0 -> 1.1.0).
- This holds from 1.1.0 on. Older numbers and tags stay as they are.
- The same number stands in `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` (`python3 tools/bump-version.py <old> <new>`
  writes both), `CHANGELOG.md` and the annotated tag `vX.Y.Z`. The tag is set after the merge and never moved.

# Security: what quickband reads, writes and runs

Mods are **not sandboxed**: they run as code with your user's permissions. Read [`hooks/register.tsx`](../hooks/register.tsx) before you install, and run `claude plugin validate <folder>` to list what a mod hooks and calls.

What quickband does, checked against its code:

### What leaves your computer

The mod has no server of its own. The two direct model calls use the active Claude Code connection. Attached file paths also accompany prompts and an active folder path goes into the conversation. Wherever a user profile path below starts with `~/.claude`, the absolute path set through `CLAUDE_CONFIG_DIR` takes precedence.

- **Chat titles.** Only if you enable **Settings → Box → Haiku titles** (off by default), including at startup. When a listed chat of the current project inherits the previous title (see [Chats](features.md#chats)), up to 1500 characters of the first messages you typed there go to `haiku` to name it, and again once when it has three.
- **Mini Claude.** Submitting a question or retrying sends up to 12 messages of that small chat including your question, plus a fixed instruction, to the model shown there (`haiku`, `sonnet` or `opus`). Nothing of your conversation, your files or your project is put into it, and the mod writes it to no file.

A click on a site asks macOS to open it in your browser (`open <url>`). The `Remote` button runs Claude Code's `/remote-control`: from then on **Claude Code** connects this session to claude.ai, until you disconnect.

Quickband can display private information across projects on the same screen. Mini Claude can keep its own history across main conversation changes until cleared. Web page and SVG previews open in your browser and can request external resources. The live card, the line above the input box and the working line show file names, a search's words or pattern, a site's host, the description Claude gave a command or an agent, a connector's name and task names; never a command line itself.

### What it deletes

Only a chat you delete with `✕` and then confirm, moved to the Trash (with `/usr/bin/trash`, or by Finder where macOS does not have that program), never removed for good: its transcript files, the folders beside them, its background job's folder (`~/.claude/jobs/<id>`) and `file-history/<id>`, `session-env/<id>`, `tasks/<id>` under `~/.claude`. `history.jsonl` and git worktrees are not touched. Nothing else.

### What it writes

- **A chat's name**, when you rename a chat that nothing is running: two rows (`custom-title` and `agent-name`, what `/rename` writes) are **added** to its transcript, which is never rewritten; `custom-title.json` in the folder beside it; and the name in its job's `state.json`. The chat on screen is renamed by running `/rename`.
- **`~/.claude/quickband.json`**: made at the first start, and changed only on your click. Adding or removing a folder changes only its `folders` list, a site only its `sites` list; `edit the words and the logo` adds samples of `workingLines` and `logo` where there are none.
- **Claude Code's store for this plugin:** the outputs list (file paths, times, the chat and the folder, last 14 days), the mining counter (three numbers for each of the last 14 days), pinned chats, names the small model gave to chats, whether you closed the panel, the last reported usage limits (kind, percent, reset time), which chat is being opened in which window, and, until it was shown, that the note of the first start is due.
- **Your conversation:** a short note when you change the active folder or take away the attached files; a line that only you see (`Interrupted · …`) when you stop a turn with `■`. The active folder, the attached files and their switch are kept with the conversation's transcript; the paths of attached files go to Claude with your prompts.
- **The input box**, when you click a saved prompt or its button, pick a `;` suggestion or press `put the answer in the box`. It never sends it.
- **The clipboard**, only when you press `copy` or `copy path`.
- **`quickband-voice-stop`** in your temporary folder: one line that tells the dictation script to let the key go.

What you choose in the Settings tab is saved by Claude Code itself, through its `/config` mechanism; a palette picked before 1.0 is saved once under its new English name in the same way. A model, an effort or `/voice tap` picked here is saved as when you type the command.

### What it reads

- **For the chat list:** the first 64 KB and the last 256 KB (up to 4 MB when the last message is further back) of the saved conversations of **every folder** (`~/.claude/projects`), the newest first and only as many as the list needs, to get their titles, folders and times (shown in the panel, kept nowhere); each background job's `state.json` (`~/.claude/jobs`); Claude Code's list of running sessions (`~/.claude/sessions`).
- **While you search, and before a chat is renamed or deleted:** every saved conversation.
- **Before it opens a chat of another folder:** the `.claude/settings.json` and `settings.local.json` of that folder, Claude Code's settings and `~/.claude/plugins/installed_plugins.json`, only to see whether this mod runs there.
- **Settings:** `~/.claude/quickband.json` and its own `quickband.example.json`; `~/.claude/keybindings.json` (only the `voice:pushToTalk` binding); `~/.claude/settings.json` (only `voice.mode`, `voice.enabled`, and the palette of this mod while none is set under its present name); Claude Code's `language`, `theme` and the choices for `model`, and its `preferredNotifChannel` while notifications are set to `all`; the Mac's list of preferred languages while the mod's language is `automatic`.
- **The session:** its folder, model and permission mode; the paths and commands in Claude's tool calls (for the outputs list and the folder restriction); context size, rate limits, estimated cost and the list of agents; and, once a minute and when something may have changed it, whether the session is stored off this machine (that is how the `Remote` button knows it is connected).
- **The input box:** whether it is empty (for the prompt buttons) and the word that starts with `;` (for the suggestions); its text while you dictate with the microphone, to keep your draft and your words, and when you press a saved prompt in its tab, to see whether something stands beside the cursor. None of it is stored.
- **The variables** `CLAUDE_CONFIG_DIR`, `HOME`, `TMPDIR`, `TERM`, `TERM_PROGRAM`, `TMUX`, `COLORTERM`, `COLORFGBG`, `NO_COLOR`, `LC_ALL`, `LC_MESSAGES` and `LANG`.
- **While a hold recording runs:** the number, owner and layer of the windows on screen, not their titles or contents.
- **Files Claude wrote:** whether they are still there. Their contents are not read, except that `file` looks at the first bytes of a file with an unknown extension when you preview it.

### What it runs

By itself:

- `git status --porcelain=v1 --branch -z`, `git rev-parse --show-toplevel` and `git log -1`, for the Project tab; all with `GIT_OPTIONAL_LOCKS=0`, so they write nothing.
- `ps`: which of the listed sessions are still running, and since when.
- `date +%z`: the local time zone.
- `defaults read -g AppleLanguages`: once when the mod is loaded, while its language is `automatic`.
- `scutil --nwi`: does this Mac have a network? It reads the system's own state and sends nothing. Only while the panel or the small miner beside the box is shown: when that comes up, when a turn starts or a request fails, and every 30 seconds; every 10 seconds only while something is wrong.
- `osascript` with `display notification`, the words as arguments: only with notifications on, and only where the terminal shows none.

Only when you click something:

- **Files and sites:** `open`, `open -R` (Finder), `open -t` (the settings file in your text editor), `open -a TextEdit|Preview|"QuickTime Player"|<your browser> <file>` (preview; a script such as `.sh` is opened as text, never run), `file --brief --mime-type` (for an unknown extension), `osascript -l JavaScript` (only to ask macOS which browser is your default).
- **Dialogs:** `osascript` for the file picker, the folder picker, the name of a chat, and the name and address of a site.
- **Chats:** the slash commands `/resume`, `/cd` and `/rename`; `perl` over the saved conversations while you search (the words you look for go in as data); `sh` with `cat >>` to add the rows of a name; `sh` with `echo $PPID` before a chat with a background job is deleted (which Claude Code this is); `claude stop <job>` when you delete a chat with a job, or pick an idle job from a chat that is itself in the background; `kill -TERM <pid>` after you press `close there, open here`, for that one session; `/usr/bin/trash`, or `osascript` telling Finder, after you confirm deleting a chat; `osascript` telling Terminal to run `cd <folder> && claude --resume <id>`, `claude attach <job>` or `claude` when you press `open in new window` (macOS may ask once for permission to control Terminal).
- **Claude Code's own commands:** `/model`, `/effort`, `/remote-control`, `/theme`, and `/voice tap` when you press `switch to tap mode`.
- **Keys:** `osascript` presses keys for the permission mode (`shift+tab`), for ending Remote Control (↑ ↑ Enter in Claude Code's panel) and for dictation (your dictation key, `Ctrl+S`, `Esc`; in hold mode repeatedly, while it can see that the same window of your terminal is in front). Only while your terminal is the front app, and only with the Accessibility permission.

## The working-folder restriction

**It is a convenience guard, NOT a sandbox.** It only looks at Claude's tool calls; it does not isolate anything. While a folder is active:

- File tools (Read, Write, Edit, MultiEdit, NotebookEdit) are checked on the real location of the path (a relative path counts from the active folder and is passed on as that absolute path), with **symbolic links resolved** (a path that does not exist yet is checked through its closest existing parent, and a dangling link is refused). Any `..` part and any `~user` form is refused.
- One exception, for reading only: Read, Glob and Grep may also reach `~/.claude/projects/` (memory, saved tool results) and the session scratchpads under `/tmp/claude-*/` (`/private/tmp/claude-*/`). That covers the saved data of your other projects too. Nothing can be written there, and Bash is not excepted.
- Glob and Grep: `path`, `pattern` and `glob` are all checked the same way, each part of a `{a,b}` too. Because a Grep `pattern` is a content regex, a pattern that starts with `/` or `~`, or has a `..` part, is refused too, even when you only meant to search for that text.
- Bash commands, and the `command` of the Monitor tool, are refused if they contain `$`, `${`, `$(` or a backtick (shell expansion could build a path the check cannot see), a `..` path part (also right behind an option, `-C..`, or as dots and wildcards such as `.?` and `.*`, with which bash finds `..`), a `~user`, `~+` or `~-` form, a `cd`, `chdir` or `pushd` without one folder that can be checked (none, `-`, a wildcard, two of them) wherever a command can start, also inside `sh -c`, `eval`, `trap` and `alias`, a `popd` without a sure `pushd` before it, an absolute or `~` path that leaves the folder (also right after `>`, `<`, `|`, `;`, `&`, `=`, `,` or `@`, attached to an option as in `-o/path`, or made by brace expansion as in `{/etc/passwd,}`), or a word that exists in the folder but leads out through a symbolic link, counted also from a folder the command goes to (however the name is written: in quotes, with backslashes, after `>`, `>!`, `&>` and the like, or glued to an option; this check does **not** follow wildcards, so a link that only `*.txt` finds can still be read that way. The restriction is a guard against mistakes, not a security boundary), or a command that is only known when it runs (`[c]d`, `{a,b} x`, a wildcard followed by a bracket). `//path` counts as a path unless it is part of a URL such as `http://`. These system paths are allowed: `/dev/null`, `/dev/stdin`, `/dev/stdout`, `/dev/stderr`, and anything under `/usr/bin/`, `/bin/`, `/usr/local/bin/`, `/opt/homebrew/bin/`, `/usr/sbin/`, `/sbin/`. Allowed commands run in the active folder in a shell of their own, so the session itself stays where it was. In a folder whose own name has a blank, quote or bracket, write paths quoted or with backslashes; such a path is refused in a command that reads its words a second time (`sh -c`, `eval`, `xargs`, `env -S`, `.` or `source`, …), and so is every word on such a path that holds an unquoted wildcard or brace, harmless ones like `ls "My Proj"/*.md` included — go into the folder without the wildcard, or use the file search tools.
- A side effect: some harmless commands are refused too, those that use `$` (`for f in *.ts; do echo "$f"; done`) and those with text that looks like a path (`python3 -c "print(4 / 2)"`). Text is let through where every program in the command only prints, searches or keeps a commit message, as in `sed -n '/x/p' a.txt`, `rg "/api" src` or `awk '{print $1}' a.txt`, and so is the message of `git commit -m "a / b"`, also in the form `git commit -m "$(cat <<'EOF' … EOF )"` that Claude likes, as long as macOS's own bash would surely read it as text too; so are `ls -d .*` and a `popd` that undoes a `pushd` of the same command. A refusal tells Claude what to do instead: mostly, to put the text into a file in the folder and use that file.

What it does **not** stop: a program the command starts can still read or write anywhere (for example a script or interpreter that builds a path itself, or a path assembled in a way the text check cannot see); MCP tools are not restricted at all; and I have not verified that calls made by subagents pass through the same check. For real isolation use Claude Code's sandbox or a separate user account.

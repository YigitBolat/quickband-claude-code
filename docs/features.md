# What quickband does, in detail

The short version is in the [README](../README.md). Here every part has its own section. The settings are in [configuration.md](configuration.md), what the mod reads, writes and runs in [security.md](security.md), and the microphone button in [dictation.md](dictation.md).

## The panel

The tabs and their content sit in Claude Code's side panel, beside the conversation and framed, so they never run into its text and code. It opens with the session (on a terminal narrower than 144 columns, once you press `◫ Panel`; below 110 columns it sits above the input box). `◨ Panel` at the bottom left under the input box (`◫ Panel` while closed; in a narrow window the sign alone) or Claude Code's own `✕` on the panel closes it, and it stays closed in later sessions until you open it again. The model, effort and mode menus, attached files, the microphone and `Remote` stay by the input box. What the mod has to tell you (a path was copied, a file could not be opened) stands at the foot of the panel, or above the input box while the panel is closed or small. It goes away after 20 seconds, or at once with its `✕`.

Every tab and action is a word you can click; it lights up under the pointer. The open tab is filled with its own colour, the chosen value with the accent colour. A few optional keyboard shortcuts exist (see [configuration.md](configuration.md)), but they work only while the panel has the keyboard focus (after a click or `ctrl+x` `tab`); **nothing you type into the input box is ever taken by the mod, digits included.**

## The tabs

### Project

The session's working folder (the active folder while you have chosen one), its git branch, one plain sentence (`3 files not committed, 2 commits not pushed; last: <message>, 2 h ago`) and the changed files, each marked new, edited, deleted, moved or conflict. A click previews a file (scripts open as text, nothing is run); ten are listed, `more` shows the rest. `open in Finder`, `copy path` and `refresh` are under the list. Only read-only git commands are run.

### Outputs

Files that Claude created or edited today (from its Write/Edit/NotebookEdit tool calls), newest first, as `time  name  folder`, fifteen at a time (`more` shows the next ones). Choose `this chat`, `this folder` (files in it, or written while working there) or `all`. A file that is no longer there is marked `not found`. Click a row to open the file (only known kinds of text, document, picture, sound and film files are opened, also when the name is a link; everything else, such as scripts, programs and files without an ending, is marked `⚠` and only shown in Finder). Each row also has `Finder` (reveal in Finder), `preview` (**opens the file in the Apple app that suits it**: text and code in TextEdit, images and PDF in Preview, audio and video in QuickTime Player, web pages and SVG in your default browser; apps, installers and disk images are only shown in Finder, never opened) and `copy path`. When the list has files of two or more kinds, filter chips (`all types`, `.md`, `.ts`, ...) appear, one for every kind. `◀` / `▶` step through the last 14 days.

### Sites

Your bookmarks as buttons; a click opens them in the default browser. `+ add site` asks for a name and an address in two macOS dialogs (`example.com` gets `https://`, `localhost:3000` gets `http://`), `remove a site` asks before it removes one; only the `sites` list of your settings file is rewritten. An address that still holds a placeholder is said so, and `open settings file` opens the settings file.

### Folders

Add up to 3 folders, the one this session is in with one click (`+ add this folder`) or any other with macOS's folder picker (`+ choose a folder…`); click one to make it the **active folder**, `×` to remove it. While a folder is active every tab says `Claude is limited to: <folder>` with a `remove` button. A folder that no longer exists is marked `not found` and cannot be made active.

While a folder is active, Claude's file tools and commands that reach outside it are blocked. Lifting it leaves the session in the folder it was in before. This is a guard, **not a sandbox**: see [security.md](security.md#the-working-folder-restriction).

### Usage

The model, how full the context is, the 5-hour and weekly limits as bars (Claude Code leaves the 5-hour one out between two windows; the mod keeps its row at zero until the next reply) with a mark for how far into each window you are, when it resets and how long is left (that line turns amber when usage runs ahead of the clock; before a session's first reply the last known limits, labelled). Context, 5 hours and week have a colour each; a bar turns amber from 70 % and red from 90 %, an **estimated** cost, and how many agents are running. A compact button does what `/compact` does (between turns only). It shows only what Claude Code reports: when a number is missing (for example no limit data in the last reply) it says so instead of guessing.

At the foot of the panel, always in view: context, the 5-hour window and the week, with the time left. A click opens the usage tab, unless you have hidden it.

### Prompts

Your saved prompts as buttons. A click puts the text into the input box, on a line of its own when something stands there; it never sends it, you press Enter yourself.

### Settings

Six pages (theme, look, screen, box, shortcuts, notifications) with buttons: palette and backdrop; language, start tab and which tabs are shown; what is drawn; what stands around the input box; keyboard shortcuts; notifications. The same settings are rows in Claude Code's `/config` menu.

## Chats

The saved conversations of **every folder** on this Mac, the ones of the agent view by their job names, newest first, each with its folder's name and how long ago. A conversation that moved to the background is one row. As many are shown as the panel is high; `more` reaches all of them. `●` is the one on screen, `open` means another window has it, `background` or `working` a background job. A click opens it where that is safe (two Claude Codes must never write one conversation):
- **nothing runs it**: it opens here, as `/resume` does. If it belongs to another folder, the mod goes there with `/cd` first, so that folder's settings and CLAUDE.md apply from then on (the panel says so). An empty conversation is started before the `/cd`, so the one you leave stays in its own folder. Where quickband would not run in that folder (installed for one project only, switched off there, or `disableAllHooks`), nothing moves: the panel says why and offers a new window.
- **it runs in the background**: joined live with `/resume`, and what was on screen goes on in the background. When the chat you are in is itself in the background, an idle job is stopped and opened here; a working one is offered in a new window (`claude attach`).
- **it is open in another terminal and idle**: the panel asks `close there, open here`. Only with your yes, and only when that one Claude Code can be told for certain, it is asked to end and the chat opens here once it has; text typed there but not sent is lost, and the question says so. A working one, or one in VS Code or the Claude desktop app, is left alone and the panel says where it is.
- **Claude is working in this chat**: two buttons, `open in new window` (at once, in a new window of macOS's Terminal, also when you use another terminal; not for a folder with `'` or `\` in its name; pressed in two windows for the same chat it opens one) and `open here when the answer is done`. `+ new` offers the same.

`✎` renames as `/rename` does, so `/resume` and the agent view show the name too; empty brings the automatic name back, saving without a change writes nothing, and a chat that is open elsewhere is not renamed. A name may have up to 200 characters; a longer one is cut, and you are told. `✕` asks first, stops the chat's background job, and moves **every part** of the chat to the Trash; a job's git worktree is left where it is, and a chat that is on screen or open in another terminal cannot be deleted. Chats of the Claude app and claude.ai are not Claude Code conversations and do not appear, and neither do conversations that only programs ran (`claude -p`, the SDK). A chat whose background job is running another chat by now is not deleted until that is settled; the panel says so. The time is that of the last message, so just opening a chat does not change it. A chat started by `+ new` or `/clear` in a named (background) session inherits that name and gets no title from Claude Code; quickband uses the first words locally unless you enable **Settings → Box → Haiku titles**. Enabling it lets quickband send message excerpts to Haiku for those chats in the current project and uses your quota.

### Finding and pinning

`⌕ find` filters while you type, by chat and folder name at once and a moment later by what was said, by you and by Claude, in every chat: words in any order, Turkish letters and case do not matter (`cikti` finds `Çıktı`). It says `searching…` until it is through, and says so if some chats could not be searched; Enter opens the first match that is not on screen already. An accent of another language is to be typed (`café`). With a draft in the input box a macOS dialog asks instead, as the panel can take the keyboard only from an empty box. `☆` pins a chat of any folder to the top, also an old one.

### Mini Claude

`✦ Claude` in the panel's tab row opens a small chat of its own for quick questions, with its own model (`haiku` to start). Switching main conversations can preserve Mini Claude history. Use `clear` to reset it. The main conversation is separate from Mini Claude and `put the answer in the box` copies the last answer into the input box. The field is three rows tall and grows as you type, up to 6 rows in a small panel and more in a taller one; past that it says how many rows are above (`↑ 5 more line(s) above`). `copy` and `delete` under `draft:` act on the whole draft (up to 20,000 characters; a longer one is not sent and says so), every answer has its own `copy`, and a long answer is folded behind `↓ 16 more line(s)`. It can be asked while Claude is working. Every question is a model request and uses your quota.

## The conversation

Your message lies on a plate with rounded corners; a long one shows three rows and `⌄ 5 more lines`, a click opens and closes it. Claude's replies and tool calls are steps on a thin line, each with a dot: grey for words, coral while a call runs, green, red or amber when it has ended well, failed or was stopped, and grey for a command you refused (`you refused it, not run`). A fenced code block is framed with its language, line count and a `copy` button; one over 20 lines is folded to 12 and unfolds with a click. `ctrl+o` shows everything as Claude Code draws it. Settings → *Screen* switches the plate, the dots and the frames off one by one.

### Tool calls

A shell command stands on a plate (`$` and up to five rows) with the first three and the last five lines of its output; `206 more lines ⌄` shows all of it, `copy` copies it. An edit shows its changed lines and `+3 −2`; reading and searching are one line. The name of a file opens it in its usual app (only known kinds of text, document and picture files; anything else is shown in Finder). Several calls in a row are one line (`2 files read · 1 command ⌄`) that opens into their cards. An opened card shows up to 400 lines. Of a very long output Claude Code keeps a part: the card says that it was cut and how long all of it is, and `show in Finder` leads to the saved file. A picture is named with its size, a command that goes on in the background has a grey dot; questions, agents and the calls of connected services look as Claude Code draws them while they run. Settings → *Screen* → *Tools*: `card`, `one line` (each finished call a quiet line, as before 0.20) or `Claude Code`.

### The working line

While Claude works, three running dots stand before the job, what it is done to and how long the turn has lasted (`Whittling the code · register.tsx`, `Running the tests · Run the tests`), with a light phrase that changes every 8 seconds. A shell command is only sorted into tests, git, install or other, and its description is shown, never the command. When there is nothing exact to say (thinking, waiting), your own lines from `workingLines` in the same file are used if you have changed them. Settings → *Screen* switches each of these parts, and its last button puts both lists into the file for you to change.

### Live card

Two rows at the top of the side panel say what Claude is doing right now ("Reading app.ts", "Thinking", "Waiting for you") and for how long; when it is done, how long it took. While Claude keeps a task list the second row is its progress (`2/5` and the task at hand).

### Header

The mod's own cat with a greeting, your own logo, or Claude Code's. For your own, write the lines under `logo` in `~/.claude/quickband.json` (8 lines of 60 characters at most).

## Around the input box

While the box is empty your saved prompts stand above it as buttons (a click puts the text in the box, nothing is sent); a word starting with `;` suggests them as you type; the empty box of a new conversation shows a short example line. While the panel is closed or has no room, the same place shows what Claude is doing in one line, a tiny cat or crab beside the box stirs with it, and the status line (after your own, if you have one) says the git branch and changed files, context, the 5-hour limit and how long the last turn took.

### The row under the box

At the left `+` (files), `◫ Panel`, `● 2 agents` while agents run and the attached files; at the right the model and the effort (`Sonnet 5.5  High`), `Remote`, the mode, and while Claude works a filled `■` that stops the turn like `Esc`, with the command that is running. It leaves a line that only you see: `Interrupted · What should Claude do instead?` (Claude Code writes the mode at the left itself too, for example `auto mode on`; a mod cannot remove that.) In a narrow window the row gets shorter names instead of a second line. A click on the model, the effort or the mode opens the choices in that same row, so a long text in the box cannot push them out of sight; `✕` or the word at the front closes them. The model menu offers Sonnet, Opus, Haiku and Fable (other variants stay available through `/model`). The effort shows as `Effort` until the first request (Claude Code does not tell a mod the level before that). Model and effort run `/model` and `/effort`, the same as typing them (Claude Code runs them once it is idle). The mode is switched by pressing `shift+tab` in your terminal, see *Switching the mode* below.

### Attached files

`+`, at the bottom left under the input box, opens the macOS file picker (select several at once, up to 10 files; files, not folders). Each file stands in that row as a chip: its name previews it, `✕` takes it off. What the row has no room for is counted (`+2`) and listed above the box. A line above the box says how many are attached; `clear` takes them all off (the files themselves are never touched). The paths are sent to Claude with each prompt you type, asking it to do the work inside those files. With **only these files** on (the default) Claude's Edit/Write/NotebookEdit calls outside the list are denied; reading other files stays possible. What the lock does and does not do:

- The list and the **only these files** switch are kept with the conversation: a resume brings them back, `/clear` starts without them. Nothing about them is written anywhere else.
- **Bash cannot be enforced.** The lock only checks Claude's Edit, Write, MultiEdit and NotebookEdit calls (subagents' calls included). A shell command (Bash, Monitor) or an MCP tool can still create or change other files; Claude is only asked not to.
- While locked, Claude Code's own scratch folder (`/tmp/claude-*/`), memory folder (`~/.claude/projects/*/memory/`) and plan folder (`~/.claude/plans/`, used by plan mode) stay writable.
- The paths are checked on their real location (symbolic links resolved); a path with `..` is refused.
- With a working folder active as well, both rules apply: an attached file outside that folder can neither be read nor changed.

### Switching the mode

Claude Code has no call that sets the permission mode, so choosing one presses `shift+tab` (with macOS System Events) until the engine reports that mode, at most one full round.

- Your terminal must be the **front app** and needs the **Accessibility** permission (System Settings → Privacy & Security → Accessibility). Otherwise a message says so and nothing is pressed.
- The keyboard must be in the input box (where a mouse click on one of the mod's buttons leaves it in Terminal.app). If the panel has the keyboard focus, `shift+tab` moves inside it and the mode does not change.
- While a question or permission dialog is open nothing is pressed, because `shift+tab` would answer it.
- The round passes through the modes in between, for a moment each. A mode your session does not offer cannot be reached; a message says so.

### Remote Control

A `○ Remote` button left of the model. A click runs Claude Code's own `/remote-control`, which makes this session reachable from claude.ai/code and the Claude mobile app; while connected the button is a filled purple `● Remote` (Claude Code shows whatever is under the mouse pointer inverted, so move the pointer away to see the fill). Press it again to disconnect: Claude Code offers no call for that, so the mod opens Claude Code's Remote Control panel and presses ↑ ↑ Enter to pick *Disconnect this session* (macOS, the terminal in front, Accessibility permission). It presses keys only while Claude is idle and nothing else is open; otherwise the panel is left for you to choose. It needs a claude.ai sign-in that offers Remote Control.

### Notifications

Off by default. A macOS notification when a turn that took 30 seconds or more finishes, and optionally when Claude waits for you.

It comes through Claude Code where the terminal can show it (iTerm2, Ghostty, kitty), else from macOS, under the name *Script Editor*; macOS may ask for your consent the first time. When one could not be shown, the *Notifications* page says why. There is one for each question: where Claude Code tells of it itself, the mod stays quiet.

## Colours

Settings → *Theme* changes the colours of everything the mod draws with one click. Until you pick one it is `Desktop`, or `Paper` where the terminal says that its background is light (iTerm2 and some others do, Terminal.app does not). There are `Desktop` (quiet grey and coral), `Night`, `Forest`, `Cave`, `Sunset`, `Paper` (for a terminal with a light background), or `Claude Code` (the colours of your Claude Code theme, as before 0.19). Every tab has a mark and a colour of its own. Words keep a contrast of at least 4.5:1 on dark terminals, on the panel and on its cards (`Paper`: on light ones).

On a terminal that shows only 256 colours (older versions of Terminal.app, tmux) the mod uses colours that such a terminal can show, at the same contrast. With `NO_COLOR` the open tab and the chosen values stand in brackets.

### Claude Code in the same colours

The palettes also come as Claude Code themes. A mod may not set one for you: the button on the *Theme* page opens `/theme`, and the line under it says which row to pick (`quickband Night`, for example). While Claude is working the list opens when the answer is done.

### Backdrop

A few faint stars, fireflies, snowflakes, crystals or dots in the cells the interface leaves empty, never over a word, beside the input box or in the panel. It follows the palette (`Claude Code` has none) or your choice, and changes every two seconds. It rests from a minute after your last key, click or answer until the next one, and while the window is not in front. With `"animation": false` in `quickband.json` it always stands still, and while Claude Code reduces motion it is not drawn at all. Fullscreen layout only. Settings → *Theme* → *Backdrop* → `none` switches it off.

## Week chart

Under the project tab, the last seven days of the calls the miner follows (reading, writing, commands, web and connected tools that succeeded) as bars; a narrow panel shows fewer days. Settings → *Screen* switches it off.

## Mining animation

A small cat (or the mod's own orange crab) with a lamp on its band stands at the foot of the side panel, above the usage bar, and works while Claude works. It is decoration: it does nothing to your session. The art is the mod's own.

```
 ▄ ▄▄ ▄   ▄▄
 ▀▀▀▀▀▀▄   ▀▀▄
 ████▀██▄  █ ▀█▄  ▄▄  ▄▄  ▄▄  ▄▄  ▄▄  ▄▄
▀▄█████▄▄▄▀  ▀▀▀█▀█▀██▀▀█▀▀▀█▀▀▀██▀██▀▀▀
▀▀▀▄▄▄▀▀▄▄▄▄▄▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀
▼ 12/40  ▲ 4/12  ✸ 3/9        chat/today
```

The picture above is one moment of the pick swinging, as plain text; on screen it is drawn in colour and moves.

| What Claude is doing | What you see |
|---|---|
| thinking | it sits, thought bubbles rise, a spark of an idea |
| writing its answer | it chisels lines into a stone tablet |
| preparing a tool's input (for example a file's content) | it unrolls a blueprint |
| Read, Grep, Glob | a magnifying glass over the block, then the block breaks (`▼`) |
| WebSearch, WebFetch, connected (MCP) tools | a drill into a blue crystal, then it breaks (`▼`) |
| Write, Edit, MultiEdit, NotebookEdit | a hammer sets a new block (`▲`) |
| Bash | it watches a burning fuse, then the blast (`✸`) |
| an agent (while it runs in front; a background one only for a moment) | a small second miner works beside it |
| waiting for the model | strikes with the pick |
| a turn of two minutes or more | now and then it sits down and wipes its brow |
| waiting for you | it stands still with a question mark |
| the turn ends | a short cheer, then it sleeps |
| a request failed and Claude Code is trying again | it waits under a signal fan whose arcs light up one by one, in amber |
| no internet connection | it pushes a plug into a dead socket, gets a spark, gives up and sits down; above it a grey signal fan with a red cross |

The block in front shows what is being worked on, by the file's name: code is gold ore, text a pale slab, settings files copper, web files rose crystal, data green crystal, web research a blue crystal, a command dark rock.

- The work is shown while the tool runs; the block breaks, is set or explodes when it has ended. A tool that takes less than a second is still shown for about one.
- Whether Claude is thinking or writing is told by the line that turns while it works; the mod does not look at the text.
- **Counter:** the row under the picture shows two numbers for each mark, this conversation and today, for example `12/40` for `▼`; the word at its right says which is which (`chat/today`). A conversation starts at zero again when you switch chats. Today's totals are kept in Claude Code's per-plugin store as `mine:<day>` (three numbers) and are removed after 14 days. A call that did not happen is not counted and plays nothing: one the folder restriction or you refused, and one that failed (for example a file that is not there). A command that ran and ended with an exit code other than 0 did run, so it explodes and is counted. Calls of subagents are counted.
- **Where:** only in the side panel beside the conversation, and only when it has at least 28 columns of room and 34 rows. Otherwise it is hidden. At the smallest height (34 rows) the scene and the usage bar take 10 rows together, so the chat list scrolls sooner.
- **Who mines:** Settings → *Screen* → *Animation*: the cat, an orange crab of the mod's own, or off. Off draws nothing; the calls are still counted for the week chart while that is on. `"animation": false` in `~/.claude/quickband.json` switches it off too, whatever the setting says; that file is read at the start of a turn and of a session, so a change counts from your next message on. Left out means on.
- **Motion:** three pictures a second while something moves; Settings → *Screen* → *Motion* → *smooth* makes it six, for about twice the work. No timer runs while nothing moves, and what moves while Claude rests stops a minute after your last key, click or answer. With your terminal's reduced-motion setting it is a still picture.
- **Mouse:** a click on the miner makes it hop, a click on the wall makes it dig once. Neither is counted. While a block is breaking or being set, during the cheer, during another click and while the connection is in trouble, a click does nothing. There is no keyboard control.
- **Connection trouble:** the miner, the mini miner beside the box and the live card at the top of the panel show it, the card in words. *No response, trying again* appears when Claude Code notes a retry; at that moment a lost network cannot be told from a busy or rate-limited server, so there is no red cross. *No internet connection* appears when a turn is given up with `ENOTFOUND`, `ECONNREFUSED`, `ETIMEDOUT`, `ENETUNREACH` or `EAI_AGAIN`, or when `scutil --nwi` says the Mac has no network (also while idle). It goes away with the first piece of an answer, your next message, or the network coming back. The mod sends nothing to find this out.

## Known limits

- **Clicking a button can copy its text to the clipboard** in the fullscreen layout. Claude Code has a setting called **Copy on select** (`copyOnSelect` in the global config, `~/.claude.json`; toggle it in `/config`): with it on, text you select with the mouse is copied when you release the button, and a click on one of the mod's buttons can count as a selection. quickband itself writes to the clipboard only when you press `copy` or `copy path` (a file's or the folder's path, a code block, the Mini Claude draft or one of its answers); the automatic copying on click is Claude Code's. Workaround: turn *Copy on select* off in `/config`. I could not confirm on every terminal that this setting is the cause; if turning it off does not stop the copying, please open an issue. Do not "fix" it with `CLAUDE_CODE_DISABLE_MOUSE` or `CLAUDE_CODE_DISABLE_MOUSE_CLICKS`: they also turn off clicks on quickband's buttons.
- **The line under the input box is redrawn by the mod.** While Claude Code has something of its own to say there (for example `paste again to expand`, for about eight seconds after a paste), the left half of the row makes way for it; the model, the effort and the mode stand in the right half and stay. What other mods draw at those two places is hidden, and pills in Claude Code's own hint line may show as plain text.
- **The effort shown** follows `/effort`, `/model` and the menus at once. For a model that has no saved effort and has not answered yet it only says `Effort`, as Claude Code tells a mod no more; the next request fills it in.
- **Clicks only reach the mod in Claude Code's fullscreen layout.** In the classic layout the panel says so; `/tui fullscreen` switches. Without a mouse, `ctrl+x` then `tab` gives the panel the keyboard.
- **Most terminals do not say whether their background is light.** Then pick `Paper` yourself; the others are made for dark ones. Plain words outside the panel keep the terminal's own colour.
- **Picking a palette does not change Claude Code's theme**: that takes one more step, in `/theme`. File names in code style and the colours inside code blocks are Claude Code's own and follow its light or dark theme.
- **The panel's title row and last row** belong to Claude Code. They have the palette's colour only while the matching theme is picked; otherwise they show the terminal's background.
- **Hover highlight** depends on your terminal reporting mouse movement; some terminals report only clicks.
- The outputs list starts recording when the mod is installed; earlier days are empty until then. "Today" also keeps the files of conversations you switched away from or cleared.
- **`preview` picks the app by file type**, so a file type that is not in its list (or an extension-less file that `file` cannot classify) is only shown in Finder. If you want a type added, open an issue.
- **Usage numbers are what Claude Code reports.** The limit percentages appear only when the last reply carried them; the cost is Claude Code's own client-side estimate and can be wrong. Do not use it for billing.
- **The prompts tab never sends anything** and cannot while a dialog is open (it then says it could not add the prompt).
- **Going to a chat of another folder** leaves a small session file without messages in that folder (the empty conversation the `/cd` took along). The list does not show it.
- **Mini Claude** shows an answer when it is whole, not word by word. It takes the keyboard when you open it with an empty input box; with a draft in the box, click its field.
- **You cannot select text in the Mini Claude field and delete or replace it.** Claude Code's text field has no selection of its own. Dragging the mouse over the text copies it (Claude Code's *Copy on select*), `copy` copies the whole draft and `delete` deletes it; to change a part, move there with the arrow keys and type or delete.
- **The "rows above" count assumes the cursor is at the end.** Claude Code does not tell a mod where the cursor is, or how it wrapped the text, so the mod counts the rows itself; when you walk up with the arrow keys, the count does not follow. There is no count of the rows below.
- **In the Mini Claude column the arrow and Tab order is not the screen order.** From the field, Down goes to the buttons under it and then to the answers' buttons, newest first. A button placed before the field would take the keyboard away from it as it appears, so they all come after it.
- Only English and Turkish are included. `hooks/i18n.ts` says at its top what a new language needs.
- The keyboard shortcuts (the `ui.key` hook) are covered by the code but not by automated tests, because the test kit cannot press keys in the panel.

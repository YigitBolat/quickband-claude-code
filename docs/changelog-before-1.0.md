# Before 1.0: the development versions

Built and tried within a few days; names in older entries may have changed since. The versions people should use start in the [changelog](../CHANGELOG.md).

## 0.25.0-rc.1 — 2026-12-14

- The mod works much less. The side panel is no longer drawn for every tool call, every state change and every half minute, only when something in it reads differently.
- The miner and the live card are drawn three times a second, with pictures chosen for that pace. New setting *Motion* (Settings, Screen page): `calm`, the default, or `smooth` for six pictures a second as before.
- The backdrop and the resting miner stand still from a minute after your last key, click or answer, and go on with the next one.
- Pressing a tab draws the panel once and starts no process.
- The network is looked at every 30 seconds instead of every 10, at once when a turn starts or a request fails, and every 10 seconds only while something is wrong. Remote Control is read when something may have changed it, and otherwise once a minute instead of every 5 seconds.
- The week's chart counts the first tool call at once and is then drawn again at most every three seconds while call follows call.

## 0.24.0-rc.3 — 2026-12-14

- A chat of a folder where quickband would not run (installed for one project only, switched off there, or `disableAllHooks`) is no longer opened from here, which left an empty screen without the panel. The panel says why and offers a new window.
- Two windows can no longer open the same chat: who has it is looked up again right before it is loaded, also after the question whether a folder is trusted. The one that comes second stays where it was, with the reason.
- `open in new window` pressed in two windows for the same chat opens one window, not two.

## 0.24.0-rc.2 — 2026-12-14

- Folder restriction: a link that leads out is found however its name is written: in quotes, with blanks, commas or `=` in it, glued to an option, inside `bash -c`, and after every way to redirect, zsh's `>!` and `&>` among them. The limit of 60 words is gone.
- Folder restriction: a command that is only known when it runs (`[c]d`, `{"cd",}`) and patterns that find `..` (`.[!a]`) are refused.
- Folder restriction: the way Claude writes its commits (`git commit -m "$(cat <<'EOF' … EOF)"`) passes, and so do `rg` searches with a slash in them, `awk '{print $1}'`, `npm test && git commit -m "a / b"` and many `(cd package && …)` in one command.
- Changes of `quickband.json` made at the same moment, in one session or in two, are all kept.
- The plugin has an icon: the mod's cat beside its panel.

## 0.24.0-rc.1 — 2026-12-14

- Opening a chat of another folder no longer leaves you in an empty conversation now and then (most often with `open here when the answer is done`). If the folder cannot be opened, you are back in your chat and the panel says why.
- One odd character in a chat's title can no longer take the whole panel down.
- Deleting or renaming the chat of a background job you are in no longer touches the job or the chat on screen. A chat whose job runs another chat by now is left alone, and the panel says so.
- A chat of yours stays in the list after `claude -p` was run on it.
- A name given before the first message (`claude -n`, an early `/rename`) is shown.
- Search: words with accents and words in Korean, Japanese, Hindi, Russian and other scripts are found as typed; CLAUDE.md and other text nobody said no longer counts, while what you typed as Claude worked does. Enter passes over the chat you are in.
- Chinese, Japanese and Korean titles keep their row in line; an emoji is never cut in half.
- A chat that starts with a piece of HTML or a paste has its title, and can be found.
- Names may have up to 200 characters (it was 60); a longer one is cut with a word about it. Emptying the name of the chat on screen always brings the automatic name back.
- `close there, open here` says first that text typed there but not sent is lost. Esc calls off a chat that was waiting for the answer.
- Searching what was said is many times quicker (500 chats, 200 MB: 12 s before, under a second now), and each new letter ends the search before it.
- After the search is closed, Enter no longer presses a star in the list, and Claude Code's own questions get the keys again.

## 0.23.0-rc.1 — 2026-12-14

- Folder restriction: a `cd` without a folder is refused however it is written (`"cd"`, `X=1 cd`, `if cd`, `bash -c 'cd'`, `chdir`, a lone `pushd` or `popd`), and so are paths after `@` (`curl -d @/etc/hosts`), `..` behind an option (`tar -C..`), wildcards that match `..` (`.?/`, `.*`), links reached after `cd sub`, and outside paths inside `{…}` in Glob.
- Folder restriction: lifting it leaves the session in the folder it was in before.
- Folder restriction: plain text with a slash in it is no longer refused (`sed -n '/x/p'`, `expr 6 / 2`, `git commit -m "a / b"`, writing a file with `cat > file <<'EOF'`), and every refusal says what to do instead.
- A folder with accented letters and a blank in its name works in both ways macOS writes such letters.
- Notifications now also appear in macOS's Terminal; if one cannot be shown, the Notifications page says why. One notification for each question, none for a page you opened yourself.
- `ctrl+x` `tab` reaches the panel also while the prompt buttons are shown.
- The settings file: one clear sentence for each thing that can be wrong with it, with a button to open it; a list of the wrong type is said so and never written over. A control character in it no longer takes the panel away.
- Git is asked without taking a lock, so it no longer gets in the way of another git command.
- Sites: `http://intranet/…` is accepted, and `localhost:3000` is saved with `http://`.
- Long folder paths, file names in wide letters and prompt rows keep their line. Two prompts in a row no longer run together. The fixed accent colours can be read on every palette. A share and its colour always match.

## 0.22.0-rc.1 — 2026-12-14

- Language: new choice `automatic`, and it is the default. It follows the language you set in Claude Code, else the first language of your Mac: Turkish there gives Turkish, anything else English. A language you chose stays.
- The sample prompts follow the language as long as you have not changed them.
- First start: one friendly note says what the panel is and how to open it. It goes away with the first thing you do. The panel's button now has its word: `◫ Panel`.
- Messages of the mod stand at the foot of the panel (or above the input box while the panel is closed or small). Before, they could be hidden under the miner, the answer of the mouse test among them.
- Terminals with 256 colours (older Terminal.app, tmux): the panel is dark again instead of grey, teal or purple, and every word can be read.
- A terminal that says its background is light gets the `Paper` palette by itself. The model name, `+` and the working line keep the terminal's own colour, so they can be read on any background.
- With `NO_COLOR` the open tab and the chosen values stand in brackets.
- Names are English now: the palettes in `/config` (`night`, `forest`, …), the themes in `/theme` (`quickband Night`, …) and the fields of `~/.claude/quickband.json` (`sites`, `folders`, `prompts`, …). Files with the former Turkish names keep working and keep their names; a palette you had picked is carried over.
- New default sites: GitHub, Claude and Claude Docs. Your own file is not changed.
- Deleting a chat also works on a Mac without `/usr/bin/trash`: Finder moves it to the Trash. If neither can, the mod says so before it stops anything.
- On systems other than macOS, what needs macOS says so in words. Where git is missing, that is said in words too.
- Fixed: "Context" was cut to "Conte…" at the foot of the panel; "1 files"; the hint about mouse clicks now names `/tui fullscreen`; a chat that began with a pasted text was listed as `<pasted_content …>`.
- New README in English and Turkish with current pictures; the details moved to `docs/`.

## 0.21.0-rc.1 — 2026-12-14

- The time beside "took 3s" stands only on the turn that has just ended. After a resume, old turns no longer get the time of now.
- A turn you stop with `■` leaves the line `Interrupted · What should Claude do instead?`, also after a resume. Only you see it; Claude does not.
- A call you refused says `⊘ you refused it, not run`, in grey, with your own words behind it. It no longer looks like a command that ran and failed.
- A run of commands keeps its look while Claude writes the next one or a connected service is at work. Before, it changed to Claude Code's rows and back with every command.
- While a command waits for your permission, the run names that command and not another one.
- A run says everything that happened in it: errors, what was stopped and what you refused. A failed command gives its exit code instead of the first line it printed.
- Folded changes mark the lines they leave out with `…`, and the count beside `⌄` is what a click shows.
- Characters that turn the direction of text are shown as `⟨202E⟩` in commands and changed files.
- Emoji such as ✅ take their two columns, so the end of a long command is not lost.
- An empty new file says `empty` instead of `+1`. In the one-line look a rewritten file shows what it lost too (`+1 −40`), and a long error stays on its row.
- Durations are rounded the same way everywhere.
- A background command that still runs (`1 shell`) stays in the row under the box when space is short; the advice behind it goes first.
- A message above the box goes away after 20 seconds, or at once with its `✕`, and makes room for your saved prompts.
- The small cat, the crab and the microphone stand beside the box also when there is a status line.
- A question may have 20,000 characters (before, everything after 4,000 was left out without a word). A longer one is not sent, and the field says so while you type.
- Answers are kept whole. One that runs into the model's limit says that its end may be missing.
- The number of rows above the field is right, and the field grows in time.
- As many questions and answers stay in view as the panel has rows for; `↑ 4 earlier` shows the rest.
- A question that failed can be asked again with one click, says why in words, and no longer makes the next ones fail.
- Tabs in code survive.

## 0.20.0-rc.1 — 2026-12-14

- The conversation looks like the Claude desktop app. Your message lies on a plate with rounded corners; more than four rows of it are folded to three, and a click opens them. Claude's replies and tool calls are steps on a thin line, each with a dot of its state.
- Tool calls are cards: a command with the first three and last five lines of its output, an edit with its changed lines; `206 more lines ⌄` opens it, `copy` copies the output, a file's name opens the file. Several calls in a row stay one line that opens into their cards. Settings → *Screen* → *Tools* chooses `card`, `one line` (as before) or `Claude Code`. Who had switched `toolLines` off keeps Claude Code's rows.
- While Claude works: three running dots, what it is doing, and how long the turn has lasted.
- The row under the input box: `+`, the panel, running agents and the attached files at the left; model, effort, Remote, the mode and a stop button at the right, where they stay also while Claude Code writes a hint of its own into the row (after a paste). It is fitted to the window and stays one line.
- The live strip above the box no longer repeats the working line; beside it, it shows only the task list, a connection problem or that Claude waits for you.
- Project tab: in a low panel the list of changed files gets shorter (`5 more files` opens it) and then the week chart makes way, so that the chat list stays in view.
- Fixed: in a narrow window the first press on the `Panel` button did not open the panel. The row was too wide and took two lines; Claude Code drops its own hint at the first move of the mouse, everything moved up a line, and the press missed.
- Fixed: under `ctrl+o` replies could stay in the mod's look.
- Fixed: in the one-line look a call that waited for your permission already had the mark of a finished one.
- A file is opened by a click only when its kind is known to be harmless (text, documents, pictures, sound, film), also in the outputs tab; scripts, programs and files without an ending are shown in Finder. Before, only seven endings were held back.
- An output that Claude Code cut says so, with its full size and the way to the saved file.
- The marks of the backdrop keep clear of an input box that has grown.
- Changing a setting or `/reload-plugins` while Claude works keeps the stop button and the time.
- Cleaner output: links, titles, rewritten lines and marks that turn the direction of text are taken out of what a program printed.

## 0.19.0-rc.1 — 2026-12-14

- Palettes: everything the mod draws takes its colours from one of seven palettes, picked with a click on the new Settings → *Theme* page (and as rows in `/config`): `Masaüstü` (quiet grey and coral; the new default), `Gece`, `Orman`, `Mağara`, `Gün batımı`, `Kâğıt` for terminals with a light background, and `Claude Code`, the look the mod had so far. Words keep a contrast of at least 4.5:1, so the greys can be read on a dark terminal also when Claude Code has its light theme.
- Every tab has a mark and a colour of its own; the open one is filled with it. Headings are coloured, and changed files are green, amber, red or blue by what happened to them.
- Context, 5 hours and week have a colour each, in the usage tab and at the foot of the panel. A bar turns amber from 70 % and red from 90 %; usage that runs ahead of the clock now colours the line under the bar, not the bar.
- The panel has a background in the palette's colour (*Panel ground* → `clear` takes it away).
- Backdrop: sparse, faint stars, fireflies, snow, crystals or dots behind the conversation, never over words, around the input box or in the panel. One picture every two seconds, none while the window is in the background; it can be switched off, stands still with `"animasyon": false`, and is not drawn while Claude Code reduces motion.
- The palettes also come as Claude Code themes (`quickband Gece` and the others in `/theme`). The *Theme* page opens that list, says which row to pick, and shows when it is in use.
- The accent colour has a new default, the palette's own. One you had chosen stays.

## 0.18.0-rc.2 — 2026-12-14

- The five hour usage is always shown beside the weekly one, in the usage tab and at the foot of the panel. Claude Code leaves it out of its figures between two windows; the row now stays, at zero, until the next reply opens a new one.
- The model, effort and mode menus open in the row under the input box. They opened above it, where a long text in the box leaves no line free, so they could not be seen.

## 0.18.0-rc.1 — 2026-12-14

- Project tab: a list of the changed files (new, edited, deleted, moved, conflict) you can click to preview, one plain sentence about what is committed and pushed with the last commit, and `open in Finder` / `copy path`. The `status` and `diff` buttons are gone.
- Outputs tab: `this chat`, `this folder` or `all`; files that are gone are marked; 15 rows and then `more`; every kind of file can be picked. Records now keep the folder too.
- Sites tab: add and remove sites in the panel, `open file`, a note for an empty list, a count of skipped entries, and `enter your Drive address` for a value you have not filled in.
- Folders tab: `+ add this folder`; every tab says when Claude is limited to a folder, with a button that lifts it.
- What was silently left out is now counted: agents over three, limits over two, folders over three, prompts over twelve and entries that are no site, folder or prompt.
- A connection problem has an animation of its own, for the cat and the crab, in the panel and beside the input box: amber signal arcs while a request is being tried again, and a plug that finds no socket under a crossed-out signal when there is no internet. The live card says which. Nothing is sent to find out; `scutil --nwi` is read every 10 seconds while one of them is shown.
- The chat list covers every folder, with the folder's name on each row and the agent view's job names; a conversation that moved to the background is one row, program runs are left out, and `more` reaches all of them (no limit of 30). A page is as long as the panel is high.
- A click opens a chat of another folder (`/cd` there first), joins a background job, and offers `close there, open here` for an idle chat in another terminal. A session that only went to the agent view is no longer taken for "open in another window".
- While Claude is working, a picked chat (or `+ new`) offers two buttons: open in a new Terminal window now, or here when the answer is done.
- Renaming is real: it is written as `/rename` writes it. Saving without a change writes nothing.
- Deleting moves every part of the chat to the Trash (all files of a chain, its job, file history, task list) and stops its background job first.
- Search covers every chat and Claude's answers too, words in any order; it says while it is searching, and Enter never opens a result of an earlier query.
- Dictation: while the microphone is open, Enter does not send. The first Enter finishes like `✓ done`, the next one sends. A prompt submitted past the key hook is refused and stays in the box.
- Dictation in hold mode now stops when another window of the same terminal comes to the front, not only another app. Tabs and panes drawn inside one window, and anything inside one VS Code window, cannot be told apart.
- The band says this while recording and offers `switch to tap mode`, which runs `/voice tap` on your click. While Claude is working the switch waits for the turn to end and can be cancelled.
- `/clear`, `/resume`, picking a chat and `+ new` end a recording.
- Claude Code itself closes dictation after 1 minute without new speech and after 10 minutes; a mod cannot extend that.
- Mini Claude: the field grows as you type, to a limit that follows the panel height, and says how many rows are above. The draft has `copy` and `delete`, every answer has `copy`, and a long answer is folded with the number of rows left.
- Mini Claude: keys typed quickly are no longer lost when the panel redraws.
- Chat search: letters typed quickly are no longer lost. Opened again after another button was pressed, the field takes the keyboard (what you typed went to the input box), and it starts empty.
- Folder restriction: `\//etc` and `\/./etc` in quotes no longer pass, and neither does a command that reads a file back with `.` or `source`. In a folder whose name has a blank, a wildcard or brace after it (`*.md`, `{a,b}`) is still refused: it could be matched by a link that leads out.

## 0.17.0-rc.3 — 2026-12-13

- A chat (or `+ new`) picked while Claude is working is no longer refused: the pick is kept and followed as soon as the answer is done. A second click on it cancels.

## 0.17.0-rc.2 — 2026-12-13

- A folded row of one kind (a single command, a run of reads) shows that kind's mark too; a mixed one shows none.

## 0.17.0-rc.1 — 2026-12-13

- A chat that is running in the background now opens from the list: the mod joins it live with `/resume`, and what was on screen goes on in the background. While Claude is answering, it opens as soon as the answer is done. Chats open in another window stay blocked.
- The conversation: your messages carry a coloured bar, each reply opens with ✦, code blocks are framed with the language, the line count and a copy button (long ones fold), and short tool rows show a mark for their kind with added and removed lines in colour. A blank line separates what was said from the tool rows under it; `ctrl+o` shows the conversation as Claude Code draws it. The bar, the mark and the frames each have a switch under Settings → Screen.

## 0.16.0-rc.4 — 2026-12-13

- Mini Claude: the field is three lines tall, so a long question or a pasted path wraps and stays in view instead of being cut off.

## 0.16.0-rc.3 — 2026-12-13

- The line that turns while Claude works now says what is being done and to what (reading, searching, writing, editing, tests, git, installing, another command, the web, an agent, a connector), in a light phrase that changes every 8 seconds.
- Your own `calismaYazilari` lines are used while nothing exact can be said.

## 0.16.0-rc.2 — 2026-12-13

- Mini Claude: the tab you were on no longer stays marked while the chat is open, and typing goes to the chat's field without a click (when the input box is empty).

## 0.16.0-rc.1 — 2026-12-13

- Saved prompts as buttons above an empty input box, and as suggestions when you type `;`.
- An example line of the mod's own in a new conversation's empty box.
- While the panel is closed: what Claude is doing in one line, a tiny cat or crab beside the box, and a status line with branch, changed files, context, 5-hour limit and the last turn's time.
- Mini Claude: `✦ Claude` in the panel opens a small side chat that does not see the conversation. Each question uses quota.
- A new Settings page, *Box*, switches each of these.

## 0.15.0-rc.1 — 2026-12-13

- A card at the top of the side panel: what Claude is doing, on what, and for how long; the progress of its task list.
- A chart of the last seven days of tool calls on the project tab. The calls are counted for it also when the miner is off.
- Both have a switch on Settings → *Screen*. No timer runs while nothing moves.

## 0.14.0-rc.5 — 2026-12-13

- The crab is orange, with a teal band so that the band still shows.

## 0.14.0-rc.4 — 2026-12-13

- The miner follows what Claude is doing at that moment: it sits and thinks, chisels a tablet while the answer is written, unrolls a blueprint, holds a magnifier, drills, hammers, watches a fuse, gets a helper for an agent, gets tired in a long turn and asks when it waits for you.
- The block in front shows the kind of thing being worked on (code, text, settings, web, data, research, command).
- Both miners have depth: a lit side, a shaded side and a shadow.
- A quick tool's work stays on screen for about a second before its block breaks.

## 0.14.0-rc.3 — 2026-12-13

- The miner keeps striking the front block the whole time Claude works, not only when a tool finishes. It stood almost still during long answers and web research.
- WebSearch, WebFetch and connected (MCP) tools count as digging.

## 0.14.0-rc.2 — 2026-12-13

- Settings → *Screen* → *Animation*: who mines, the cat or a teal crab of the mod's own, or nobody.
- Far fewer thin stripes in the pixel pictures (cat, header, blocks) in terminals that draw block characters a little low in their cell (Terminal.app with line spacing). A hairline can remain above a pixel with nothing under it.

## 0.14.0-rc.1 — 2026-12-12

Release candidate.

- A small mining animation at the foot of the side panel: a cat with a lamp digs while Claude reads, sets blocks while it writes, and blows up a block when a command ends. A counter under it shows two numbers for each mark, this conversation and today (`chat/today` or `oturum/bugün`).
- Only beside the conversation, with at least 28 columns and 34 rows. `"animasyon": false` in `~/.claude/quickband.json` switches it off.
- No timer runs while nothing moves; with reduced motion it is a still picture. A click on the cat makes it hop, on the wall it digs once (not counted); a click while something plays does nothing.
- Today's totals are kept in Claude Code's per-plugin store (`mine:<day>`) for 14 days. A call that did not happen (refused by the folder restriction or by you, or failed) is not counted and plays nothing; a command that ran and ended with an exit code other than 0 is counted.
- Tried in a real Claude Code in a hidden test terminal (reading, writing, a command, idle, the mouse, low and narrow windows). Not yet tried on a person's own screen.

## 0.13.1 — 2026-12-12

- Switching chats (from the list, `+ yeni` / `+ new`, `/clear` or `/resume`) keeps the open tab, the settings page and the expanded list. It went back to the project tab, because Claude Code starts a mod's state over with the conversation.
- The `Remote` chip is read again after a switch.

## 0.13.0 — 2026-12-12

- Chats: `⌕ ara` / `⌕ find` filters by name and by what you wrote; `☆` pins a chat to the top.
- A bar with context and limits at the foot of the panel, always in view.
- The header shows the mod's cat, your own logo (`logo` in `~/.claude/quickband.json`) or Claude Code's.
- Finished tool calls are one line each; a click unfolds them. Errors stay visible on the line.
- Your own words on the line that turns while Claude works (`calismaYazilari`), and its closing line in the same language.
- Settings has a new page, *Ekran* / *Screen*, that switches each of these.

## 0.12.0 — 2026-12-12

- Name a chat yourself (`✎`) and delete one (`✕`, asks first, moves it to the Trash).
- A chat started with `+ yeni` in a named background session no longer takes the old session's name: a small model (`haiku`) names it from what you typed.
- The time beside a chat is that of its last message; opening it no longer makes it "now". What you send shows at once.
- The last message is found in large conversations where a long record stands after it.

## 0.11.0 — 2026-12-12

- Under the side panel: the saved conversations of this folder. A click switches to one, `+ yeni` / `+ new` starts an empty one.
- No switching while Claude is working; a conversation open in another window or in the background is marked and left alone.
- To list them the mod reads the first and last part of those conversation files and Claude Code's list of running sessions. Nothing is changed, deleted or sent.

## 0.10.3 — 2026-12-12

- The button at the bottom right is now `◨ Panel`, the size of the words beside it and easier to click.
- The icon at the top of the panel is gone: Claude Code's own `✕` closes it.

## 0.10.2 — 2026-12-12

- The panel button moved to the bottom right, after the mode. In the panel it sits at the top right, just under Claude Code's `✕` (a mod cannot draw on that row). It shows `◨` while the panel is open and `◫` while it is closed.

## 0.10.1 — 2026-12-12

- The panel is opened and closed with a sidebar icon (`◫`): at the top left of the panel and next to `+ file`. Claude Code's own `✕` stays, and the panel stays on the right: a mod can change neither.

## 0.10.0 — 2026-12-12

- The tabs moved into a side panel beside the conversation, so they no longer run into its text and code. A `◧ Panel` button (bottom left) or the panel's `✕` closes and opens it; closed, it stays closed in later sessions.
- In the panel, long rows (outputs, folders, usage bars, prompts) are drawn on two lines.
- The model, effort and mode menus, attached files, the microphone and `Remote` stay by the input box.

## 0.9.1 — 2026-12-12

- Fixed: a second press on `Remote` did not disconnect. It only opened Claude Code's panel, which replaces the prompt box until `Esc`. The press now picks *Disconnect this session* in that panel for you (keys ↑ ↑ Enter, only while Claude is idle and nothing else is open).

## 0.9.0 — 2026-12-12

- A `Remote` button left of the model: a click runs Claude Code's `/remote-control`, and it is filled purple while Remote Control is connected. Pressed while on, it opens Claude Code's own panel (disconnect, QR code).

## 0.8.1 — 2026-12-12

- The mode selector at the right shows the mode's name again (`Auto ▾`, `Plan ▾`, `Manual ▾`) instead of `Mode ▾`.

## 0.8.0 — 2026-12-12

- Usage tab redrawn: a bar per limit window (current session, this week) with an upright mark for how far into the window you are, the reset time, the time passed and left. The bar turns yellow when usage runs ahead of the clock. Before the first reply of a session the last known limits are shown, labelled.
- Recording control: a timer and a moving wave above two labelled buttons, `✕ cancel` and `✓ done`.
- A simpler, calmer look: capitalised tabs without separators, links and actions without background blocks (they looked white with a light theme on a dark terminal), sites in an aligned grid, a shorter project tab, more room around rows.
- The mode name is no longer written twice: Claude Code shows it at the left, the selector at the right is just `Mode ▾` (in manual mode `Mode: Manual ▾`).

## 0.7.0 — 2026-12-12

- The band starts closed: only the tab names. A tab opens it, the same tab closes it.
- Hold dictation (`/voice hold`): your text and pasted images stay in the box and the words go in at the cursor. The microphone button holds the key for you; keeping the typed shortcut down works too.
- A new microphone icon, and large red `✕` / green `✓` buttons while recording.
- The model menu offers Sonnet, Opus, Haiku and Fable.

## 0.6.0 — 2026-12-12

- Attached files: `+` under the input box adds up to 10 files with the macOS picker; Claude is told to work inside them, and with "only these files" (on by default) Edit/Write/NotebookEdit outside them are denied. Bash is not checked.
- Model, effort and permission mode under the input box, each with a menu in the band. The mode is switched by pressing `shift+tab`.
- A clearer look: filled chips for the open tab and chosen values, separators between tabs, soft backgrounds for actions, a frame around the tab's content.
- The microphone beside the input box sits one row higher.

## 0.5.0 — 2026-12-12

- A simpler look: no brackets or circles. The chosen tab or value is underlined in the accent colour, the others are dim; section titles gave way to one thin line.
- The microphone moved to the right of the input box and is drawn with thin lines (`hooks/mic.tsx`).
- The usage tab has a compact button (the same as `/compact`).

## 0.4.5 — 2026-12-12

- Dictation now starts when the box already has text or a pasted image: the draft is stashed with `Ctrl+S` and comes back in front of your words.
- Dictation now works while Claude is working.
- `[ ✕ ]` presses no key any more (an `Esc` could interrupt Claude).

## 0.4.4 — 2026-12-12

- `[ ✓ ]` now only finishes the dictation: your words stay in the input box and you send them with Enter. It no longer presses the dictation key a second time (which sends in tap mode). The typed shortcut behaves as before.

## 0.4.3 — 2026-12-12

- Found by testing it live: `[ ✓ ]` threw the dictated text away and started a new recording (the `Esc` sent before the key cancelled it). Now start and send press only the voice key.
- With a working folder active, the change into it now covers the whole command (`true & cat x` ran `cat x` in the old folder).
- The `[ 🎤 ]` button is redrawn after a settings change instead of staying hidden until the next click.
- **Fix: ways around the working-folder guard in Bash.** Now blocked: `//path` (only real URLs are skipped), a bare `cd` and `cd -`, paths attached to options (`-o/path`, `--out=/path`) and brace forms such as `cat {/etc/passwd,}`. A closing tag in quotes (`'</div>'`) is no longer mistaken for a path.
- **Fix:** the `command` of the `Monitor` tool is now checked and run like Bash.
- **Fix:** a relative path given to a file tool was checked against the active folder but ran from the session's folder. The checked absolute path is now passed on.
- **Fix:** the active folder was lost on resume or restart while the conversation still said Claude was restricted. It is now kept with the transcript.
- **Fix:** adding or removing a folder rewrote `~/.claude/quickband.json` and lost unknown keys, placeholders and extra prompts. Only `klasorler` changes now.
- **Fix:** with a folder active, Claude could not read its own memory, saved tool results or scratchpad. Read, Glob and Grep may now read `~/.claude/projects/` and `/tmp/claude-*/` (no writing).
- **Fix:** a subagent's turn reset the dictation button's state.
- README and docs corrected to match the code.
- 75 tests. The band, the dictation button (record, send, cancel), the tabs, preview, Finder, copy, settings and links were also checked live in Terminal.app.

## 0.4.2 — 2026-12-12

- **Fix: clicking `[ 🎤 ]` did nothing in a session run in the background.** Such a session has no `TERM_PROGRAM`, so the band could not tell the terminal app and gave up without recording. Now any known terminal being the front app is accepted (`TERM_PROGRAM` still narrows it to one when set). The front-app check itself was run for real; the key presses and the recording were not.

## 0.4.1 — 2026-12-12

- The `[ 🎤 ]` button now stays when the dictation shortcut is `off`; `off` only stops the typed key. The button appears whenever a key it can send is bound to `voice:pushToTalk` in `~/.claude/keybindings.json` (which the band now reads, for that one action), and never without such a binding.
- **Not tried live:** that the typed shortcut is really ignored when `off`.

## 0.4.0 — 2026-12-12

- **Dictation button** (experimental, **off by default**; setting `voiceKey`): `[ 🎤 ]` at the right end of the band starts Claude Code's own dictation by pressing the key you bound to `voice:pushToTalk` (through System Events: Accessibility permission needed, the terminal must be the front app). While recording: a moving wave, `[ ✕ ]` (cancel) and `[ ✓ ]` (finish and send). Setup and limits: README, *Dictation button*.
- The band cannot read the recording state, so it resets its own guess on `✕`/`✓`, Esc or the dictation key typed by hand, a submitted prompt, a new turn, a new session and after 10 minutes.
- Refuses to start while Claude is working or when the input box is not empty (tap dictation starts only in an empty box). Turkish messages for a missing Accessibility permission, a terminal that is not in front and an unknown terminal.
- 65 tests. **Not tried live yet:** the real keys reaching Claude Code, the recording itself, the Accessibility prompt, and Esc / the dictation key typed by hand (the test kit cannot press keys at the input box). Run the checklist in the README before relying on it.

## 0.3.3 — 2026-12-12

- **Fix: digits typed into the input box switched tabs.** Claude Code gives a bare digit typed into an empty input box to a band button whose `hotkey` is that digit, so typing `1`, `2`, `3`... changed the tab and the digit never reached the box (you could not type a numbered list). The number-key shortcut for tabs is removed completely, together with its `numberHotkeys` setting; no button has a `hotkey` any more. Tabs are changed with the mouse (or ←/→, h/l while the band has focus).
- A test now fails if any band button gets a `hotkey` again.

## 0.3.2 — 2026-12-12

- `[ önizle ]` now opens the file in the Apple app that suits it, the way macOS does: text and code in TextEdit, images and PDF in Preview, audio and video in QuickTime Player, web pages and SVG in your default browser. Apps, installers and disk images (`.app .pkg .dmg .workflow .terminal`) are only shown in Finder.
- Removed the Finder-plus-Space approach of 0.3.1 (and the earlier `qlmanage` window): no key presses, no Accessibility permission.
- 49 tests (one for each file type).

## 0.3.1 — 2026-12-12

- `[ önizle ]` now uses macOS's own Quick Look, the one Finder shows when you select a file and press Space: the file is selected in Finder and Space is pressed there (only while Finder is the front app). The separate `qlmanage` preview window, which appeared as its own app in the Dock, is gone.
- Without the Accessibility permission the file stays selected in Finder and the band says to press Space yourself.

## 0.3.0 — 2026-12-12

- **kullanım (usage) tab:** model, context fill, 5-hour and weekly limits, an estimated cost and the running agents, refreshed when Claude Code reports new numbers. Missing data is shown as missing, never guessed.
- **istemler (prompts) tab:** saved prompts from `~/.claude/quickband.json` (`istemler`); a click fills the input box, it never sends.
- **Project tab:** a git row (changed files, commits not pushed, commits behind) and read-only `[ durum ]` / `[ fark ]` / `[ yenile ]` buttons.
- **Outputs tab:** `[ Finder ]`, `[ önizle ]` (Quick Look preview) and `[ kopyala ]` (copy the path) on every row; filter chips by file extension.
- **Notifications** (off by default): macOS notification when a turn of 30 s or more ends, or also when Claude waits for you.
- **Settings:** three pages (look, shortcuts, notifications), an accent colour, and switches for the two new tabs. Number keys now cover up to 7 tabs.
- 33 tests.

## 0.2.5 — 2026-12-12

- The settings tab's look now applies to every tab: a titled section (`── Proje ───`), labelled rows in an aligned column, the chosen item bold and coloured with the others dim. Project shows Folder / Path / Git branch / Restriction rows; outputs lines up time, name and folder; folders pads the names and dims the folders that are not active; sites get a one-line hint.
- Fix: the white (inverse) mark that Claude Code puts on the keyboard-focused button stayed on the first tab after switching tabs with the keys. The mod now asks Claude Code to move that mark to the tab that is opened. This is best effort: if the call fails the tab still changes.

## 0.2.4 — 2026-12-12

- Settings tab redesigned to be easier to read: two titled sections (Look, Shortcuts), labels in an aligned column, the chosen value bold and coloured while the other choices are dim, and the three "show tab" rows merged into one row of ✓ / ✗ switches. The settings-file and mouse-test buttons share one line, with a one-line hint under them.

## 0.2.3 — 2026-12-12

- The band is now drawn in the **terminal only**. It no longer shows in the Claude Code extension for VS Code, the desktop app or the phone app (the same plugin is loaded there too, because they share one plugin list).

## 0.2.2 — 2026-12-12

- The `[ fare testi ]` (mouse test) button and the layout line moved from the project tab to the settings tab, so the project tab only shows the folder and branch.

## 0.2.1 — 2026-12-12

Security hardening of the working-folder guard (it is still a guard, not a sandbox).

- Bash: commands with `$`, `${`, `$(` or a backtick are refused while a folder is active; so is any `..` path part (also `./..`, `a/../b`) and the `~user`, `~+`, `~-` forms.
- Bash: paths right after `>`, `<`, `|`, `;`, `&`, `=`, `,` or `:` are now checked (`>/etc/x` used to slip through), and relative words that lead out of the folder through a symbolic link are refused.
- Symbolic links are resolved for the file tools and for Glob/Grep; a link that leads nowhere is refused.
- Glob/Grep: `pattern` and `glob` are checked as well as `path`; a relative `path` that is a link leading out is refused.
- Outputs list: `.command .app .terminal .sh .pkg .dmg .workflow` files are only shown in Finder (`open -R`) when clicked, never opened; they are marked with ⚠.
- Tests: every bypass above has a test (18 tests in all).
- README: the restriction is described as "not a sandbox", the clipboard note names Claude Code's `copyOnSelect` setting, and the mouse-disabling environment variables are warned about. Removed the `*-tani.json` line from `.gitignore`.

## 0.2.0 — 2026-12-12

- New **settings tab** (ayarlar / settings): language (Turkish or English), start tab, which tabs are shown, and keyboard shortcuts, all by mouse.
- The same settings are `userConfig` fields: asked on the install screen and listed in `/config`.
- Interface texts moved to `hooks/i18n.ts` (Turkish and English).
- Fixed: the number keys (1–5) promised in the README had no effect since 0.1.0 (the mouse update dropped them); they work again and can be switched off.
- Breaking: the band's remembered tab is reset once (its stored value changed shape).

## 0.1.0 — 2026-12-11

- First public release.
- Tabs: proje (project), çıktılar (outputs), siteler (sites), klasör (folders).
- Mouse-first `[ bracketed ]` buttons with hover highlight; keyboard shortcuts optional.
- Outputs list from Claude's Write/Edit/NotebookEdit calls, last 14 days.
- Up to 3 working folders with an optional restriction on Claude's file and shell tools.
- Settings in `~/.claude/quickband.json`, created on first run from `quickband.example.json`.

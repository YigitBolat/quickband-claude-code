<p align="center">
  <img src="assets/banner.svg" alt="quickband: a side panel for Claude Code" width="100%">
</p>

# quickband: a side panel for Claude Code

[![Release](https://img.shields.io/github/v/release/YigitBolat/quickband-claude-code)](https://github.com/YigitBolat/quickband-claude-code/releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) ![macOS](https://img.shields.io/badge/platform-macOS-lightgrey)

**A side panel for Claude Code in the terminal, on macOS.** Your project, the files Claude wrote, all your chats, your usage and your saved prompts stand beside the conversation, one click away. Messages and tool calls get a calmer look, like in the Claude desktop app.

**Why:** in the terminal, Claude Code keeps a lot out of sight. Which chat was that, in which folder? What did Claude change, how much of the week is left, which model is on? Finding out means typing commands and scrolling back. quickband puts the answers next to the conversation, where one click opens, finds or switches them, and leaves Claude Code itself as it is.

*[Türkçe](README.tr.md) · Unofficial: a community project, not made or supported by Anthropic.*

<p align="center">
  <img src="assets/demo.gif" alt="A short tour of quickband: the side panel, the chat list, usage limits, the project tab, folded output and palettes (example data)" width="100%">
</p>

## Install

To try this build from a ZIP, extract it, change into the plugin directory and run `claude --plugin-dir "$PWD"`. The GitHub instructions below install the version in the repository.

In Claude Code:

```
/plugin marketplace add YigitBolat/quickband-claude-code
/plugin install quickband@quickband
```

Press Enter at *Install for you*. The panel opens by itself.

From a shell it is `claude plugin marketplace add YigitBolat/quickband-claude-code`, then `claude plugin install quickband@quickband`.

**You need** macOS, a recent Claude Code (tested with 2.1.347 and 2.1.348), and a terminal with mouse support. Other systems are not supported: there the panel is drawn, but whatever needs macOS says so and does nothing. In the VS Code extension, the desktop app and the phone app the mod draws nothing.

> Mods run with your user's permissions and are not sandboxed. [docs/security.md](docs/security.md) lists everything this one reads, writes and runs.

## First steps

1. **Open and close the panel** with `◫ Panel` under the input box. In a window narrower than 144 columns it waits until you press it.
2. **Click around.** Everything is a word you can click. Nothing is sent to Claude by a click on a saved prompt: it only fills the input box.
3. **Pick your colours and language** in *Settings*. On a light background choose *Theme → Paper*.
4. **Make it yours:** add sites and folders in their tabs; `open settings file` in the Prompts tab is where your own prompts go.

## A short tour

In the order you meet it. All pictures show invented example data.

<p align="center">
  <img src="assets/preview.png" alt="Claude Code with quickband: the conversation at the left, the panel with project, chats and usage at the right" width="100%">
</p>

**In short, this Claude Code mod is** a chat and session browser for every folder, a usage and limits view (context, 5-hour, weekly), a project and git view, a prompt library and a set of themes, in one panel.

### The first start

The panel opens beside the conversation and says in one line what came and where it closes. The note goes with the first thing you do, or with its `✕`.

<p align="center"><img src="assets/first-run.png" alt="The panel at the first start, with a green note that says where the project, the chats and the settings are" width="420"></p>

### The conversation

Your message lies on a plate. Claude's steps stand on a thin line: a shell command is a card with the first and last lines of its output (`9 more lines ⌄` opens the rest), an edit shows its changed lines and `+2 −1`, and calls in a row fold into one line such as `2 files read ⌄`. `ctrl+o` shows Claude Code's own view.

<p align="center"><img src="assets/tool-run.png" alt="A reply with a folded line of two reads, an edit card with its diff and a shell card with 9 lines folded" width="680"></p>

### The row under the box

`+` attaches files, `◨ Panel` closes and opens the panel. At the right stand the model, the effort and the mode; a click opens the choices in the same row, so nothing has to be typed. While Claude works, `■` stops it.

<p align="center"><img src="assets/footer-menu.png" alt="The row under the input box with the model menu open: Sonnet, Opus, Haiku and Fable" width="100%"></p>

### Chats

Every saved conversation of every folder on your Mac, newest first. `⌕ find` searches names and what was said, `☆` pins a chat to the top, `✎` renames it and `✕` moves it to the Trash after asking. A click opens it, also when it belongs to another folder.

<p align="center"><img src="assets/chats.png" alt="The chat list with find open: the word recipe matches three chats, the first one pinned with a star" width="420"></p>

### Project

The folder you work in, its git branch, one plain sentence about what is not committed yet, and the changed files; a click previews one. Under it, the tool calls of the last seven days.

<p align="center"><img src="assets/project.png" alt="The Project tab: branch feels-like, three changed files and a week chart" width="420"></p>

### Usage

How full the context is, the 5-hour and weekly limits with a mark for how far into each window you are, when they reset, and an estimated cost. The three bars also stand at the foot of the panel, always in view.

<p align="center"><img src="assets/usage.png" alt="The Usage tab: 5-hour usage 31%, this week 46%, context 6%" width="420"></p>

### The folder guard

In *Folders* you can make one folder the active one. While it is active, Claude's file tools and commands that reach outside it are refused, and Claude is told why in a plain sentence. It is a guard against mistakes, **not a sandbox**.

<p align="center"><img src="assets/guard.png" alt="A cat command on a file in another project, refused: the command uses a path outside the active folder" width="680"></p>

### Mini Claude

`✦ Claude` in the tab row opens a small chat of its own for a quick side question. It does not see your conversation, and your conversation does not see it; `put the answer in the box` brings the answer over. Each question uses your quota.

<p align="center"><img src="assets/mini-claude.png" alt="Mini Claude answering when the sun rises tomorrow in Lisbon" width="420"></p>

### While Claude works

The top of the panel says what Claude is doing and for how long, and a small cat at the foot of the panel works along: it digs for reads, sets blocks for edits and lights a fuse for commands. It is decoration, and it can be switched off.

<p align="center"><img src="assets/working.png" alt="The panel while a command runs: the live line at the top and the cat with its pickaxe at the foot" width="420"></p>

### Your colours

*Settings → Theme* has seven palettes, a quiet backdrop (stars, fireflies, snow, crystals or dots), the panel's background and the accent colour. *Paper* is for a light terminal, *Claude Code* follows your own theme.

<p align="center"><img src="assets/theme.png" alt="The Theme page with the seven palettes and the backdrop choices" width="420"></p>

<p align="center"><img src="assets/palettes.png" alt="Three palettes side by side: Night with stars, Forest with fireflies, Cave with crystals" width="100%"></p>

### A narrow window

Below 110 columns the panel sits above the input box instead of beside it. In a window narrower than 144 columns it waits until you press `◫ Panel`.

<p align="center"><img src="assets/narrow.png" alt="A 100-column window with the panel above the input box" width="680"></p>

**Also in the panel:** *Outputs* lists the files Claude wrote, day by day, to open or show in Finder; *Sites* keeps your bookmarks; *Prompts* puts your saved prompts in the box with one click, without sending them.

Every part in detail: [docs/features.md](docs/features.md). The microphone button is experimental: [docs/dictation.md](docs/dictation.md).

## Settings

Click them in the *Settings* tab, or find the same rows in `/config`.

| Page | What you choose there |
|---|---|
| Theme | palette, backdrop, the panel's background, accent colour |
| Look | language (automatic, English, Türkçe), start tab, which tabs are shown |
| Screen | usage bar, header, animation, motion (calm or smooth), message plates, reply marks, code frames, tool calls (card, one line, Claude Code), live card, week chart |
| Box | prompt buttons, `;` shortcut, example line, Mini Claude; what is shown while the panel is closed |
| Shortcuts | keys for tabs, days and Finder; dictation |
| Notifications | off, when a long job ends, or also when Claude waits for you |

Your sites, folders and prompts are in `~/.claude/quickband.json`. The full list of both: [docs/configuration.md](docs/configuration.md).

## Update

If you installed from the previous repository, the marketplace address has changed. Run `claude plugin marketplace list` to check your source. To switch, note your plugin settings, uninstall quickband, remove the old marketplace with `claude plugin marketplace remove quickband`, then follow the [install instructions](#install). Your local quickband.json stays in place.

For installations from this repository, run these commands in your shell.

```
claude plugin marketplace update quickband
claude plugin update quickband@quickband
```

Then start Claude Code again. Your settings and lists stay. What is new is in the [changelog](CHANGELOG.md).

## Uninstall

```
/plugin uninstall quickband@quickband
```

If you installed it for one project, use a shell in that project: `claude plugin uninstall quickband@quickband --scope project`.

This stays behind, so that you find it again if you come back. You can delete it:
- `~/.claude/quickband.json`: your sites, folders and prompts
- `~/.claude/plugins/store/quickband_….json`: the outputs list, counters and pins
- the marketplace entry: `claude plugin marketplace remove quickband`
- a `quickband …` theme, if you picked one: choose another in `/theme`

What you chose in the *Settings* tab does not stay: Claude Code forgets it when a plugin is uninstalled. To pause the mod, use `/plugin disable quickband@quickband` instead.

Your chats are Claude Code's and are not touched.

## Privacy

Quickband has no server or tracking service. It reads local conversation records across the active Claude Code profile to build the chat list. People watching your screen may see chat titles, folders and first lines of messages.

- **Mini Claude** sends your question and its own recent history through Claude Code when you submit or retry. This history can persist when you switch main conversations. Use **clear** before switching topics.
- **Settings → Box → Haiku titles** is off by default. If enabled, quickband can send excerpts from up to three of your messages to Haiku for chats that inherited a title in the current project. This can happen at startup. Each request includes up to 1,500 characters of excerpts. Both features use your quota.
- Attached file paths accompany your prompts. The active folder path goes into the conversation. **Remote** connects the session to claude.ai. Site links and web previews open in your browser.

For a separate profile, set `CLAUDE_CONFIG_DIR` to an absolute path before starting Claude Code. Profile paths written as `~/.claude` in these docs then refer to that directory.

The mod deletes nothing by itself. A chat you delete and confirm goes to the Trash.

## Good to know

- The working-folder guard looks at Claude's tool calls. A program that a command starts can still reach anything, and now and then a harmless command is refused; Claude is told what to do instead. [More](docs/security.md#the-working-folder-restriction)
- Where your terminal cannot show notifications (macOS Terminal, for example) they come from *Script Editor*. macOS may ask for your consent first.
- Usage numbers and cost are what Claude Code reports; the cost is an estimate.
- Some buttons press keys for you (the mode, dictation, ending Remote Control). macOS asks for the *Accessibility* permission for that, and your terminal must be in front.
- A click on a button may also copy its text: that is Claude Code's *Copy on select*. Switch it off in `/config`.
- Claude Code's own theme is a separate choice: *Settings → Theme → change Claude Code's colours too*.

All known limits: [docs/features.md](docs/features.md#known-limits).

## Troubleshooting

- **No panel?** Press `◫ Panel` under the input box. If it is not there, run `/reload-plugins`, then look in `/plugin` whether quickband is on. `claude --debug` says why a mod did not load.
- **Clicks do nothing?** Type `/tui fullscreen`. In Terminal.app turn on *View → Allow Mouse Reporting*. Then *Settings → mouse test*: "Click received ✓" at the foot of the panel means that clicks arrive.
- **Hard to read?** On a light background pick *Settings → Theme → Paper*.
- **Wrong language?** *Settings → Look → Language*.
- **"No limit data"?** Claude Code reports limits with the first reply, and none with an API key.
- **An error about `quickband.json`?** The tab says what is wrong with the file, and `open settings file` under it opens it. Correct it, or move it away: a new one is made at the next start.
- **A chat cannot be deleted?** On a Mac without `/usr/bin/trash` the mod asks Finder; allow it under *System Settings → Privacy & Security → Automation*.

Anything else: [open an issue](https://github.com/YigitBolat/quickband-claude-code/issues).

## License

[MIT](LICENSE) © YigitBolat

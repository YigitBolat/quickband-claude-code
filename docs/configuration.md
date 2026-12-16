# Configuration

By default, the profile directory is `~/.claude`. Set `CLAUDE_CONFIG_DIR` to an absolute path before starting Claude Code to use a different one.

There are two kinds of settings.

1. **How it looks and behaves**: the *Settings* tab of the panel, or the same rows in Claude Code's `/config` menu. Claude Code keeps them.
2. **Your links, folders and prompts**: the file `~/.claude/quickband.json` on your own computer.

## 1. Settings tab and `/config`

Open the *Settings* tab and click. A change counts at once. From a shell: `claude plugin install quickband@quickband --config language=en`. All of them in one list: `/plugin configure quickband@quickband`.

The first choice in each row is the default.

| Setting | Choices | What it does |
|---|---|---|
| **Theme page** | | |
| `palette` | `auto`, `desktop`, `night`, `forest`, `cave`, `sunset`, `paper`, `claude-code` | the colours of everything the mod draws; `auto` is `desktop`, or `paper` where the terminal says its background is light; `claude-code` takes the colours of your Claude Code theme |
| `panelFill` | on, off | a background of its own for the panel |
| `backdrop` | `auto`, `none`, `stars`, `fireflies`, `snow`, `crystals`, `dots` | faint marks behind the conversation; `auto` goes with the palette |
| `backdropDensity` | `low`, `medium` | how many of them |
| `accent` | `palette`, `claude`, `suggestion`, `success` | the colour of what is chosen: the palette's own, or an orange, blue or green made for that palette (with `claude-code`, those of your theme) |
| **Look page** | | |
| `language` | `auto`, `en`, `tr` | `auto`: the language you set in Claude Code (`language` in `/config`), else Turkish when the first language of your Mac is Turkish, else English |
| `startTab` | `project`, `outputs`, `sites`, `folders`, `usage`, `prompts` | the tab a session starts with |
| `showOutputs`, `showSites`, `showFolders`, `showUsage`, `showPrompts` | on, off | which tabs there are; Project and Settings always are |
| **Screen page** | | |
| `usageBar` | on, off | context and limits at the foot of the panel |
| `welcome` | `mascot`, `own`, `claude` | the header: the cat, your own logo, or Claude Code's |
| `miner` | `cat`, `crab`, `off` | who mines at the foot of the panel |
| `animation` (*Motion*) | `calm`, `smooth` | how often what moves is drawn: three times a second, or six for about twice the work. To stop all motion, use `"animation": false` in the file below |
| `messageBar` | on, off | your messages on a plate, long ones folded |
| `replyMark` | on, off | the dot and the line of Claude's replies |
| `codeFrames` | on, off | the frame around code, with `copy` |
| `toolLook` | `card`, `line`, `claude` | tool calls as cards, one line each, or as Claude Code draws them |
| `spinnerWords` | on, off | what Claude is doing, in the line that turns while it works |
| `liveCard` | on, off | the same at the top of the panel |
| `activityChart` | on, off | the chart of the last seven days in the Project tab |
| **Box page** | | |
| `promptChips` | on, off | your saved prompts as buttons above an empty input box |
| `promptShortcut` | on, off | `;` suggests them while you type |
| `liveStrip`, `miniBuddy`, `statusInfo` | on, off | only while the panel is closed: one line of what Claude is at, the tiny cat or crab, the status line |
| `ownPlaceholder` | on, off | an example line in the empty box of a new conversation |
| `miniChat` | on, off | the `✦ Claude` button |
| `autoChatTitles` | off, on | Send excerpts of your messages to Haiku to name chats with inherited titles. Uses your quota and can run at startup. |
| **Shortcuts page** | | |
| `tabKeys` | `arrows`, `hl`, `both`, `off` | keys that change the tab: ←/→ or h/l |
| `dayKeys` | `both`, `brackets`, `shift-arrows`, `off` | keys that change the day in the Outputs tab: `[` `]` or shift+←/→ |
| `revealKey` | `f`, `r`, `off` | shows the focused output in Finder |
| `voiceKey` | `off`, `ctrl+q`, `meta+v` | the typed shortcut for dictation, see [dictation.md](dictation.md) |
| **Notifications page** | | |
| `notify` | `off`, `done`, `all` | a macOS notification when a job of 30 seconds or more has ended; with `all` also when Claude waits for you, once for each question |
| **Only in `/config`** | | |
| `toolLines` | on, off | the older switch: off leaves tool calls to Claude Code, whatever `toolLook` says |

The keys work while the panel has the keyboard: after a click on it, or `ctrl+x` then `tab`; the same again, or `Esc`, goes back to the input box. While the panel is open the prompt buttons above the box are for the mouse. A mod cannot change Claude Code's own shortcuts.

Up to 0.20 the palettes had Turkish names (`masaustu`, `gece`, `orman`, `magara`, `gunbatimi`, `kagit`). One you had picked is kept and saved under its new name.

## 2. `~/.claude/quickband.json`

The mod makes this file at the first start, from [`quickband.example.json`](../quickband.example.json), with the sample prompts in your language. `open settings file` in the panel opens it. It is read again whenever you open the Sites, Folders or Prompts tab and with each message you send, so there is nothing to restart.

```json
{
  "sites": [
    { "name": "Docs", "url": "https://example.com/docs" }
  ],
  "folders": ["~/projects/weather-app"],
  "prompts": [
    { "name": "Run the tests", "text": "Run the tests and summarise the result briefly." }
  ],
  "animation": true
}
```

| Field | Meaning |
|---|---|
| `sites` | The buttons of the Sites tab, in order. Each has a `name` and a `url` (`http` or `https`), and may have a `fallback`: the address to open while the first one is not filled in. `+ add site` and `remove a site` change this list for you. |
| `folders` | Up to 3 folders for the Folders tab, as full paths or with `~/`. The panel adds and removes them for you. |
| `prompts` | Up to 12 saved prompts: `name` (up to 40 characters) and `text` (up to 4000). They are in the Prompts tab, above an empty input box, and behind `;` (`;run` for "Run the tests"). A click only fills the input box. Without this list three samples are shown. A sample you have not changed follows the language. |
| `animation` | `false` switches the mining animation off and stops the backdrop's motion. Counts from your next message on. Not to be confused with the *Motion* setting above, which only sets the pace. |
| `workingLines` | Your own phrases for the line that turns while Claude works: a list of texts. |
| `logo` | Your own header: a list of up to 8 lines of 60 characters. Choose *Settings → Screen → Header → my logo* to see it. |
| `githubUser`, `driveUrl` | Optional values for `{githubUser}` and `{driveUrl}` in a site's `url`. |

*Settings → Screen → edit the words and the logo* puts samples of `workingLines` and `logo` into the file. When the mod changes a list, everything else in the file stays as it is, also fields it does not know, and what another session changed a moment before.

**When something is wrong with the file** (no valid JSON, empty, no permission to read it, over 4 MB, no `{ … }`, a list that is none) the tab says what, with a button that opens it. The mod does not write over what it could not read.

**Files from before 1.0** have Turkish names: `siteler` (`ad`, `yedek`), `klasorler`, `istemler` (`ad`, `metin`), `animasyon`, `calismaYazilari`, `githubKullaniciAdi`, `driveAdresi`. They keep working, and the mod goes on writing such a file with the names it has.

## Where other things are kept

- The outputs list, the counters of the mining animation (they feed the week chart), pinned chats and whether you closed the panel: in Claude Code's store for this plugin. Outputs and counters go after 14 days.
- The active folder and the attached files: with the conversation. Resuming it brings them back; a new one starts without.

## For developers

`themes/*.json` are written from `hooks/palette.ts` with `node tools/themes.mjs` (`--check` only compares). `claude plugin test .` runs the tests, `claude plugin validate .` the type check.

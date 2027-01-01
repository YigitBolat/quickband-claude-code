# Changelog

## 1.1.0 — 2027-01-01

- The mod itself is unchanged from 1.0.2. It is now developed in this repository, in the open.
- Version numbers say how finished an update is from now on: the first number is a full release, the second a tested update, the third a small one that is not fully tested yet.

## 1.0.2 — 2026-12-27

- Documentation only: a short animated tour, badges and a clearer first page in both READMEs. The mod itself is unchanged from 1.0.1.

## 1.0.1 — 2026-12-16

- Quickband now asks Haiku for chat titles only if you enable it in Settings → Box. Existing saved titles stay available.
- Profile files, saved chats and the folder guard now use the same Claude configuration directory. For a separate profile, set `CLAUDE_CONFIG_DIR` to an absolute path before launching Claude Code.

## 1.0.0 — 2026-12-15

The first full version. A side panel for Claude Code in the terminal, on macOS, in English and Turkish:

- **Panel** with your project and its git state, the files Claude wrote, sites, folders, usage and limits, saved prompts and settings.
- **Chats** of every folder in one list: open, find, pin, rename, or move to the Trash, also while Claude works.
- **The conversation** in the look of the Claude desktop app: your messages on plates, tool calls as cards with their result, code with a copy button.
- **Around the input box**: attached files, model, effort and mode, a stop button, prompts as buttons or with `;`, dictation (experimental).
- **Mini Claude** for a quick side question, seven palettes with matching Claude Code themes, a quiet backdrop, and a cat or crab that mines while Claude works. Each can be switched off.
- **A folder guard** that keeps Claude's tools inside one folder. It guards against mistakes and is not a sandbox.

Since the last development version (0.25.0-rc.1):

- Fixed: after a setting was changed while Claude Code was asking you something, the card said "Working" instead of "Waiting for you".
- The model, the effort and the mode under the input box follow at once, whoever changes them: `/model`, `/effort` and its slider, `/config`, the menus, or Claude Code falling back to another model.
- A setting changed while a command runs no longer turns the card to "Preparing", and the command is counted when it ends.
- While the Outputs, Sites, Folders or Prompts tab is open, deleted files, files of other chats and edits of the settings file show within about 15 seconds. An edited logo comes with the next message again.
- "Today" starts over at midnight and a limit that has reset goes away by itself, with the panel closed too.
- Settings: a blank between "Dictation shortcut" and its choices.

How it got here: [the development versions](docs/changelog-before-1.0.md).

# The dictation button (experimental)

> **Status: experimental.** It was written and unit-tested, but it has **not been tried on a real microphone yet**. There is no button until `ctrl+q` or `meta+v` is bound to `voice:pushToTalk`. Run the checklist at the end of this page before you rely on it.

**What it does.** Claude Code has its own dictation (`/voice`). A mod cannot start it: the mod API has no call for it and cannot read the recording state. So the button does what you would do by hand, using macOS to press keys in your terminal. That needs the **Accessibility** permission, and no key is pressed unless your terminal is the front app (hold mode also keeps to one window of it, see below). The mod reads your `voice.mode` and works accordingly.

## Hold mode (`/voice hold`, recommended)

- Start: the mod "holds" your dictation key by pressing it over and over (a small script, at most 5 minutes). Your draft and pasted images stay in the box and the words go in at the cursor. It also works while Claude is working.
- `✓`: lets the key go. Claude Code puts the last words in the box; nothing is sent until you press Enter.
- `✕`: presses `Esc` while still recording, which cancels the dictation and leaves the box as it was, then lets go.
- The script notes which window of your terminal is in front when it starts (the window's number, from the macOS window list) and stops as soon as another window or another app comes to the front. It also stops when you press `✓`, `✕` or Enter, or when the session ends. After `/reload-plugins` in the middle of a recording, switch to another window once to stop it.
- **What it cannot tell apart, so the key is still pressed there:** tabs and split panes drawn inside one window, and in VS Code everything inside one window (another integrated terminal, or an **editor, where the key would be typed into your file**). The same goes for a floating field that takes the keyboard without becoming the front app (Spotlight, launchers). Stay on the Claude Code prompt while it records, or use tap mode. How each terminal's tabs appear to this check has not been tried.
- **So a hold recording does not go on while you look at another window.** While the microphone is open a line above the input box says so, with a button: `Keep listening in the background: switch to tap mode`. Only your click does anything: the held key is let go (your words stay), then Claude Code's own `/voice tap` runs. While Claude is working, the switch waits for the turn to end and the line offers `cancel` instead; the microphone still works meanwhile, and using it (or typing `/voice`) calls the switch off. Once `/voice tap` is sent, press the microphone again after a few seconds to go on. Claude Code saves that setting; the mod writes no settings file. `/voice hold` brings hold mode back.
- With the typed shortcut chosen, keep that key down and talk; releasing it finishes.

## Tap mode (`/voice tap`)

- Start: it presses your dictation key once. Claude Code only starts a tap recording in an empty box, so a draft (text or pasted image) is first stashed with Claude Code's `Ctrl+S` and brought back in front of your words when you finish (this replaces an earlier stash of yours).
- No key is held, so you can go to another window while it records: the mod does nothing there that would end it (see the limits below for what Claude Code does).
- `✓` or Enter: finishes **without sending**: it waits a moment for the last words, then changes the text in the box, which stops the recording.
- `✕`: discards the recording by emptying the box (and brings your earlier draft back).

## Enter while dictating (both modes)

- The first Enter works like `✓ done` and sends nothing. Enter pressed again while the last words are still coming in does nothing. After that, Enter sends as usual.
- `Shift+Enter` and `Option+Enter` still make a new line.
- If Claude Code takes the Enter before the mod sees it (it has a menu open, or the mod answered too late), the mod refuses the prompt instead: the text stays in the box, a note asks you to press Enter again, and the dictation is finished.
- A **slash command** taken that way is different. A built-in one (from the `/` menu) runs anyway: the mod can stop only what it asks Claude, and the note says so. A skill or your own command is not sent.
- `/clear`, `/resume`, picking a chat in the panel and `+ new` end the recording the way `✓` does.

## Setup (once)

1. Claude Code: `/voice hold` (or `/voice tap`). Dictation needs a claude.ai login; the audio is streamed to Anthropic by Claude Code itself (quickband never hears or records audio).
2. Pick a dictation key and bind it in `~/.claude/keybindings.json`:

   ```json
   {
     "bindings": [
       { "context": "Chat", "bindings": { "ctrl+q": "voice:pushToTalk" } }
     ]
   }
   ```

   `ctrl+q` needs nothing else. `meta+v` (Option+V) only works if Terminal's *Use Option as Meta key* is on (Terminal → Settings → Profiles → Keyboard); it is off by default.
3. The microphone button appears once `ctrl+q` or `meta+v` is bound to `voice:pushToTalk` (the mod reads the binding when a session starts and after each turn). In the settings tab (page *Shortcuts*, row *Dictation shortcut*) you choose the typed shortcut: with that key chosen, pressing it by hand starts dictation as usual and the mod follows; with `off` the button stays and a typed voice key is swallowed.
4. macOS permissions: **Accessibility** for your terminal (System Settings → Privacy & Security → Accessibility), and **Microphone** for it (same place). Without Accessibility the mod says so (in the chosen language) and nothing is sent.
5. Language: Claude Code takes the dictation language from its top-level `language` setting (there is no separate voice language), for example `"language": "tr"`. Note that this setting also sets the language Claude answers in.

## Limits (please read)

- **Claude Code closes dictation by itself** after 1 minute without new speech, and after 10 minutes in any case. The mod cannot extend either. So "listen until I turn it off" holds only while you keep talking, and for 10 minutes at most. In hold mode the mod's own key press also ends after 5 minutes.
- **The mod cannot read whether Claude Code is recording.** It keeps its own guess and resets it when: you press `✕`/`✓`/Enter, you press Esc or your dictation key by hand in the input box, a session starts, or 10 minutes pass. If Claude Code closed the dictation after a silent minute, the mod still shows recording: the first Enter then only puts the mod right, and the second one sends.
- A click on one of the mod's buttons leaves the keyboard in the input box (checked in Terminal.app). In a terminal where a click did move it to the mod, the keys would not reach the input box.
- Keys are sent only while your terminal is the front app (in hold mode: only while the same window of it stays in front). Terminal.app, iTerm2, Ghostty, WezTerm, VS Code's terminal, kitty and Alacritty are known; `TERM_PROGRAM` narrows it to one when it is set (a session run in the background has none, then any of these is accepted).
- Claude Code's own messages (for example `Microphone access is denied`, `No audio detected`) appear in Claude Code, not in the mod. If the microphone is denied: System Settings → Privacy & Security → Microphone → your terminal, then `/voice` again.

## Checklist before you trust it

(hold mode, all on a real session):

1. Type a few words and paste an image, press the microphone, say a sentence, press `✓`: your draft stays, the sentence is added, nothing is sent.
2. Press the microphone, say a sentence, press `✕`: the box is as it was before.
3. Keep the typed shortcut down, talk, release: the words appear.
4. Press the microphone while Claude is working: it records, and Claude is not interrupted.
5. Press the microphone, then switch to another app: the recording stops. Then the same with another window of your terminal, and with another tab if you use tabs: if the recording goes on in the other tab, your terminal is one the check cannot follow.
6. Press the microphone, say a sentence, press Enter: nothing is sent and the words stay; press Enter again: it is sent.
7. Press the microphone, then `switch to tap mode`: a note says tap mode is on. Press the microphone, switch to another app and keep talking, come back: it is still recording and the words are there.
8. Remove the Accessibility permission and press the microphone: a message in the chosen language, no recording look.

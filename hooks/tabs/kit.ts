// What a tab's module draws with: the panel's elements and its two kinds of button, handed over by the band.
// The modules under tabs/ hold no state and call nothing; what a click does is the band's.
import type { Elements, RenderElement } from 'claude-code'
import type { Key } from '../i18n'
import type { Palette } from '../palette'

// Text from outside (a file name, a commit message, the settings file) on one line. The engine draws nothing of a
// tab that holds a control character.
export const plain = (s: string) => s.replace(/[\u0000-\u001f\u007f-\u009f]/g, '?')

export type Kit = {
  Box: Elements['terminal']['Box']
  Text: Elements['terminal']['Text']
  Button: Elements['terminal']['Button']
  t: (key: Key, ...values: (string | number)[]) => string
  accent: string
  colors: Palette
  narrow: boolean // a side panel too narrow for long rows
  inner: number // columns inside the frame
  // a plain text button; `chosen` draws it as a filled chip
  btn: (key: string, label: string, onPress: () => unknown, color?: string, bold?: boolean, kind?: 'chosen') => RenderElement
  action: (key: string, label: string, onPress: () => unknown, color?: string) => RenderElement
}

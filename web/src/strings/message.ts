// The shape of a titled message (alert, empty state, error block). Kept apart so every strings file can use it.
export interface Message {
  title: string;
  text: string;
}

/** Shapes shared by the Bell chat page and its API route. */
export type BellCard =
  | { type: 'tables'; tables: { number: number; seats: number; place: string; note: string; href: string }[] }
  | { type: 'link'; label: string; href: string }
  | { type: 'quick'; options: string[] };

export interface BellMessage { from: 'bell' | 'guest'; text: string; cards?: BellCard[] }
export interface BellReply { text: string; cards?: BellCard[] }

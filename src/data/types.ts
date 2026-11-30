export type Bi = { en: string; ko: string };

export interface Item {
  text: string;
  /** Meaning for foreign learners (optional). */
  en?: string;
  /** Short Korean explanation of the meaning (shown with the meaning toggle). */
  note?: string;
}

export interface PracticeSet {
  id: string;
  title: Bi;
  items: Item[];
}

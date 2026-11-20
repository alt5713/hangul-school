export type Bi = { en: string; ko: string };

export interface Item {
  text: string;
  /** Meaning for foreign learners (optional). */
  en?: string;
}

export interface PracticeSet {
  id: string;
  title: Bi;
  items: Item[];
}

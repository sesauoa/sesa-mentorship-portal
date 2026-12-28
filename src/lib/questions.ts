export const TOPICS = {
  courses: "Courses",
  specialisation: "Specialisation",
  careers: "Careers",
  "uni-life": "Uni life",
  other: "Something else",
} as const;

export type Topic = keyof typeof TOPICS;

/** One row of the `question_feed` view. */
export type Question = {
  id: string;
  title: string;
  body: string;
  topic: Topic;
  shown_name: string | null;
  created_at: string;
  answer_count: number;
  me_too_count: number;
  is_mine: boolean;
  i_said_me_too: boolean;
  is_claimed: boolean;
  claimed_by_me: boolean;
};

export type Answer = { id: string; shown_name: string; body: string; created_at: string };

export function timeAgo(iso: string, now = new Date()) {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / (60 * 24))}d ago`;
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

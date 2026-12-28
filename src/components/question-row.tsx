import Link from "next/link";
import { plural, timeAgo, TOPICS, type Question } from "@/lib/questions";

export function QuestionRow({ question: q }: { question: Question }) {
  return (
    <article className="card flex flex-col gap-2.5">
      <Link href={`/ask/${q.id}`} className="link text-[19px] leading-snug font-extrabold">
        {q.title}
      </Link>
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-sm text-muted">
        <Status question={q} />
        <span className="rounded-full bg-teal-soft px-2.5 py-1 text-[13px] font-extrabold text-teal-dark">
          {TOPICS[q.topic]}
        </span>
        <span>
          {q.is_mine ? "You" : (q.shown_name ?? "Anonymous")} · {timeAgo(q.created_at)}
          {q.me_too_count > 0 && ` · ${q.me_too_count} had this too`}
        </span>
      </div>
    </article>
  );
}

function Status({ question: q }: { question: Question }) {
  if (q.answer_count > 0) {
    return (
      <span className="font-extrabold text-teal-dark">✓ {plural(q.answer_count, "answer")}</span>
    );
  }
  return (
    <span className="rounded-full bg-sun px-2.5 py-1 text-[13px] font-extrabold text-sun-dark">
      {q.is_claimed ? "A mentor is on it" : "Waiting for a mentor"}
    </span>
  );
}

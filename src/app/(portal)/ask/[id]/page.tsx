import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Body, Hero } from "@/components/page";
import { requireMember } from "@/lib/member";
import { plural, timeAgo, TOPICS, type Answer, type Question } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Question" };

export default async function QuestionPage(props: PageProps<"/ask/[id]">) {
  await requireMember();
  const { id } = await props.params;
  if (!z.guid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const [question, answers] = await Promise.all([
    supabase.from("question_feed").select("*").eq("id", id).maybeSingle<Question>(),
    supabase
      .from("answers")
      .select("id, shown_name, body, created_at")
      .eq("question_id", id)
      .order("created_at"),
  ]);
  if (question.error) throw question.error;
  if (answers.error) throw answers.error;
  const q = question.data;
  if (!q) notFound();

  return (
    <>
      <Hero>
        <Link href="/ask" className="link py-2 font-bold text-mist">
          ← All questions
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <span className="chip -rotate-2 bg-navy-deep">
            {q.is_mine ? "You asked this" : (q.shown_name ?? "Anonymous")}
          </span>
          <span className="text-[15px] text-mist">asked {timeAgo(q.created_at)}</span>
          <span className="chip rotate-2 bg-mint text-ink">{TOPICS[q.topic]}</span>
        </div>
        <h1 className="max-w-[820px] text-[clamp(32px,4.2vw,56px)] leading-[1.1] break-words">
          {q.title}
        </h1>
        {q.body && (
          <p className="max-w-[40em] text-[19px] break-words whitespace-pre-line text-mist">
            {q.body}
          </p>
        )}
        {q.me_too_count > 0 && (
          <span className="chip -rotate-2 bg-sun text-sun-dark">
            {q.me_too_count} had this question too
          </span>
        )}
      </Hero>
      <Body>
        <h2 className="text-[clamp(32px,3.6vw,46px)]">
          {q.answer_count === 0 ? "No answers yet." : `${plural(q.answer_count, "answer")}.`}
        </h2>
        {q.answer_count === 0 && (
          <p className="card max-w-3xl text-[17px]">
            {q.is_claimed
              ? "A mentor is working on this one."
              : "Every mentor can see this question."}
          </p>
        )}
        {(answers.data as Answer[]).map((a) => (
          <article key={a.id} className="card flex max-w-3xl flex-col gap-3">
            <p>
              <span className="text-lg font-extrabold">{a.shown_name}</span>{" "}
              <span className="text-sm text-muted">· {timeAgo(a.created_at)}</span>
            </p>
            <p className="text-[17px] leading-relaxed break-words whitespace-pre-line">{a.body}</p>
          </article>
        ))}
      </Body>
    </>
  );
}

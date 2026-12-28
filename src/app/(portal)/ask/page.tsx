import type { Metadata } from "next";
import Link from "next/link";
import { Body, Hero, HeroTitle } from "@/components/page";
import { QuestionRow } from "@/components/question-row";
import { requireMember } from "@/lib/member";
import type { Question } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";
import { AskForm } from "./ask-form";

export const metadata: Metadata = { title: "Ask a mentor" };

const FILTERS = {
  all: "All",
  unanswered: "Unanswered",
  answered: "Answered",
  mine: "My questions",
};

export default async function AskPage(props: PageProps<"/ask">) {
  const member = await requireMember();
  const { show } = await props.searchParams;
  const filter = typeof show === "string" && show in FILTERS ? show : "all";

  const supabase = await createClient();
  let query = supabase.from("question_feed").select("*").order("created_at", { ascending: false });
  if (filter === "unanswered") query = query.eq("answer_count", 0);
  if (filter === "answered") query = query.gt("answer_count", 0);
  if (filter === "mine") query = query.eq("is_mine", true);
  const { data, error } = await query.limit(100);
  if (error) throw error;

  return (
    <>
      <Hero>
        <HeroTitle>
          No question is <span className="highlight">too small</span>.
        </HeroTitle>
        <p className="text-[19px] text-mist">
          Every mentor in the programme can see and answer these. Your name stays hidden.
        </p>
      </Hero>
      <Body>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <AskForm displayName={member.display_name} />
            <nav aria-label="Filter questions" className="mt-4 flex flex-wrap gap-2">
              {Object.entries(FILTERS).map(([key, label]) => (
                <Link
                  key={key}
                  href={key === "all" ? "/ask" : `/ask?show=${key}`}
                  scroll={false}
                  aria-current={key === filter ? "true" : undefined}
                  className={`flex min-h-11 items-center rounded-full px-4 text-[15px] font-extrabold ring-1 ring-line ${key === filter ? "bg-navy-deep text-white" : "bg-white hover:bg-teal-soft"}`}
                >
                  {label}
                </Link>
              ))}
            </nav>
            {data.length === 0 && <p className="card">Nothing here yet.</p>}
            {(data as Question[]).map((q) => (
              <QuestionRow key={q.id} question={q} />
            ))}
          </div>
          <aside className="-rotate-1 rounded-[22px] border-[6px] border-white bg-sun p-6 text-sun-dark shadow-lg lg:w-[340px]">
            <h2 className="mb-3 text-2xl">How anonymous is it?</h2>
            <ul className="flex list-disc flex-col gap-2.5 pl-5">
              <li>Mentors and mentees never see your name, UPI or Discord handle.</li>
              <li>
                A few SESA admins can see who asked, only for safety or abuse. Every look is logged.
              </li>
              <li>Tapping &quot;me too&quot; is always anonymous.</li>
            </ul>
          </aside>
        </div>
      </Body>
    </>
  );
}

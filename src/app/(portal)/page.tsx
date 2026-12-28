import Link from "next/link";
import { Body, Hero, HeroTitle } from "@/components/page";
import { QuestionRow } from "@/components/question-row";
import { requireMember } from "@/lib/member";
import type { Question } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";
import { connectDiscord } from "../auth/actions";

type Pair = { id: string; partner_name: string; partner_role: "mentor" | "mentee" };

export default async function HomePage(props: PageProps<"/">) {
  const member = await requireMember();
  const { discord } = await props.searchParams;
  const supabase = await createClient();
  const [pairs, answered] = await Promise.all([
    supabase.from("my_pairs").select("id, partner_name, partner_role"),
    supabase
      .from("question_feed")
      .select("*")
      .gt("answer_count", 0)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);
  if (pairs.error) throw pairs.error;
  if (answered.error) throw answered.error;

  const isMentee = member.role === "mentee";
  return (
    <>
      <Hero>
        <p className="text-[19px] font-bold text-mint">Kia ora, {member.display_name}</p>
        <HeroTitle>
          {isMentee ? (
            <>
              Stuck? Ask <span className="highlight">anonymously</span>.
            </>
          ) : (
            <>
              Someone&apos;s <span className="highlight">stuck</span>. Help them out.
            </>
          )}
        </HeroTitle>
        <p className="max-w-[32em] text-[19px] text-mist">
          {isMentee
            ? "Any mentor can answer, not just yours. Mentors and other mentees never see your name."
            : "Any mentor can answer any question. A couple of sentences is plenty."}
        </p>
        <Link href={isMentee ? "/ask" : "/ask?show=unanswered"} className="sticker btn">
          {isMentee ? "Ask a question" : "See what's waiting"}
        </Link>
      </Hero>
      <Body>
        <div className="grid gap-6 sm:grid-cols-2">
          {(pairs.data as Pair[]).map((pair) => (
            <section key={pair.id} className="card flex flex-col gap-3">
              <span className="chip -rotate-3 bg-mint text-ink">Your {pair.partner_role}</span>
              <h2 className="text-2xl">{pair.partner_name}</h2>
            </section>
          ))}
          {!member.discord_id && (
            <section className="card flex flex-col items-start gap-3">
              <span className="chip rotate-2 bg-sun text-sun-dark">One more step</span>
              <h2 className="text-2xl">Connect Discord</h2>
              <p className="text-muted">So the SESA bot knows who you are. Takes ten seconds.</p>
              {discord === "failed" && (
                <p role="alert" className="font-bold">
                  That didn&apos;t work. Try again, or ask in #mentorship-help.
                </p>
              )}
              <form action={connectDiscord}>
                <button className="sticker btn">Connect Discord</button>
              </form>
            </section>
          )}
        </div>
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[clamp(32px,3.6vw,46px)]">Recently answered.</h2>
            <Link href="/ask" className="link py-2 text-[17px] font-extrabold">
              See all questions
            </Link>
          </div>
          {answered.data.length === 0 && <p className="card">Nothing answered yet.</p>}
          {(answered.data as Question[]).map((q) => (
            <QuestionRow key={q.id} question={q} />
          ))}
        </section>
      </Body>
    </>
  );
}

import { HeroTitle } from "@/components/page";
import { signOut } from "../auth/actions";

export default function NotOnListPage() {
  return (
    <main className="mx-auto flex max-w-[1240px] flex-col items-start gap-6 px-5 py-20 sm:px-8">
      <HeroTitle>You&apos;re not on the list yet.</HeroTitle>
      <p className="max-w-[32em] text-[19px] text-mist">
        This portal is for people in this semester&apos;s mentorship programme. If that&apos;s you,
        ask in #mentorship-help on the SESA Discord and we&apos;ll add you.
      </p>
      <form action={signOut}>
        <button className="sticker btn">Sign out</button>
      </form>
    </main>
  );
}

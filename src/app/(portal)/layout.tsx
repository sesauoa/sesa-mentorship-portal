import Link from "next/link";
import { Logo } from "@/components/logo";
import { Nav } from "@/components/nav";
import { requireMember } from "@/lib/member";
import { signOut } from "../auth/actions";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const member = await requireMember();
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <header className="top-0 z-50 pt-2.5 lg:sticky">
        <div className="-mx-6 -rotate-[0.6deg] border-y-4 border-white bg-teal shadow-xl">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-5 gap-y-3 px-11 py-3 sm:px-14">
            <Link href="/" aria-label="SESA Mentorship home">
              <Logo />
            </Link>
            <Nav />
            <form
              action={signOut}
              className="flex items-center gap-3 text-[15px] font-extrabold text-ink"
            >
              {member.display_name}
              <button className="link py-2 underline">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="flex grow flex-col">{children}</main>
      <footer className="border-t-4 border-teal bg-navy-deep text-mist">
        <p className="mx-auto max-w-[1240px] px-5 py-8 text-[15px] sm:px-8">
          SESA Mentorship Programme ·{" "}
          <a href="https://sesa.org.nz/" className="link text-white">
            sesa.org.nz
          </a>
        </p>
      </footer>
    </div>
  );
}

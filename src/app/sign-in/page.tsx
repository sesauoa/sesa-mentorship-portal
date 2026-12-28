import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { HeroTitle } from "@/components/page";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <main className="mx-auto flex max-w-[1240px] flex-col gap-12 px-5 py-10 sm:px-8 lg:flex-row lg:justify-between">
      <div className="flex flex-col items-start gap-7">
        <a href="https://sesa.org.nz/" aria-label="SESA home">
          <Logo />
        </a>
        <HeroTitle>
          Ask anything. <span className="highlight">No name</span> attached.
        </HeroTitle>
        <p className="max-w-[30em] text-[19px] text-mist">
          Your mentor, events and anonymous Q&amp;A in one place.
        </p>
      </div>
      <div className="flex w-full max-w-[460px] flex-col gap-5 self-start rounded-3xl bg-white p-7 text-navy-deep shadow-2xl lg:mt-16">
        <h2 className="text-[34px]">Sign in</h2>
        <SignInForm />
        <p className="text-sm text-muted">
          Only people on this semester&apos;s mentorship list can get in. Not on it? Ask in{" "}
          <strong className="text-navy-deep">#mentorship-help</strong>.
        </p>
      </div>
    </main>
  );
}

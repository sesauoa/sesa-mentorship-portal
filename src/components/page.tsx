/** The navy top part of a page. */
export function Hero({ children }: { children: React.ReactNode }) {
  return (
    <section className="border-b-4 border-teal">
      <div className="mx-auto flex max-w-[1240px] flex-col items-start gap-6 px-5 pt-14 pb-20 sm:px-8">
        {children}
      </div>
    </section>
  );
}

export function HeroTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="max-w-[16ch] text-[clamp(42px,5.4vw,76px)] leading-[1.08]">{children}</h1>;
}

/** The light part under the hero. */
export function Body({ children }: { children: React.ReactNode }) {
  return (
    <div className="grow bg-paper text-navy-deep">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-8 px-5 py-14 sm:px-8">
        {children}
      </div>
    </div>
  );
}

/** Stands in for a page that still needs building. */
export function NotBuiltYet({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <Hero>
        <HeroTitle>{title}</HeroTitle>
      </Hero>
      <Body>
        <p className="card max-w-2xl text-lg">{children}</p>
      </Body>
    </>
  );
}

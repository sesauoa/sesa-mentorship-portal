"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home", colour: "[--fill:var(--color-white)] text-navy-deep" },
  { href: "/events", label: "Events", colour: "[--fill:var(--color-teal-soft)] text-teal-dark" },
  { href: "/ask", label: "Ask a mentor", colour: "[--fill:var(--color-sun)] text-sun-dark" },
  { href: "/faqs", label: "FAQs", colour: "[--fill:var(--color-white)] text-navy-deep" },
  {
    href: "/guide",
    label: "Programme guide",
    colour: "[--fill:var(--color-teal-soft)] text-teal-dark",
  },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Portal" className="flex flex-wrap items-center gap-2.5">
      {LINKS.map(({ href, label, colour }) => {
        const current = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`sticker inline-flex min-h-11 items-center rounded-full px-4 text-[15px] ${colour}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

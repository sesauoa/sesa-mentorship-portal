import Image from "next/image";

export function Logo() {
  return (
    <span className="sticker flex items-center gap-2.5 rounded-[14px] [--fill:var(--color-navy-deep)] px-3 py-2">
      <Image src="/sesa-logo.svg" alt="SESA" width={42} height={24} unoptimized />
      <span className="text-xs tracking-widest text-mint">MENTORING</span>
    </span>
  );
}

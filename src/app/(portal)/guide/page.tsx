import type { Metadata } from "next";
import { NotBuiltYet } from "@/components/page";

export const metadata: Metadata = { title: "Programme guide" };

export default function Page() {
  return (
    <NotBuiltYet title="Programme guide">
      What mentees get out of the programme, and what we expect of mentors.
    </NotBuiltYet>
  );
}

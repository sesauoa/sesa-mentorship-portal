import type { Metadata } from "next";
import { NotBuiltYet } from "@/components/page";

export const metadata: Metadata = { title: "Events" };

export default function Page() {
  return (
    <NotBuiltYet title="Events">
      Mentorship events will be listed here, with one-tap RSVP.
    </NotBuiltYet>
  );
}

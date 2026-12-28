import type { Metadata } from "next";
import { NotBuiltYet } from "@/components/page";

export const metadata: Metadata = { title: "FAQs" };

export default function Page() {
  return (
    <NotBuiltYet title="FAQs">
      Answers to the questions that come up every year will live here.
    </NotBuiltYet>
  );
}

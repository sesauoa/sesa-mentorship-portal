"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { TOPICS, type Topic } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";

const Question = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Write a bit more so mentors know what you're asking.")
    .max(200, "Keep the question under 200 characters. The rest can go in the details."),
  body: z.string().trim().max(4000, "Keep the details under 4,000 characters."),
  topic: z.enum(Object.keys(TOPICS) as [Topic, ...Topic[]], "Pick a topic."),
});

type State = { error: string; values: { title: string; body: string; topic: string } } | null;

export async function postQuestion(_previous: State, form: FormData): Promise<State> {
  const values = {
    title: String(form.get("title") ?? ""),
    body: String(form.get("body") ?? ""),
    topic: String(form.get("topic") ?? ""),
  };
  const parsed = Question.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("post_question", {
    p_title: parsed.data.title,
    p_body: parsed.data.body,
    p_topic: parsed.data.topic,
    p_anonymous: form.get("show_name") !== "yes",
  });
  if (error) {
    // Log the code only. The message could hold the question, and this log knows who's signed in.
    console.error("post_question failed", error.code);
    return { error: "That didn't post. Your question is still here, so try again.", values };
  }
  redirect(`/ask/${id}`);
}

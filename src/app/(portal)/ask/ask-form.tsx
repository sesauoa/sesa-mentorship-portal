"use client";

import { useActionState, useState } from "react";
import { TOPICS } from "@/lib/questions";
import { postQuestion } from "./actions";

export function AskForm({ displayName }: { displayName: string }) {
  const [state, action, pending] = useActionState(postQuestion, null);
  const [anonymous, setAnonymous] = useState(true);

  return (
    <form action={action} className="card flex flex-col gap-4">
      <label htmlFor="title" className="text-xl font-extrabold">
        What do you want to ask?
      </label>
      <input
        id="title"
        name="title"
        required
        minLength={5}
        maxLength={200}
        defaultValue={state?.values.title}
        className="field text-[17px]"
      />
      <label htmlFor="body" className="sr-only">
        Details (optional)
      </label>
      <textarea
        id="body"
        name="body"
        rows={3}
        maxLength={4000}
        defaultValue={state?.values.body}
        placeholder="Add details if you like. Leave out anything that identifies you."
        className="w-full rounded-[14px] border-2 border-line px-4 py-3 text-[15px]"
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-2.5 font-extrabold">
          Topic
          <select
            name="topic"
            key={state?.values.topic}
            defaultValue={state?.values.topic ?? "courses"}
            className="min-h-11 rounded-full border-2 border-line bg-white px-4"
          >
            {Object.entries(TOPICS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2.5 font-extrabold">
          {/* Sent only when un-ticked, so if anything goes wrong we stay anonymous. */}
          {!anonymous && <input type="hidden" name="show_name" value="yes" />}
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="size-[22px] accent-navy-deep"
          />
          Post anonymously
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-line pt-4">
        <span className="text-[15px] text-muted" aria-live="polite">
          Everyone will see{" "}
          <strong className="text-navy-deep">{anonymous ? "Anonymous" : displayName}</strong>
        </span>
        <button disabled={pending} className="sticker btn">
          {pending ? "Posting…" : "Post question"}
        </button>
      </div>
      {state && (
        <p role="alert" className="font-bold text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}

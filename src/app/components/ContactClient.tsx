"use client";

import { ArrowRightIcon, ChatBubbleLeftEllipsisIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import type { Content } from "@/lib/types";
import styles from "./ContactClient.module.css";

type Status = "idle" | "sending" | "success" | "error" | "incomplete";

const topics = ["Job opportunity", "Project inquiry", "Something else"];
const FORMSPREE_ENDPOINT = "https://formspree.io/f/xpqvyjoy";
const fieldClass = "w-full min-w-0 rounded-[4px] border border-border-strong bg-bg px-3 py-2 text-base text-text outline-none focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent/30";
const labelClass = "grid min-w-0 gap-1.5 text-sm font-semibold";

export default function ContactClient({ content }: { content: Content }) {
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;

    const formData = new FormData(event.currentTarget);
    for (const field of ["name", "email", "message"]) {
      const value = String(formData.get(field) ?? "").trim();
      if (!value) {
        setStatus("incomplete");
        return;
      }
      formData.set(field, value);
    }
    if (!formData.get("topic")) formData.delete("topic");
    setStatus("sending");

    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: formData,
      });
      setStatus(response.ok ? "success" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <button type="button" popoverTarget="contact-chat" aria-label="Contact chat" title="Contact chat"
        className={`${styles.launcher} relative flex size-14 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[var(--shadow-float)] transition-colors hover:brightness-110`}>
        <ChatBubbleLeftEllipsisIcon aria-hidden="true" className="size-6" />
      </button>
      <section id="contact-chat" popover="auto" role="dialog" aria-labelledby="contact-chat-title"
        className="fixed inset-auto bottom-[calc(max(1rem,env(safe-area-inset-bottom))+8rem)] right-[max(1rem,env(safe-area-inset-right))] m-0 max-h-[min(36rem,calc(100dvh-10rem-env(safe-area-inset-bottom)))] w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-[6px] border border-border-strong bg-panel-a text-text shadow-[var(--shadow-float)] open:flex sm:bottom-[9.5rem] sm:right-6 sm:max-h-[min(36rem,calc(100dvh-11rem))]">
          <div className="flex shrink-0 items-center gap-2.5 border-b border-border py-1.5 pl-4 pr-1.5">
            <ChatBubbleLeftEllipsisIcon aria-hidden="true" className="size-5 text-text" />
            <h2 id="contact-chat-title" className="text-base font-semibold">Send a message</h2>
            <button type="button" popoverTarget="contact-chat" popoverTargetAction="hide" aria-label="Close contact chat"
              className="ml-auto flex size-11 items-center justify-center rounded-[5px] text-muted hover:bg-surface-soft hover:text-text">
              <XMarkIcon aria-hidden="true" className="size-5" />
            </button>
          </div>
          <div className="grid min-h-0 gap-3 overflow-y-auto overscroll-contain p-4 sm:p-5">
            <div role="status" className={status === "success" ? "py-6 text-base leading-relaxed" : "sr-only"}>
              {status === "sending" && content["contact.sending_label"]}
              {status === "success" && (
                <>
                  <p className="text-xl font-semibold text-text">{content["contact.success_title"]}</p>
                  <p className="mt-1 text-muted">{content["contact.success_body"]}</p>
                </>
              )}
            </div>
            {status !== "success" && (
              <form action={FORMSPREE_ENDPOINT} method="post" onSubmit={handleSubmit}>
                <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                <fieldset disabled={status === "sending"} className="grid min-w-0 gap-3">
                  <div className="grid gap-3 min-[380px]:grid-cols-2">
                    <label className={labelClass}>
                      {content["contact.label_name"]}
                      <input autoComplete="name" name="name" required className={fieldClass} />
                    </label>
                    <label className={labelClass}>
                      {content["contact.label_email"]}
                      <input autoComplete="email" name="email" type="email" required className={fieldClass} />
                    </label>
                  </div>
                  <label className={labelClass}>
                    <span>Topic <span className="font-mono text-xs font-normal text-dim">optional</span></span>
                    <select name="topic" className={`${fieldClass} [color-scheme:var(--control-color-scheme)]`}>
                      <option value="">Choose a topic</option>
                      {topics.map((topic) => <option key={topic}>{topic}</option>)}
                    </select>
                  </label>
                  <label className={labelClass}>
                    {content["contact.label_message"]}
                    <textarea name="message" rows={4} required className={`${fieldClass} resize-y`} />
                  </label>
                  <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] bg-accent px-4 py-2 text-[15px] font-semibold text-accent-ink transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60">
                    {status === "sending" ? content["contact.sending_label"] : content["contact.submit_label"]}
                    {status !== "sending" && <ArrowRightIcon aria-hidden="true" className="size-4" />}
                  </button>
                  {(status === "error" || status === "incomplete") && (
                    <p role="alert" className="text-sm font-medium text-danger">
                      {status === "incomplete" ? "Enter your name, email, and message." : content["contact.error_message"]}
                    </p>
                  )}
                </fieldset>
              </form>
            )}
          </div>
      </section>
    </>
  );
}

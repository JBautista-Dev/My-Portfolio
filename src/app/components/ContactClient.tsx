"use client";

import { ArrowRightIcon, ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { useReveal } from "./useReveal";
import type { Content, LinkItem } from "@/lib/types";

type Status = "idle" | "sending" | "success" | "error";
type Step = "topic" | "message" | "reply";

const topics = ["Job opportunity", "Project inquiry", "Something else"] as const;
const FORMSPREE_ENDPOINT = "https://formspree.io/f/xpqvyjoy";
const bubbleClass = "w-fit max-w-full rounded-2xl rounded-bl-sm border border-border-soft bg-panel-b px-4 py-3 text-sm leading-relaxed text-text sm:max-w-[85%]";
const answerClass = "ml-auto w-fit max-w-full rounded-2xl rounded-br-sm border border-border-soft bg-surface-soft px-4 py-3 text-sm leading-relaxed text-text [overflow-wrap:anywhere] sm:max-w-[85%]";
const fieldClass = "w-full min-w-0 rounded-lg border border-border-strong bg-bg px-3 py-2.5 text-base text-text outline-none focus-visible:border-accent-text";
const buttonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold";
const primaryClass = `${buttonClass} bg-accent text-accent-ink transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60`;

function focusField(field: HTMLElement | null) {
  field?.focus();
}

export default function ContactClient({ content, socialLinks }: { content: Content; socialLinks: LinkItem[] }) {
  const { ref, visible } = useReveal<HTMLDivElement>();
  const [step, setStep] = useState<Step>("topic");
  const [topic, setTopic] = useState<(typeof topics)[number] | "">("");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const directEmail = content["contact.email"];

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending" || !topic || !message.trim()) return;
    if (step === "message") {
      setStep("reply");
      return;
    }
    if (step !== "reply" || !name.trim()) return;

    const formData = new FormData(event.currentTarget);
    formData.set("topic", topic);
    formData.set("message", message.trim());
    formData.set("name", name.trim());
    formData.set("email", email.trim());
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

  function goBack() {
    setStatus("idle");
    setStep(step === "reply" ? "message" : "topic");
  }

  return (
    <section id="contact" aria-labelledby="contact-title" className="px-4 pb-12 pt-20 sm:px-6 sm:pb-16 sm:pt-24">
      <div ref={ref} className={`reveal ${visible ? "is-visible" : ""} mx-auto grid max-w-[1240px] gap-8 rounded-2xl border border-border-soft bg-[var(--surface)] px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start lg:gap-12 lg:p-14`}>
        <div>
          <h2 id="contact-title" className="font-grotesk text-[clamp(2.2rem,5vw,4rem)] font-bold leading-tight tracking-[-0.02em]">
            {content["contact.heading_prefix"]} <span className="text-accent-text">{content["contact.heading_accent"]}</span>
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted sm:text-lg">{content["contact.intro"]}</p>
          {(directEmail || socialLinks.length > 0) && (
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1">
              {directEmail && (
                <a href={`mailto:${directEmail}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-text underline-offset-4 hover:underline">Email me directly</a>
              )}
              {socialLinks.map((link) => (
                <a key={`${link.label}:${link.href}`} href={link.href} target="_blank" rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center text-sm font-medium text-muted underline-offset-4 hover:text-text hover:underline">
                  {link.label}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 overflow-hidden rounded-2xl border border-border-strong bg-bg">
          <div className="flex items-center gap-3 border-b border-border-soft px-4 py-3 sm:px-5">
            <ChatBubbleLeftEllipsisIcon aria-hidden="true" className="size-6 text-accent-text" />
            <h3 className="font-grotesk font-bold">Send a message</h3>
          </div>
          <div className="grid gap-3 p-4 sm:p-5">
            <p className={bubbleClass}>What brings you here?</p>
            {step !== "topic" && <p className={answerClass}>{topic}</p>}
            {step !== "topic" && <p className={bubbleClass}>Tell me a little about what you have in mind.</p>}
            {step === "reply" && (
              <>
                <p className={`${answerClass} whitespace-pre-wrap`}>{message.trim()}</p>
                <p className={bubbleClass}>Where can I reply?</p>
              </>
            )}
            <div role="status" className={status === "success" ? bubbleClass : "sr-only"}>
              {status === "sending" && content["contact.sending_label"]}
              {status === "success" && (
                <>
                  <p className="font-semibold text-accent-text">{content["contact.success_title"]}</p>
                  <p className="mt-1 text-muted">{content["contact.success_body"]}</p>
                </>
              )}
            </div>
            {status !== "success" && (
              <form action={FORMSPREE_ENDPOINT} method="post" onSubmit={handleSubmit}>
                <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                <fieldset disabled={status === "sending"} className="grid min-w-0 gap-3">
                  {step === "topic" && (
                    <div className="flex flex-wrap gap-2">
                      {topics.map((option) => (
                        <button key={option} type="button" ref={option === topic ? focusField : undefined} onClick={() => { setTopic(option); setStep("message"); }}
                          className={`${buttonClass} border border-border-strong text-accent-text hover:bg-surface-soft`}>
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                  {step === "message" && (
                    <label className="grid gap-1.5 text-sm font-medium">
                      {content["contact.label_message"]}
                      <textarea ref={focusField} name="message" rows={4} required value={message}
                        onChange={(event) => setMessage(event.target.value)} className={`${fieldClass} resize-y`} />
                    </label>
                  )}
                  {step === "reply" && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                        {content["contact.label_name"]}
                        <input ref={focusField} autoComplete="name" name="name" required value={name}
                          onChange={(event) => setName(event.target.value)} className={fieldClass} />
                      </label>
                      <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                        {content["contact.label_email"]}
                        <input autoComplete="email" name="email" type="email" required value={email}
                          onChange={(event) => setEmail(event.target.value)} className={fieldClass} />
                      </label>
                    </div>
                  )}
                  {step !== "topic" && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button type="button" onClick={goBack} className={`${buttonClass} text-muted hover:bg-surface-soft hover:text-text`}>Back</button>
                      <button type="submit" disabled={step === "message" ? !message.trim() : !name.trim() || !email.trim()} className={primaryClass}>
                        {step === "message" ? "Continue" : status === "sending" ? content["contact.sending_label"] : content["contact.submit_label"]}
                        {status !== "sending" && <ArrowRightIcon aria-hidden="true" className="size-4" />}
                      </button>
                    </div>
                  )}
                  {status === "error" && <p role="alert" className="text-sm font-medium text-text">{content["contact.error_message"]}</p>}
                </fieldset>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

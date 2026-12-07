"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Bars3Icon, ChevronDownIcon, ChevronUpIcon } from "@heroicons/react/24/outline";
import { reorderProjects } from "./actions";

export type ProjectListItem = { id: number; title: string; published: boolean };

const iconButtonClass = "inline-flex size-11 items-center justify-center rounded-[5px] text-muted hover:bg-surface-soft hover:text-text disabled:cursor-not-allowed disabled:opacity-35 sm:size-8";

export default function ProjectOrderList({ projects }: { projects: ProjectListItem[] }) {
  const [items, setItems] = useState(projects);
  const [dragging, setDragging] = useState<number | null>(null);
  const [status, setStatus] = useState<{ saved?: boolean; error?: string }>({});
  const [saving, startSaving] = useTransition();
  const orderBeforeDrag = useRef(items);

  function save(next: ProjectListItem[], previous = items) {
    setItems(next);
    setStatus({});
    startSaving(async () => {
      const result = await reorderProjects(next.map((project) => project.id));
      if (result.error) setItems(previous);
      setStatus(result.error ? result : { saved: true });
    });
  }

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= items.length) return;
    const next = [...items];
    const [project] = next.splice(from, 1);
    next.splice(to, 0, project);
    return next;
  }

  function moveAndSave(from: number, to: number) {
    const next = move(from, to);
    if (next) save(next);
  }

  return (
    <>
      <ul className="divide-y divide-border" aria-busy={saving}>
        {items.map((project, index) => (
          <li
            key={project.id}
            draggable={!saving}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move";
              orderBeforeDrag.current = items;
              setDragging(index);
            }}
            onDragOver={(event) => {
              if (dragging === null) return;
              event.preventDefault();
              const next = move(dragging, index);
              if (next) {
                setItems(next);
                setDragging(index);
              }
            }}
            onDrop={(event) => event.preventDefault()}
            onDragEnd={() => {
              setDragging(null);
              const previous = orderBeforeDrag.current;
              if (items.some((item, position) => item.id !== previous[position].id)) save(items, previous);
            }}
            className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 pl-2 pr-5 sm:pl-3 sm:pr-7 ${dragging === index ? "bg-surface-soft opacity-60" : ""}`}
          >
            <span aria-hidden="true" title="Drag to reorder" className="flex size-8 cursor-grab items-center justify-center text-dim active:cursor-grabbing">
              <Bars3Icon className="size-4" />
            </span>
            <Link href={`/admin/projects/${project.id}`} prefetch={false} draggable={false} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-4 hover:text-accent-text focus-visible:outline-offset-2">
              <span className="break-words font-semibold">{project.title}</span>
              <span className={`text-sm ${project.published ? "text-accent-text" : "text-muted"}`}>{project.published ? "Published" : "Hidden"}</span>
            </Link>
            <span className="flex">
              <button type="button" className={iconButtonClass} disabled={saving || index === 0} aria-label={`Move ${project.title} up`} onClick={() => moveAndSave(index, index - 1)}>
                <ChevronUpIcon aria-hidden="true" className="size-4" />
              </button>
              <button type="button" className={iconButtonClass} disabled={saving || index === items.length - 1} aria-label={`Move ${project.title} down`} onClick={() => moveAndSave(index, index + 1)}>
                <ChevronDownIcon aria-hidden="true" className="size-4" />
              </button>
            </span>
          </li>
        ))}
      </ul>
      <p role="status" className="min-h-5 px-5 pb-3 pt-2 text-sm sm:px-7">
        {saving ? <span className="text-muted">Saving order…</span>
          : status.error ? <span className="text-danger">{status.error}</span>
          : status.saved ? <span className="font-medium text-accent-text">Order saved.</span>
          : <span className="text-muted">Drag projects or use the arrows. The portfolio shows them in this order.</span>}
      </p>
    </>
  );
}

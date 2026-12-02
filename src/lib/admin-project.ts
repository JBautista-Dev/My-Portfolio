import type { Project } from "./types";

export type AdminProject = Project & {
  id: number;
  published: boolean;
  sort_order: number;
  updated_at: string;
};

export const projectLimits = { title: 140, description: 5000, url: 2048, linkLabel: 100, tags: 350 };

export function isProjectId(id: string) {
  return /^[1-9][0-9]*$/.test(id) && Number.isSafeInteger(Number(id));
}

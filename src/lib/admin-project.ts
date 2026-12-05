import type { Project } from "./types";

export type AdminProject = Project & {
  id: number;
  published: boolean;
  sort_order: number;
  updated_at: string;
};

export const projectLimits = { title: 140, description: 5000, url: 2048, linkLabel: 100, tags: 350 };

export function isMissingProjectImageSetting(error: { code: string; message: string } | null, field: "image_fit" | "image_position") {
  return Boolean(error && ["42703", "PGRST204"].includes(error.code) && error.message.includes(field));
}

export function isProjectId(id: string) {
  return /^[1-9][0-9]*$/.test(id) && Number.isSafeInteger(Number(id));
}

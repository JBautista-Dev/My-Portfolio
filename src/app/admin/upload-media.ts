export async function uploadMedia(image: File) {
  const form = new FormData();
  form.set("image", image);
  const response = await fetch("/admin/media", { method: "POST", body: form });
  const result: { url?: string; error?: string } | null = await response.json().catch(() => null);
  if (!response.ok || !result?.url) throw new Error(result?.error || "The image could not be uploaded. Try again.");
  return result.url;
}

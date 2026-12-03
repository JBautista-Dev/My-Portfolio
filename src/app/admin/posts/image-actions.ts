"use server";

import { getBlogAdmin } from "@/lib/admin-auth";
import { blogImagePromptLimit } from "@/lib/blog-post";

// Leave room in the function response for the action envelope around the base64 image.
const maxPreviewLength = 4 * 1024 * 1024;

type ImageResponse = {
  data?: { b64_json?: string }[];
  usage?: { input_tokens: number; output_tokens: number; output_tokens_details?: { image_tokens: number } };
};

export async function generateArticleImage(description: string) {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return { error: "Sign in as a blog admin to generate an image." };
  if (typeof description !== "string" || !description.trim() || description.length > blogImagePromptLimit) {
    return { error: "Enter an image prompt up to 1,000 characters." };
  }
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return { error: "Set OPENAI_API_KEY on the server to generate images." };

  let costUsd: number | null | undefined;
  try {
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(95_000),
      cache: "no-store",
      body: JSON.stringify({
        model: "gpt-image-2.6-flare",
        prompt: `Create one visual for a blog article. Follow this brief:\n${description.trim()}`,
        n: 1,
        size: "1536x1024",
        quality: "medium",
        output_format: "webp",
        output_compression: 85,
      }),
    });
    if (!response.ok) {
      console.error("OpenAI blog image request failed:", response.status, response.headers.get("x-request-id"));
      return { error: "OpenAI could not generate the image. Check that your API project has image access or try again." };
    }

    const result: ImageResponse = await response.json();
    const input = result.usage?.input_tokens;
    const output = result.usage?.output_tokens_details?.image_tokens ?? result.usage?.output_tokens;
    // Standard GPT-Image-2.6 Flare rates for text input and image output.
    costUsd = typeof input === "number" && typeof output === "number"
      && Number.isSafeInteger(input) && input >= 0 && Number.isSafeInteger(output) && output >= 0
      ? (input * 5 + output * 30) / 1_000_000 : null;
    const encoded = result.data?.[0]?.b64_json;
    if (!encoded) return { error: "OpenAI did not return an image. Try a different prompt.", costUsd };
    if (encoded.length > maxPreviewLength) return { error: "The generated image is too large to preview. Try a simpler image prompt.", costUsd };

    return { preview: `data:image/webp;base64,${encoded}`, costUsd };
  } catch (error) {
    console.error("OpenAI blog image request could not be completed:", error instanceof Error ? error.name : "Unknown error");
    return { error: "The image request could not be completed. Try again.", costUsd };
  }
}

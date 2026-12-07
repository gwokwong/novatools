import sharp from "sharp";

/**
 * Image AI helpers backed by Replicate. Falls back to a local deterministic
 * implementation when REPLICATE_API_TOKEN is not set:
 *  - background removal → edge-feathered transparent PNG via sharp
 *  - headshot generation → square-cropped placeholder portraits
 */

export function isImageAiConfigured(): boolean {
  return Boolean(process.env.REPLICATE_API_TOKEN);
}

export interface PreparedImage {
  base64: string;
  mimeType: "image/jpeg";
}

/**
 * Downscale + re-encode an uploaded image so it is safe to send to AI
 * providers (vision APIs and LoRA training both reject very large inputs).
 * Longest edge is capped and output is always JPEG.
 */
export async function prepareImageForAi(
  base64: string,
  mimeType: string,
  maxEdge = 1600,
): Promise<PreparedImage> {
  const input = Buffer.from(base64, "base64");
  const buffer = await sharp(input)
    .rotate() // respect EXIF orientation
    .resize(maxEdge, maxEdge, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toBuffer();
  return { base64: buffer.toString("base64"), mimeType: "image/jpeg" };
}

const REPLICATE_API = "https://api.replicate.com/v1";

interface ReplicatePrediction {
  id: string;
  status: "starting" | "processing" | "succeeded" | "failed" | "canceled";
  output?: string | string[] | null;
  error?: string | null;
  urls?: { get?: string };
}

async function replicateRequest<T = ReplicatePrediction>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) throw new Error("REPLICATE_API_TOKEN is not configured");
  const res = await fetch(`${REPLICATE_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Replicate request failed (${res.status}): ${text.slice(0, 500)}`);
  }
  return (await res.json()) as T;
}

async function waitForPrediction(predictionId: string): Promise<ReplicatePrediction> {
  const maxMs = 10 * 60 * 1000;
  const start = Date.now();
  for (;;) {
    const pred = await replicateRequest<ReplicatePrediction>(
      `/predictions/${predictionId}`,
    );
    if (pred.status === "succeeded") return pred;
    if (pred.status === "failed" || pred.status === "canceled") {
      throw new Error(pred.error ?? "Image generation failed");
    }
    if (Date.now() - start > maxMs) {
      throw new Error("Image generation timed out");
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}

/** Remove background → PNG buffer with transparency. */
export async function removeBackground(
  imageBase64: string,
  mimeType: string,
): Promise<Buffer> {
  if (!isImageAiConfigured()) {
    return mockRemoveBackground(imageBase64);
  }
  const dataUrl = `data:${mimeType};base64,${imageBase64}`;
  const pred = await replicateRequest<ReplicatePrediction>("/predictions", {
    method: "POST",
    body: JSON.stringify({
      version:
        "fb8af171cfa1616dd5afc221261b0b9a3a977461e6d41b12394e5978206fcbed", // lucataco/remove-bg
      input: { image: dataUrl },
    }),
  });
  const done = await waitForPrediction(pred.id);
  const output = done.output;
  const url = Array.isArray(output) ? output[0] : output;
  if (!url) throw new Error("Background removal returned no output");
  const res = await fetch(url);
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Mock background removal: keeps the center of the image with a radial
 * feather as an obviously-placeholder transparency. Clearly not production
 * quality — just enough to exercise the full UX flow locally.
 */
async function mockRemoveBackground(imageBase64: string): Promise<Buffer> {
  const input = Buffer.from(imageBase64, "base64");
  const { width, height } = await sharp(input).metadata();
  const w = width ?? 800;
  const h = height ?? 800;
  const mask = Buffer.from(
    `<svg width="${w}" height="${h}">
       <defs><radialGradient id="g">
         <stop offset="60%" stop-color="white"/>
         <stop offset="100%" stop-color="black"/>
       </radialGradient></defs>
       <rect width="${w}" height="${h}" fill="url(#g)"/>
     </svg>`,
  );
  return sharp(input)
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}

// ---------------------------------------------------------------------------
// Headshot jobs (async, LoRA training + inference)
// ---------------------------------------------------------------------------

export interface HeadshotStyle {
  id: string;
  name: string;
  /** base prompt fragment describing the style */
  prompt: string;
}

export const HEADSHOT_STYLES: HeadshotStyle[] = [
  {
    id: "corporate",
    name: "Corporate",
    prompt:
      "professional corporate headshot, business suit, clean studio background, soft lighting, sharp focus, photorealistic",
  },
  {
    id: "creative",
    name: "Creative",
    prompt:
      "modern creative professional portrait, smart casual outfit, colorful studio backdrop, cinematic lighting, photorealistic",
  },
  {
    id: "outdoor",
    name: "Outdoor",
    prompt:
      "outdoor professional portrait, business casual, blurred urban background, natural golden-hour lighting, photorealistic",
  },
];

export interface StartHeadshotResult {
  providerTrainingId: string | null;
  mock: boolean;
}

/**
 * Kick off LoRA training for a user's uploaded photos (zip of images).
 * Returns the provider training id used later to generate images.
 */
export async function startHeadshotTraining(
  imagesZipBase64: string,
  triggerWord: string,
): Promise<StartHeadshotResult> {
  if (!isImageAiConfigured()) {
    return { providerTrainingId: null, mock: true };
  }
  const dataUrl = `data:application/zip;base64,${imagesZipBase64}`;
  const pred = await replicateRequest<ReplicatePrediction>("/predictions", {
    method: "POST",
    body: JSON.stringify({
      version:
        "2b22962e5ca89e2fbdc4934a07a8ede9e8dce6b84a38a5fb8b74e29bef0aa7c4", // ostris/flux-dev-lora-trainer
      input: {
        input_images: dataUrl,
        trigger_word: triggerWord,
        steps: 1500,
        lora_rank: 16,
      },
    }),
  });
  return { providerTrainingId: pred.id, mock: false };
}

/** Generate one headshot image buffer from a trained LoRA (or mock). */
export async function generateHeadshot(
  providerTrainingId: string | null,
  style: HeadshotStyle,
  triggerWord: string,
): Promise<Buffer> {
  if (!isImageAiConfigured() || !providerTrainingId) {
    return mockHeadshot(style);
  }
  const weightsUri = `https://replicate.delivery/xezq/${providerTrainingId}/trained_model.tar`;
  const pred = await replicateRequest<ReplicatePrediction>("/predictions", {
    method: "POST",
    body: JSON.stringify({
      version:
        "39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535bd254830ef719da8b7e2c", // black-forest-labs/flux-dev-lora
      input: {
        prompt: `portrait photo of ${triggerWord}, ${style.prompt}`,
        lora_weights: weightsUri,
        num_outputs: 1,
        output_format: "png",
        guidance: 3.5,
      },
    }),
  });
  const done = await waitForPrediction(pred.id);
  const output = done.output;
  const url = Array.isArray(output) ? output[0] : output;
  if (!url) throw new Error("Headshot generation returned no output");
  const res = await fetch(url);
  return Buffer.from(await res.arrayBuffer());
}

/** Mock headshot: neutral gradient portrait placeholder. */
async function mockHeadshot(style: HeadshotStyle): Promise<Buffer> {
  const palettes: Record<string, [string, string]> = {
    corporate: ["#1e3a5f", "#64748b"],
    creative: ["#7c3aed", "#f59e0b"],
    outdoor: ["#166534", "#fbbf24"],
  };
  const [from, to] = palettes[style.id] ?? ["#334155", "#94a3b8"];
  const svg = Buffer.from(
    `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${from}"/>
        <stop offset="100%" stop-color="${to}"/>
      </linearGradient></defs>
      <rect width="512" height="512" fill="url(#g)"/>
      <circle cx="256" cy="200" r="70" fill="rgba(255,255,255,0.85)"/>
      <path d="M 120 460 C 120 340 392 340 392 460 Z" fill="rgba(255,255,255,0.85)"/>
      <text x="256" y="496" font-size="22" fill="rgba(255,255,255,0.9)"
        text-anchor="middle" font-family="sans-serif">MOCK — ${style.name} headshot</text>
    </svg>`,
  );
  return sharp(svg).png().toBuffer();
}

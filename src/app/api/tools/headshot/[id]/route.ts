import sharp from "sharp";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { generationJobs } from "@/lib/db/schema";
import { grantCredits, type LedgerEntryView } from "@/lib/credits";
import { ApiError, handleApi, requireSession } from "@/lib/api";
import {
  HEADSHOT_STYLES,
  generateHeadshot,
  isImageAiConfigured,
} from "@/lib/ai/image";
import { saveFile } from "@/lib/storage";

export const maxDuration = 120;

/** How many images to generate per poll (keeps requests under timeout). */
const IMAGES_PER_POLL = 2;

const VARIATIONS = [
  "front-facing, confident smile",
  "slightly angled pose, subtle smile",
  "arms crossed, confident expression",
  "leaning slightly, relaxed friendly look",
  "three-quarter view, approachable expression",
  "straight-on, neutral professional expression",
  "smiling warmly, head tilted slightly",
  "classic executive pose, strong presence",
];

interface JobParams {
  style: string;
  gender: string;
  triggerWord: string;
  mock: boolean;
  total: number;
  generated: number;
}

interface ReplicateStatus {
  id: string;
  status: "starting" | "processing" | "succeeded" | "failed" | "canceled";
  output?: string | string[] | null;
  error?: string | null;
}

async function fetchProviderStatus(predictionId: string): Promise<ReplicateStatus | null> {
  if (!isImageAiConfigured()) return null;
  const res = await fetch(`https://api.replicate.com/v1/predictions/${predictionId}`, {
    headers: { Authorization: `Bearer ${process.env.REPLICATE_API_TOKEN}` },
  });
  if (!res.ok) return null;
  return (await res.json()) as ReplicateStatus;
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const session = await requireSession();
    const { id } = await ctx.params;

    const job = db
      .select()
      .from(generationJobs)
      .where(
        and(eq(generationJobs.id, id), eq(generationJobs.userId, session.userId)),
      )
      .get();
    if (!job) throw new ApiError(404, "Job not found");

    if (job.status === "succeeded" || job.status === "failed") {
      return { job: serializeJob(job) };
    }

    const params = JSON.parse(job.params ?? "{}") as JobParams;
    const style = HEADSHOT_STYLES.find((s) => s.id === params.style);
    if (!style) throw new Error("Unknown style in job params");

    // 1. Poll training progress
    if (job.status === "training" && job.providerJobId) {
      const status = await fetchProviderStatus(job.providerJobId);
      if (status?.status === "failed" || status?.status === "canceled") {
        const message = status.error ?? "Training failed";
        refundHeadshot(session.userId, job, message);
        db.update(generationJobs)
          .set({ status: "failed", error: message, updatedAt: new Date().toISOString() })
          .where(eq(generationJobs.id, job.id))
          .run();
        return { job: serializeJob({ ...job, status: "failed", error: message }) };
      }
      if (status?.status === "succeeded") {
        db.update(generationJobs)
          .set({ status: "generating", updatedAt: new Date().toISOString() })
          .where(eq(generationJobs.id, job.id))
          .run();
        return { job: serializeJob({ ...job, status: "generating" }) };
      }
      // still training
      return { job: serializeJob(job) };
    }

    // 2. Generate up to IMAGES_PER_POLL images per poll.
    // Atomically claim the next N slots first so concurrent polls (multiple
    // tabs) never generate the same image twice.
    if (job.status === "generating") {
      const files: string[] = JSON.parse(job.resultFiles ?? "[]") as string[];
      const target = params.total;

      const claim = db.transaction((tx) => {
        const current = tx
          .select()
          .from(generationJobs)
          .where(eq(generationJobs.id, job.id))
          .get();
        if (!current || current.status !== "generating") return null;
        const currentParams = JSON.parse(current.params ?? "{}") as JobParams;
        if (currentParams.generated !== params.generated) return null; // advanced elsewhere
        const upTo = Math.min(currentParams.generated + IMAGES_PER_POLL, target);
        const nextParams = { ...currentParams, generated: upTo };
        tx.update(generationJobs)
          .set({
            params: JSON.stringify(nextParams),
            updatedAt: new Date().toISOString(),
          })
          .where(eq(generationJobs.id, job.id))
          .run();
        return { from: currentParams.generated, to: upTo };
      });

      if (!claim || claim.from >= claim.to) {
        // Another poll owns the current slots — just report state.
        const fresh = db
          .select()
          .from(generationJobs)
          .where(eq(generationJobs.id, job.id))
          .get();
        return { job: serializeJob(fresh ?? job) };
      }

      let generated = claim.from;
      try {
        for (; generated < claim.to; generated++) {
          const variation = VARIATIONS[generated % VARIATIONS.length];
          const buffer = await generateHeadshot(
            job.providerJobId,
            { ...style, prompt: `${style.prompt}, ${variation}` },
            params.triggerWord,
          );
          const png = await sharp(buffer).png().toBuffer();
          const saved = await saveFile(
            session.userId,
            png,
            "image/png",
            "result:headshot",
          );
          files.push(`/api/files/${saved.id}`);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Generation failed";
        // only refund the full pack if nothing was produced
        if (files.length === 0) {
          refundHeadshot(session.userId, job, message);
          db.update(generationJobs)
            .set({
              status: "failed",
              error: message,
              updatedAt: new Date().toISOString(),
            })
            .where(eq(generationJobs.id, job.id))
            .run();
          return { job: serializeJob({ ...job, status: "failed", error: message }) };
        }
        // partial results: mark succeeded with what we have
        db.update(generationJobs)
          .set({
            status: "succeeded",
            resultFiles: JSON.stringify(files),
            params: JSON.stringify({ ...params, generated }),
            error: `partial: ${message}`,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(generationJobs.id, job.id))
          .run();
        return {
          job: serializeJob({ ...job, status: "succeeded", resultFiles: JSON.stringify(files) }),
        };
      }

      const done = generated >= target;
      db.update(generationJobs)
        .set({
          status: done ? "succeeded" : "generating",
          resultFiles: JSON.stringify(files),
          params: JSON.stringify({ ...params, generated }),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(generationJobs.id, job.id))
        .run();

      return {
        job: serializeJob({
          ...job,
          status: done ? "succeeded" : "generating",
          resultFiles: JSON.stringify(files),
        }),
        progress: { generated, total: target },
      };
    }

    return { job: serializeJob(job) };
  });
}

/** Refund a headshot job's credits, idempotent per job. */
function refundHeadshot(
  userId: string,
  job: typeof generationJobs.$inferSelect,
  note: string,
): LedgerEntryView {
  const params = JSON.parse(job.params ?? "{}") as { spendId?: string };
  const refKey = params.spendId
    ? `refund:${params.spendId}`
    : `refund:job:${job.id}`;
  const { entry } = grantCredits(userId, job.creditsCharged, "refund", refKey, {
    jobId: job.id,
    note,
  });
  return entry;
}

function serializeJob(job: typeof generationJobs.$inferSelect) {
  return {
    id: job.id,
    status: job.status,
    images: JSON.parse(job.resultFiles ?? "[]") as string[],
    error: job.error,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}

import JSZip from "jszip";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { generationJobs } from "@/lib/db/schema";
import { getBalance, refundCredits, spendCredits } from "@/lib/credits";
import { handleApi, requireSession } from "@/lib/api";
import { newId } from "@/lib/auth";
import { TOOL_COSTS } from "@/lib/pricing";
import { prepareImageForAi, startHeadshotTraining } from "@/lib/ai/image";

export const maxDuration = 60;

const createSchema = z.object({
  images: z
    .array(
      z.object({
        base64: z.string().min(100).max(12 * 1024 * 1024),
        mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
      }),
    )
    .min(4)
    .max(12),
  style: z.enum(["corporate", "creative", "outdoor"]),
  gender: z.enum(["auto", "woman", "man"]).optional().default("auto"),
});

export async function POST(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    const body = createSchema.parse(await req.json());

    const cost = TOOL_COSTS.headshot;
    const spend = spendCredits(session.userId, cost, "headshot", {
      images: body.images.length,
      style: body.style,
    });

    const jobId = newId();
    const triggerWord = `p${jobId.replaceAll("-", "").slice(0, 10)}`;

    // Downscale each training photo before packing — trainers reject huge
    // inputs and 12 × 10 MB uploads would blow the memory budget.
    const zip = new JSZip();
    for (const [i, img] of body.images.entries()) {
      const prepared = await prepareImageForAi(img.base64, img.mimeType, 1024);
      zip.file(`img_${i}.jpg`, prepared.base64, { base64: true });
    }
    const zipBuffer = await zip.generateAsync({ type: "base64" });

    try {
      const { providerTrainingId, mock } = await startHeadshotTraining(
        zipBuffer,
        triggerWord,
      );
      db.insert(generationJobs)
        .values({
          id: jobId,
          userId: session.userId,
          tool: "headshot",
          status: mock ? "generating" : "training",
          providerJobId: providerTrainingId,
          creditsCharged: cost,
          params: JSON.stringify({
            style: body.style,
            gender: body.gender,
            triggerWord,
            mock,
            total: 8,
            generated: 0,
            spendId: spend.id, // ledger ref for exact refunds
          }),
        })
        .run();

      return {
        jobId,
        status: mock ? "generating" : "training",
        creditsSpent: cost,
        balance: getBalance(session.userId),
      };
    } catch (err) {
      refundCredits(session.userId, spend, "headshot training failed to start");
      throw err;
    }
  });
}

/** List the user's headshot jobs. */
export async function GET() {
  return handleApi(async () => {
    const session = await requireSession();
    const jobs = db
      .select({
        id: generationJobs.id,
        status: generationJobs.status,
        params: generationJobs.params,
        resultFiles: generationJobs.resultFiles,
        error: generationJobs.error,
        createdAt: generationJobs.createdAt,
        updatedAt: generationJobs.updatedAt,
      })
      .from(generationJobs)
      .where(eq(generationJobs.userId, session.userId))
      .all();
    return { jobs };
  });
}

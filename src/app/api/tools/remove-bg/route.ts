import { z } from "zod";
import { handleApi, requireSession } from "@/lib/api";
import { getBalance, refundCredits, spendCredits } from "@/lib/credits";
import { toolCost } from "@/lib/pricing";
import { isImageAiConfigured, removeBackground } from "@/lib/ai/image";
import { saveFile } from "@/lib/storage";

const bodySchema = z.object({
  imageBase64: z.string().min(50).max(15 * 1024 * 1024), // raw base64, no data: prefix
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
});

export async function POST(req: Request) {
  return handleApi(async () => {
    const session = await requireSession();
    const body = bodySchema.parse(await req.json());

    const cost = toolCost("remove-bg", { images: 1 });
    const spend = spendCredits(session.userId, cost, "remove-bg", {
      bytes: body.imageBase64.length,
    });

    try {
      const pngBuffer = await removeBackground(body.imageBase64, body.mimeType);
      const saved = await saveFile(
        session.userId,
        pngBuffer,
        "image/png",
        "result:remove-bg",
      );
      return {
        fileId: saved.id,
        imageUrl: `/api/files/${saved.id}`,
        creditsSpent: cost,
        balance: getBalance(session.userId),
        mock: !isImageAiConfigured(),
      };
    } catch (err) {
      refundCredits(session.userId, spend, "remove-bg failed");
      throw err;
    }
  });
}

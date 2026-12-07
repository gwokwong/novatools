import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getFileRecord, readFile } from "@/lib/storage";
import { ApiError, handleApi } from "@/lib/api";

/** Serve a stored file to its owner (images generated/uploaded by the user). */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  return handleApi(async () => {
    const session = await getSession();
    if (!session) throw new ApiError(401, "Authentication required");
    const { id } = await ctx.params;
    const record = await getFileRecord(session.userId, id);
    if (!record) throw new ApiError(404, "File not found");
    const buffer = await readFile(record.storagePath);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": record.mimeType,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "private, max-age=86400",
      },
    });
  });
}

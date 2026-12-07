import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { RemoveBgClient } from "@/components/tools/remove-bg-client";

export const metadata: Metadata = {
  title: "Free Background Remover — Transparent PNGs in Seconds",
  description:
    "Remove image backgrounds online with AI. Upload any product photo or portrait and download a transparent PNG. Pay per image with credits, no subscription.",
  alternates: { canonical: "/remove-background" },
};

export default function RemoveBackgroundPage() {
  return (
    <ToolPageShell
      toolName="Background Remover"
      toolHref="/remove-background"
      intro="Upload a photo and get a clean transparent PNG in seconds — perfect for product listings, thumbnails, and design work."
      costLabel="1 credit / image"
      howItWorks={[
        "Upload any PNG, JPG or WebP up to 10 MB.",
        "Our AI detects the subject and removes the background, preserving fine edges like hair and fur.",
        "Download the transparent PNG and drop it into your listing, slide, or design.",
      ]}
      faqs={[
        {
          q: "What image formats are supported?",
          a: "PNG, JPG and WebP up to 10 MB. The result is always a transparent PNG.",
        },
        {
          q: "How much does it cost?",
          a: "1 credit per image. New accounts get free credits to try it, and failed runs are refunded automatically.",
        },
        {
          q: "Is my photo stored on your servers?",
          a: "Uploaded images and results are stored privately under your account so you can download them again. You can request deletion at any time.",
        },
        {
          q: "Does it work with complex backgrounds?",
          a: "Yes — busy scenes work well. For best results, make sure the subject is clearly visible and in focus.",
        },
      ]}
    >
      <RemoveBgClient />
    </ToolPageShell>
  );
}

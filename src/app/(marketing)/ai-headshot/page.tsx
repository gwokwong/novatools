import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/tool-page-shell";
import { HeadshotClient } from "@/components/tools/headshot-client";

export const metadata: Metadata = {
  title: "AI Business Headshot Generator — From Selfies to Professional Photos",
  description:
    "Turn casual selfies into professional business headshots with AI. Perfect for LinkedIn, company about pages, press kits and speaker bios. One-time credit pack.",
  alternates: { canonical: "/ai-headshot" },
};

export default function HeadshotPage() {
  return (
    <ToolPageShell
      toolName="AI Business Headshot Generator"
      toolHref="/ai-headshot"
      intro="Upload 4-12 selfies and get a pack of 8 studio-quality professional headshots — no photographer, no studio fee."
      costLabel="100 credits / pack of 8"
      howItWorks={[
        "Upload 4-12 varied selfies — different angles and backgrounds work best.",
        "We fine-tune an AI model on your face (about 15-20 minutes).",
        "Pick a style: corporate, creative or outdoor.",
        "Receive 8 polished headshots, downloadable as PNGs. If training fails, your credits are refunded automatically.",
      ]}
      faqs={[
        {
          q: "What kind of photos should I upload?",
          a: "Clear, well-lit selfies with your face visible from different angles. No sunglasses, no heavy filters, no group photos. 6-10 photos give the best results.",
        },
        {
          q: "How long does it take?",
          a: "Training takes about 15-20 minutes, then each headshot generates in seconds. You can leave the page and come back — your job keeps running.",
        },
        {
          q: "Who owns the generated photos?",
          a: "You do. Use them anywhere: LinkedIn, resumes, company pages, press kits.",
        },
        {
          q: "What if I don't like the results?",
          a: "Results depend heavily on input photo quality. Try again with sharper, well-lit selfies. If a job fails technically, credits are refunded automatically.",
        },
      ]}
    >
      <HeadshotClient />
    </ToolPageShell>
  );
}

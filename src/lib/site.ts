export const site = {
  name: "NovaTools",
  tagline: "AI toolbox for sellers, marketers & job seekers",
  description:
    "Remove image backgrounds, check marketplace compliance, generate AI headshots, humanize AI text, write marketing copy, optimize resumes for ATS, and generate legal policies — all with simple credits.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  supportEmail: "support@novatools.example",
  /** evaluated once at module load (build time for prerendered pages) */
  foundedYear: new Date().getFullYear(),
} as const;

export type ToolKey =
  | "remove-bg"
  | "compliance"
  | "headshot"
  | "detect"
  | "humanize"
  | "copy"
  | "resume"
  | "policy";

export interface ToolMeta {
  key: ToolKey;
  name: string;
  href: string;
  icon: string; // lucide icon name, mapped in components
  description: string;
}

export const tools: ToolMeta[] = [
  {
    key: "remove-bg",
    name: "Background Remover",
    href: "/remove-background",
    icon: "scissors",
    description:
      "Remove image backgrounds in seconds. Get transparent PNGs for product photos, portraits and more.",
  },
  {
    key: "compliance",
    name: "Marketplace Image Checker",
    href: "/ecommerce-image-compliance",
    icon: "shield-check",
    description:
      "Check product photos against Amazon, Shopify, eBay and Etsy listing rules. Fix issues in one click.",
  },
  {
    key: "headshot",
    name: "AI Business Headshot",
    href: "/ai-headshot",
    icon: "camera",
    description:
      "Turn selfies into professional headshots with AI. Perfect for LinkedIn, company pages and press kits.",
  },
  {
    key: "detect",
    name: "AI Content Detector",
    href: "/ai-content-detector",
    icon: "scan-search",
    description:
      "Estimate how likely a text was written by AI, with sentence-level highlights.",
  },
  {
    key: "humanize",
    name: "AI Humanizer",
    href: "/humanize-text",
    icon: "wand-sparkles",
    description:
      "Rewrite AI-generated text so it reads like a human wrote it — same meaning, natural rhythm.",
  },
  {
    key: "copy",
    name: "Marketing Copy Generator",
    href: "/marketing-copy-generator",
    icon: "megaphone",
    description:
      "Generate Instagram captions, TikTok scripts, ad headlines, product descriptions and hashtags in one go.",
  },
  {
    key: "resume",
    name: "Resume & ATS Optimizer",
    href: "/resume-optimizer",
    icon: "file-user",
    description:
      "Score your resume against a job description, fix ATS issues and get an optimized version instantly.",
  },
  {
    key: "policy",
    name: "Privacy Policy Generator",
    href: "/privacy-policy-generator",
    icon: "file-text",
    description:
      "Generate GDPR/CCPA-aware Privacy Policy and Terms of Service for your website or SaaS.",
  },
];

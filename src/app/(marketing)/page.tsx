import { Coins, MousePointerClick, RefreshCcw, Wallet } from "lucide-react";
import { SIGNUP_BONUS_CREDITS } from "@/lib/pricing";
import { Hero } from "@/components/shared/hero";
import { ToolShowcaseCards } from "@/components/shared/tool-showcase-cards";
import { ExamplesMasonry } from "@/components/shared/examples-masonry";

const STEPS = [
  {
    icon: Wallet,
    title: "Grab free credits",
    text: `Create an account and get ${SIGNUP_BONUS_CREDITS} credits — enough to try every tool.`,
  },
  {
    icon: MousePointerClick,
    title: "Use any tool",
    text: "Each tool shows its credit cost up front. Failed runs are refunded automatically.",
  },
  {
    icon: RefreshCcw,
    title: "Top up when you need",
    text: "Credit packs from $5.9, never expire. Checkout by Creem — taxes handled, worldwide.",
  },
];

export default function HomePage() {
  return (
    <>
      <Hero />
      <ToolShowcaseCards />
      <ExamplesMasonry />

      <section className="mx-auto max-w-6xl px-4 pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-card p-8 sm:p-10">
          <div
            className="glow-blob absolute -right-20 -top-20 size-64 rounded-full bg-indigo-500/50"
            aria-hidden
          />
          <div className="relative grid gap-8 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <div key={step.title} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/25 to-fuchsia-500/25 text-primary">
                  <step.icon className="size-5" />
                </span>
                <div>
                  <p className="font-semibold">
                    <span className="mr-1.5 text-muted-foreground">{i + 1}.</span>
                    {step.title}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="relative mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Coins className="size-4 text-amber-400" />
            Pay-as-you-go. No subscription. Credits never expire.
          </p>
        </div>
      </section>
    </>
  );
}

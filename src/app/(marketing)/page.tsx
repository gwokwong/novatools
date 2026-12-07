import Link from "next/link";
import { ArrowRight, Coins, ShieldCheck, Zap } from "lucide-react";
import { site, tools } from "@/lib/site";
import { SIGNUP_BONUS_CREDITS } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ToolCard } from "@/components/shared/tool-card";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4">
      {/* Hero */}
      <section className="py-20 text-center">
        <Badge variant="secondary" className="mb-4">
          <Zap className="mr-1 size-3" /> {SIGNUP_BONUS_CREDITS} free credits on signup
        </Badge>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          One AI toolbox for{" "}
          <span className="text-primary">sellers, marketers & job seekers</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
          {site.description}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/signup">
              Start free <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/pricing">
              <Coins className="size-4" /> See credit packs
            </Link>
          </Button>
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
          <ShieldCheck className="size-4" /> Pay-as-you-go credits. No subscription.
          Cancel never.
        </p>
      </section>

      {/* Tools grid */}
      <section className="pb-20">
        <h2 className="mb-8 text-center text-2xl font-bold">All tools</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map((tool) => (
            <ToolCard key={tool.key} tool={tool} />
          ))}
        </div>
      </section>

      {/* How credits work */}
      <section className="pb-24">
        <div className="grid gap-6 rounded-2xl border bg-card p-8 md:grid-cols-3">
          <div>
            <p className="font-semibold">1. Grab free credits</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Create an account and get {SIGNUP_BONUS_CREDITS} credits — enough to try
              every tool.
            </p>
          </div>
          <div>
            <p className="font-semibold">2. Use any tool</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Each tool shows its credit cost up front. Failed runs are refunded
              automatically.
            </p>
          </div>
          <div>
            <p className="font-semibold">3. Top up when you need</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Buy credit packs from $5.9. Credits never expire. Checkout by Creem
              (tax included, worldwide).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

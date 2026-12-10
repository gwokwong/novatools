import type { Metadata } from "next";
import Link from "@/components/shared/localized-link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Coins } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getCreditAccount } from "@/lib/credits";
import { getLocale, translator } from "@/lib/i18n/server";
import { tools } from "@/lib/site";
import { TOOL_COSTS } from "@/lib/pricing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ToolArt } from "@/components/shared/tool-art";
import { TOOL_GRADIENTS } from "@/lib/tool-design";
import { cn } from "@/lib/utils";
import { VerificationNotice } from "@/components/shared/email-verification";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard");

  const locale = await getLocale();
  const tr = translator(locale);

  const { balance, ledger, usage, emailVerified, completedRunIds } = await getCreditAccount();
  const reasonLabel = (reason: string) =>
    tr(`dashboard.reasons.${reason}`) !== `dashboard.reasons.${reason}`
      ? tr(`dashboard.reasons.${reason}`)
      : reason;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{tr("dashboard.title")}</h1>
          <p className="text-sm text-muted-foreground">{session.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative flex items-center gap-2 overflow-hidden rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/15 to-fuchsia-500/10 px-4 py-2">
            <Coins className="size-5 text-amber-400" />
            <span className="text-xl font-bold">{balance.toLocaleString("en-US")}</span>
            <span className="text-sm text-muted-foreground">
              {tr("dashboard.creditsSuffix")}
            </span>
          </div>
          <Button asChild>
            <Link href="/pricing">{tr("dashboard.buyCredits")}</Link>
          </Button>
        </div>
      </div>

      {!emailVerified && <VerificationNotice email={session.email} />}

      {usage.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-semibold">{tr("dashboard.yourUsage")}</h2>
          <div className="flex flex-wrap gap-2">
            {usage
              .filter((u): u is typeof u & { tool: string } => Boolean(u.tool))
              .map((u) => (
                <Badge key={u.tool} variant="secondary">
                  {tr(`tools.${u.tool}.name`) !== `tools.${u.tool}.name`
                    ? tr(`tools.${u.tool}.name`)
                    : u.tool}
                  : {Number(u.spent)} {tr("common.credits")} / {Number(u.calls)}{" "}
                  {tr("dashboard.runsSuffix")}
                </Badge>
              ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 font-semibold">{tr("dashboard.recentActivity")}</h2>
        <Card>
          <CardContent className="p-0">
            {ledger.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                {tr("dashboard.noActivity")}
              </p>
            ) : (
              <div className="divide-y">
                {ledger.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium">
                        {entry.tool
                          ? tr(`tools.${entry.tool}.name`) !== `tools.${entry.tool}.name`
                            ? tr(`tools.${entry.tool}.name`)
                            : entry.tool
                          : reasonLabel(entry.reason)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(entry.createdAt).toLocaleString(
                          locale === "zh" ? "zh-CN" : "en-US",
                        )}
                      </p>
                      {completedRunIds.includes(entry.id) && (
                        <a href={`/api/tools/runs/${entry.id}`} download className="text-xs text-primary underline">
                          {tr("dashboard.downloadResult")}
                        </a>
                      )}
                    </div>
                    <div className="text-right">
                      <p
                        className={
                          entry.delta > 0
                            ? "font-semibold text-emerald-500"
                            : "font-semibold text-foreground"
                        }
                      >
                        {entry.delta > 0 ? "+" : ""}
                        {entry.delta}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {tr("dashboard.balance")} {entry.balanceAfter}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 font-semibold">{tr("dashboard.jumpBack")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tools.slice(0, 4).map((tool) => (
            <Link
              key={tool.key}
              href={tool.href}
              className="group relative overflow-hidden rounded-2xl p-4 transition-transform hover:-translate-y-0.5"
            >
              <div
                className={cn(
                  "absolute inset-0 bg-gradient-to-br opacity-85",
                  TOOL_GRADIENTS[tool.key],
                )}
                aria-hidden
              />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ToolArt name={tool.icon} className="size-11 drop-shadow" />
                  <div>
                    <p className="text-sm font-semibold text-white drop-shadow">
                      {tr(`tools.${tool.key}.name`)}
                    </p>
                    <p className="text-xs text-white/80">
                      {TOOL_COSTS[tool.key]} {tr("common.credits")}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="size-4 text-white/80" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

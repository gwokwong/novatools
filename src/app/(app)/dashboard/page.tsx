import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Coins } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getBalance, getLedger, getUsageByTool } from "@/lib/credits";
import { tools } from "@/lib/site";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ToolCard } from "@/components/shared/tool-card";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

const REASON_LABEL: Record<string, string> = {
  signup_bonus: "Signup bonus",
  purchase: "Credits purchased",
  tool_usage: "Tool usage",
  refund: "Automatic refund",
  revoke: "Revoked (refund)",
};

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard");

  const balance = getBalance(session.userId);
  const ledger = getLedger(session.userId, 30);
  const usage = getUsageByTool(session.userId);
  const toolName = new Map<string, string>(tools.map((t) => [t.key, t.name]));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">{session.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border px-4 py-2">
            <Coins className="size-5 text-amber-500" />
            <span className="text-xl font-bold">{balance.toLocaleString("en-US")}</span>
            <span className="text-sm text-muted-foreground">credits</span>
          </div>
          <Button asChild>
            <Link href="/pricing">Buy credits</Link>
          </Button>
        </div>
      </div>

      {usage.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-semibold">Your usage</h2>
          <div className="flex flex-wrap gap-2">
            {usage
              .filter((u): u is typeof u & { tool: string } => Boolean(u.tool))
              .map((u) => (
                <Badge key={u.tool} variant="secondary">
                  {toolName.get(u.tool) ?? u.tool}: {Number(u.spent)} credits /{" "}
                  {Number(u.calls)} runs
                </Badge>
              ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 font-semibold">Recent activity</h2>
        <Card>
          <CardContent className="p-0">
            {ledger.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                No activity yet — try a tool!
              </p>
            ) : (
              <div className="divide-y">
                {ledger.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium">
                        {entry.tool ? toolName.get(entry.tool) ?? entry.tool : REASON_LABEL[entry.reason] ?? entry.reason}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(entry.createdAt).toLocaleString("en-US")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={
                          entry.delta > 0
                            ? "font-semibold text-emerald-600"
                            : "font-semibold text-foreground"
                        }
                      >
                        {entry.delta > 0 ? "+" : ""}
                        {entry.delta}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        balance {entry.balanceAfter}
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
        <h2 className="mb-3 font-semibold">Jump back in</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tools.slice(0, 4).map((tool) => (
            <ToolCard key={tool.key} tool={tool} />
          ))}
        </div>
      </section>
    </div>
  );
}

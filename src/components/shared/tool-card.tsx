import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ToolMeta } from "@/lib/site";
import { TOOL_COSTS } from "@/lib/pricing";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ToolIcon } from "./tool-icon";

export function ToolCard({ tool }: { tool: ToolMeta }) {
  return (
    <Link href={tool.href} className="group">
      <Card className="h-full p-5 transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md">
        <div className="flex items-start justify-between">
          <div className="flex size-10 items-center justify-center rounded-lg bg-accent">
            <ToolIcon name={tool.icon} className="size-5 text-primary" />
          </div>
          <Badge variant="secondary">
            {TOOL_COSTS[tool.key]} credit{TOOL_COSTS[tool.key] > 1 ? "s" : ""}
            {["detect", "humanize"].includes(tool.key) ? " / 1k words" : ""}
          </Badge>
        </div>
        <h3 className="mt-3 font-semibold">{tool.name}</h3>
        <p className="mt-1.5 line-clamp-3 text-sm text-muted-foreground">
          {tool.description}
        </p>
        <p className="mt-3 flex items-center gap-1 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
          Open tool <ArrowRight className="size-3.5" />
        </p>
      </Card>
    </Link>
  );
}

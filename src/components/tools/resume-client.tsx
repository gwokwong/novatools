"use client";

import { useMemo, useState } from "react";
import { Copy, LoaderCircle, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { apiPost, downloadText } from "@/lib/client-api";

interface AtsResponse {
  result: {
    atsScore: number;
    keywordMatchScore: number;
    issues: { severity: string; issue: string; fix: string }[];
    missingKeywords: string[];
    matchedKeywords: string[];
    optimizedResume: string;
    changesSummary: string[];
  };
}

/** Minimal markdown-to-HTML for the printable resume (headings, bold, bullets). */
function renderMarkdown(md: string): string {
  const esc = md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const lines = esc.split("\n");
  const out: string[] = [];
  let inList = false;
  for (const line of lines) {
    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (bullet) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${inline(bullet[1])}</li>`);
      continue;
    }
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else if (line.trim() === "") {
      out.push("");
    } else {
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  if (inList) out.push("</ul>");
  return out.join("\n");

  function inline(s: string): string {
    return s
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>");
  }
}

export function ResumeClient() {
  const [resume, setResume] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AtsResponse["result"] | null>(null);

  const cost = useMemo(() => 10, []);

  async function run() {
    if (resume.length < 50 || jobDescription.length < 20) {
      toast.error("Paste both your resume and the job description");
      return;
    }
    setBusy(true);
    try {
      const data = await apiPost<AtsResponse>("/api/tools/resume", {
        resume,
        jobDescription,
        targetRole,
      });
      setResult(data.result);
      toast.success(`Resume optimized — new ATS score: ${data.result.atsScore}/100`);
    } catch {
      // handled
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Target role (optional)</Label>
        <Input
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          placeholder="e.g. Senior Frontend Engineer"
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Your resume (paste text) *</Label>
          <Textarea
            value={resume}
            onChange={(e) => setResume(e.target.value)}
            placeholder="Paste your full resume text…"
            className="min-h-64"
          />
        </div>
        <div className="space-y-2">
          <Label>Job description *</Label>
          <Textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job posting you're applying to…"
            className="min-h-64"
          />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Cost: {cost} credits per run</p>
        <Button onClick={run} disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle className="animate-spin" /> Optimizing…
            </>
          ) : (
            "Optimize resume & score ATS (10 credits)"
          )}
        </Button>
      </div>

      {result && (
        <div className="space-y-5">
          <div className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex justify-between text-sm font-medium">
                <span>ATS score (after optimization)</span>
                <span>{result.atsScore}/100</span>
              </div>
              <Progress value={result.atsScore} />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm font-medium">
                <span>Keyword match</span>
                <span>{result.keywordMatchScore}/100</span>
              </div>
              <Progress value={result.keywordMatchScore} />
            </div>
          </div>

          {result.issues.length > 0 && (
            <div>
              <p className="mb-2 font-semibold">Issues found & fixes</p>
              <ul className="space-y-2">
                {result.issues.map((iss, i) => (
                  <li key={i} className="rounded-lg border p-3 text-sm">
                    <Badge
                      variant={
                        iss.severity === "high"
                          ? "destructive"
                          : iss.severity === "medium"
                            ? "warning"
                            : "secondary"
                      }
                    >
                      {iss.severity}
                    </Badge>
                    <span className="ml-2 font-medium">{iss.issue}</span>
                    <p className="mt-1 text-muted-foreground">→ {iss.fix}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.missingKeywords.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold">
                Keywords in the JD you can&apos;t honestly add (consider addressing in
                your cover letter):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {result.missingKeywords.map((k) => (
                  <Badge key={k} variant="destructive">
                    {k}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">Optimized resume</p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void navigator.clipboard.writeText(result.optimizedResume);
                    toast.success("Markdown copied");
                  }}
                >
                  <Copy className="size-4" /> Copy markdown
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    downloadText(result.optimizedResume, "optimized-resume.md", "text/markdown")
                  }
                >
                  Download .md
                </Button>
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="size-4" /> Print / Save PDF
                </Button>
              </div>
            </div>
            <div
              className="resume-print max-h-[32rem] overflow-y-auto rounded-xl border p-6 [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:border-b [&_h2]:pb-1 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:my-1.5 [&_ul]:my-1"
              dangerouslySetInnerHTML={{
                __html: renderMarkdown(result.optimizedResume),
              }}
            />
          </div>

          {result.changesSummary.length > 0 && (
            <div>
              <p className="mb-2 font-semibold">What changed</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {result.changesSummary.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Copy, Download, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiPost, downloadText } from "@/lib/client-api";
import { countWords } from "@/lib/utils";

const TONES = [
  { id: "neutral", name: "Neutral" },
  { id: "casual", name: "Casual" },
  { id: "professional", name: "Professional" },
  { id: "academic", name: "Academic" },
];

export function HumanizeClient() {
  const [text, setText] = useState("");
  const [tone, setTone] = useState("neutral");
  const [busy, setBusy] = useState(false);
  const [rewritten, setRewritten] = useState<string | null>(null);

  const cost = useMemo(() => Math.max(2, Math.ceil(countWords(text) / 1000) * 2), [text]);

  async function run() {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const data = await apiPost<{ rewritten: string }>("/api/tools/humanize", {
        text,
        tone,
      });
      setRewritten(data.rewritten);
    } catch {
      // handled
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Tone</Label>
          <Select value={tone} onValueChange={setTone}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TONES.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Original (AI-generated) text</Label>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste AI-generated text here…"
            className="min-h-64"
          />
        </div>
        <div className="space-y-2">
          <Label>Humanized output</Label>
          <Textarea
            value={rewritten ?? ""}
            onChange={(e) => setRewritten(e.target.value)}
            placeholder="Result appears here — also editable"
            className="min-h-64"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {countWords(text).toLocaleString("en-US")} words — cost: {cost} credits (2 per
          1,000 words)
        </p>
        <div className="flex gap-2">
          {rewritten && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard.writeText(rewritten);
                  toast.success("Copied to clipboard");
                }}
              >
                <Copy className="size-4" /> Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadText(rewritten, "humanized.txt")}
              >
                <Download className="size-4" /> Download
              </Button>
            </>
          )}
          <Button onClick={run} disabled={!text.trim() || busy}>
            {busy ? (
              <>
                <LoaderCircle className="animate-spin" /> Humanizing…
              </>
            ) : (
              "Humanize text"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

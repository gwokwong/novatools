"use client";

import { useState } from "react";
import { Copy, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiPost } from "@/lib/client-api";

const PLATFORMS = [
  { id: "instagram", name: "Instagram captions" },
  { id: "tiktok", name: "TikTok hooks" },
  { id: "ad-headlines", name: "Ad headlines" },
  { id: "product-description", name: "Product descriptions" },
  { id: "hashtags", name: "Hashtag sets" },
];

const PLATFORM_LABEL: Record<string, string> = Object.fromEntries(
  PLATFORMS.map((p) => [p.id, p.name]),
);

interface CopyResponse {
  results: { platform: string; variants: { text: string }[] }[];
}

export function CopyClient() {
  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState("friendly");
  const [platforms, setPlatforms] = useState<string[]>(["instagram"]);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<CopyResponse["results"]>([]);

  function togglePlatform(id: string) {
    setPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  }

  async function run() {
    if (!productName || !description || platforms.length === 0) {
      toast.error("Fill in product name/description and pick at least one format");
      return;
    }
    setBusy(true);
    try {
      const data = await apiPost<CopyResponse>("/api/tools/copy", {
        productName,
        productDescription: description,
        audience,
        tone,
        platforms,
      });
      setResults(data.results);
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
          <Label>Product name *</Label>
          <Input
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="e.g. AeroFit Pro smart jump rope"
          />
        </div>
        <div className="space-y-2">
          <Label>Target audience</Label>
          <Input
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            placeholder="e.g. busy professionals who home-workout"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Product description *</Label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Key features, benefits, price point, what makes it different…"
          className="min-h-24"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Tone</Label>
          <Select value={tone} onValueChange={setTone}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="friendly">Friendly</SelectItem>
              <SelectItem value="premium">Premium</SelectItem>
              <SelectItem value="playful">Playful</SelectItem>
              <SelectItem value="bold">Bold</SelectItem>
              <SelectItem value="minimal">Minimal</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Formats (pick one or more)</Label>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => togglePlatform(p.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  platforms.includes(p.id)
                    ? "border-primary bg-accent text-primary"
                    : "text-muted-foreground hover:border-primary/50"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Button
        onClick={run}
        disabled={busy || !productName || !description || platforms.length === 0}
        className="w-full"
      >
        {busy ? (
          <>
            <LoaderCircle className="animate-spin" /> Writing copy…
          </>
        ) : (
          "Generate 5 variants per format (1 credit)"
        )}
      </Button>

      {results.map((group) => (
        <div key={group.platform} className="rounded-xl border p-4">
          <p className="mb-3 font-semibold">{PLATFORM_LABEL[group.platform] ?? group.platform}</p>
          <div className="space-y-2">
            {group.variants.map((v, i) => (
              <div
                key={i}
                className="group flex items-start justify-between gap-3 rounded-lg border p-3 text-sm"
              >
                <p className="whitespace-pre-wrap">{v.text}</p>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                  onClick={() => {
                    void navigator.clipboard.writeText(v.text);
                    toast.success("Copied");
                  }}
                >
                  <Copy className="size-4" />
                </Button>
              </div>
            ))}
          </div>
          <Badge variant="secondary" className="mt-3">
            {group.variants.length} variants
          </Badge>
        </div>
      ))}
    </div>
  );
}

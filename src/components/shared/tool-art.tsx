/**
 * Colorful dimensional tool artwork (SVGs in /public/tool-icons).
 * Shared by navigation, tool headers and showcase cards.
 */
export function ToolArt({
  name,
  className,
}: {
  /** lucide-style icon key, e.g. "scissors" */
  name: string;
  className?: string;
}) {
  const key = iconKey(name);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/tool-icons/${key}.svg`}
      alt=""
      aria-hidden
      draggable={false}
      width={128}
      height={128}
      className={className}
    />
  );
}

function iconKey(name: string): string {
  const map: Record<string, string> = {
    scissors: "remove-bg",
    "shield-check": "compliance",
    camera: "headshot",
    "scan-search": "detect",
    "wand-sparkles": "humanize",
    megaphone: "copy",
    "file-user": "resume",
    "file-text": "policy",
  };
  return map[name] ?? "humanize";
}

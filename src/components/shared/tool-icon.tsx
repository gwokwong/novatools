import {
  Camera,
  FileText,
  FileUser,
  Megaphone,
  ScanSearch,
  Scissors,
  ShieldCheck,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  scissors: Scissors,
  "shield-check": ShieldCheck,
  camera: Camera,
  "scan-search": ScanSearch,
  "wand-sparkles": WandSparkles,
  megaphone: Megaphone,
  "file-user": FileUser,
  "file-text": FileText,
};

export function ToolIcon({ name, className }: { name: string; className?: string }) {
  const Icon = iconMap[name] ?? WandSparkles;
  return <Icon className={className} />;
}

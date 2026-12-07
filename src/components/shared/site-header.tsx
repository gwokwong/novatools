import Link from "next/link";
import { Sparkles } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { site } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { UserMenu } from "./user-menu";

export async function SiteHeader() {
  const session = await getSession();
  const credits = session ? getBalance(session.userId) : 0;

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <Sparkles className="size-5 text-primary" />
          {site.name}
        </Link>
        <nav className="hidden items-center gap-5 text-sm md:flex">
          <Link href="/remove-background" className="text-muted-foreground hover:text-foreground">
            Remove BG
          </Link>
          <Link href="/ai-headshot" className="text-muted-foreground hover:text-foreground">
            Headshots
          </Link>
          <Link href="/resume-optimizer" className="text-muted-foreground hover:text-foreground">
            Resume
          </Link>
          <Link href="/humanize-text" className="text-muted-foreground hover:text-foreground">
            Humanizer
          </Link>
          <Link href="/pricing" className="text-muted-foreground hover:text-foreground">
            Pricing
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          {session ? (
            <UserMenu email={session.email} credits={credits} />
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Log in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/signup">Get free credits</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

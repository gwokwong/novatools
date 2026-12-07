import { getSession } from "@/lib/auth";
import { getBalance } from "@/lib/credits";
import { SideNav } from "./side-nav";
import { SiteFooter } from "./site-footer";

/**
 * Global frame: fixed left icon rail (desktop) / top bar + drawer (mobile),
 * content area offset accordingly. Dark-first theming per the xiaowenan
 * reference design.
 */
export async function AppShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const credits = session ? getBalance(session.userId) : 0;

  return (
    <>
      <SideNav email={session?.email ?? null} credits={credits} />
      <div className="flex min-h-dvh flex-col md:pl-[76px]">
        <div className="h-14 md:hidden" />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </>
  );
}

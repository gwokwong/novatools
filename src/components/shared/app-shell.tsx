import { getSession } from "@/lib/auth";
import { getCreditBalance } from "@/lib/credits";
import { SideNav } from "./side-nav";
import { SiteFooter } from "./site-footer";

/**
 * Global frame: fixed left icon rail (desktop) / top bar + drawer (mobile),
 * content area offset accordingly. Dark-first theming per the xiaowenan
 * reference design.
 */
export async function AppShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  // null (not 0) when the balance cannot be read: the shell wraps every
  // page and must survive an API outage.
  const credits = session ? await getCreditBalance() : null;

  return (
    <>
      <SideNav email={session?.email ?? null} credits={credits} />
      <div className="flex min-h-dvh flex-col md:pl-[74px]">
        <div className="h-14 md:hidden" />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </>
  );
}

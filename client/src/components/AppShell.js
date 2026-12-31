import Link from "next/link";
import Brand from "./Brand";
import MainNav from "./MainNav";
import UserMenu from "./UserMenu";

// Header and page width shared by every logged-in page.
// `hero` is optional content that continues the header's plum background.
export default function AppShell({ user, hero, children }) {
  return (
    <>
      <AppHeader role={user.role} user={user} />
      <main>
        {hero && (
          <div className="on-plum bg-plum text-white">
            <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6 sm:pt-10 sm:pb-14">
              {hero}
            </div>
          </div>
        )}
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </div>
      </main>
    </>
  );
}

// `user` is missing while a page is still loading.
export function AppHeader({ role, user }) {
  return (
    <header className="on-plum bg-plum text-white">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-3 sm:gap-x-8 px-4 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg">
          <Brand />
        </Link>
        {role === "admin" && <MainNav />}
        {user && <UserMenu user={user} />}
      </div>
    </header>
  );
}

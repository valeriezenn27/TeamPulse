"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  const navLink = (href: string, label: string) => (
    <Link
      href={href}
      className={cn(
        "rounded-md px-3 py-2 text-sm font-medium",
        pathname === href ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
      )}
    >
      {label}
    </Link>
  );

  if (status === "authenticated" && session?.user) {
    return (
      <aside className="fixed inset-y-0 left-0 z-10 flex w-48 flex-col border-r border-slate-200 bg-white md:w-56">
        <Link href="/feed" className="px-4 py-4 text-lg font-bold text-brand-700">
          TeamPulse
        </Link>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2">
          {navLink("/feed", "Feed")}
          {navLink("/groups", "Groups")}
          {navLink("/dashboard", "Directory")}
          {navLink(`/profile/${session.user.id}`, "My Profile")}
          {navLink("/profile/edit", "Edit Profile")}
          {navLink("/feedback/received", "Received")}
          {navLink("/feedback/given", "Given")}
        </nav>

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="mx-2 mb-4 rounded-md px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-slate-100"
        >
          Sign out
        </button>
      </aside>
    );
  }

  // Logged-out (or still loading the session): a simple top bar instead of the sidebar.
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-bold text-brand-700">
          TeamPulse
        </Link>
        {status === "unauthenticated" && (
          <nav className="flex items-center gap-1">
            {navLink("/login", "Log in")}
            {navLink("/register", "Register")}
          </nav>
        )}
      </div>
    </header>
  );
}

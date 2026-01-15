"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "../providers";
import { isAdminEmail } from "../../lib/adminConfig";

const tabs = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/courses", label: "Courses" },
];

const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

export default function NavTabs() {
  const pathname = usePathname();
  const { user, loading } = useAuth();

  if (loading || !user) {
    return null;
  }

  const showAdmin = isAdminEmail(user.email);

  return (
    <nav className="flex flex-wrap items-center gap-2 rounded-full bg-surface p-1 shadow-sm">
      {tabs.map((tab) => {
        const active = isActive(pathname, tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              active
                ? "bg-primary text-on-primary"
                : "text-on-surface/70 hover:text-on-surface"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
      {showAdmin ? (
        <Link
          href="/admin"
          className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
            isActive(pathname, "/admin")
              ? "bg-primary text-on-primary"
              : "text-on-surface/70 hover:text-on-surface"
          }`}
        >
          Admin
        </Link>
      ) : null}
    </nav>
  );
}

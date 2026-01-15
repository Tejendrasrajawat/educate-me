"use client";

import Link from "next/link";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { auth } from "../../lib/firebaseClient";
import { useAuth } from "../providers";

export default function AuthStatus() {
  const { user, loading } = useAuth();
  const router = useRouter();

  if (loading) {
    return (
      <div className="h-9 w-24 animate-pulse rounded-full bg-surface" />
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="rounded-full border border-primary/20 px-4 py-2 text-xs font-semibold text-on-surface transition hover:bg-primary/10"
      >
        Sign In
      </Link>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href="/profile"
        className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition hover:bg-primary-variant"
      >
        {user.displayName ?? "Profile"}
      </Link>
      <button
        type="button"
        onClick={async () => {
          await signOut(auth);
          router.replace("/login");
        }}
        className="rounded-full border border-primary/20 px-4 py-2 text-xs font-semibold text-on-surface transition hover:bg-primary/10"
      >
        Sign Out
      </button>
    </div>
  );
}

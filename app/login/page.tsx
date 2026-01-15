"use client";

import { signInWithPopup } from "firebase/auth";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth, googleProvider } from "../../lib/firebaseClient";
import { useAuth } from "../providers";

export default function LoginPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background font-sans text-on-background">
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-16 sm:px-12">
          <p className="text-sm text-on-surface/70">Checking your account...</p>
        </main>
      </div>
    );
  }

  if (user) {
    return null;
  }

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setStatus(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setStatus("Signed in with Google.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Google sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background font-sans text-on-background">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-16 sm:px-12">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-semibold uppercase tracking-wide text-secondary">
            Login
          </p>
          <h1 className="text-3xl font-semibold text-on-surface sm:text-4xl">
            Sign in to save your progress.
          </h1>
          <p className="text-sm text-on-surface/70">
            Track scores, continue where you left off, and sync across devices.
          </p>
        </header>

        <section className="grid gap-8 rounded-3xl bg-surface p-6 shadow-sm sm:p-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="grid gap-6 rounded-3xl border border-primary/10 bg-background p-6 shadow-sm">
            <div className="grid gap-2">
              <p className="text-sm font-semibold text-on-surface">
                Continue with Google
              </p>
              <p className="text-xs text-on-surface/60">
                Fast, secure sign-in for your dashboard.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="flex w-full items-center justify-center rounded-full bg-secondary px-6 py-4 text-sm font-semibold text-on-secondary transition disabled:opacity-40"
            >
              Continue with Google
            </button>

            {status ? (
              <p className="text-xs text-on-surface/70">{status}</p>
            ) : null}
          </div>
          <div className="grid gap-6">
            <div className="grid gap-3">
              <h2 className="text-xl font-semibold text-on-surface">
                Why sign in?
              </h2>
              <ul className="grid gap-3 text-sm text-on-surface/70">
                <li className="rounded-2xl border border-primary/10 bg-background px-4 py-3">
                  Personalized dashboard with accuracy trends.
                </li>
                <li className="rounded-2xl border border-primary/10 bg-background px-4 py-3">
                  Resume quizzes and see detailed explanations.
                </li>
                <li className="rounded-2xl border border-primary/10 bg-background px-4 py-3">
                  Secure cloud backup for attempts and profile.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-secondary/20 bg-secondary/10 px-4 py-3 text-xs text-on-surface/70">
              We only use your Google account to authenticate and store your
              quiz progress.
            </div>
          </div>

        
        </section>
      </main>
    </div>
  );
}

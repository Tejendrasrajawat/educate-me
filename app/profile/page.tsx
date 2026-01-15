"use client";

import { doc, getDoc, setDoc } from "firebase/firestore";
import { updateProfile } from "firebase/auth";
import { useEffect, useState } from "react";
import { auth, db } from "../../lib/firebaseClient";
import { useAuth } from "../providers";

type ProfileForm = {
  displayName: string;
  phoneNumber: string;
  city: string;
};

export default function ProfilePage() {
  const { user } = useAuth();
  const [form, setForm] = useState<ProfileForm>({
    displayName: "",
    phoneNumber: "",
    city: "",
  });
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      return;
    }

    const loadProfile = async () => {
      const snapshot = await getDoc(doc(db, "users", user.uid));
      const data = snapshot.exists() ? snapshot.data() : {};
      setForm({
        displayName: (data.displayName as string) ?? user.displayName ?? "",
        phoneNumber: (data.phoneNumber as string) ?? user.phoneNumber ?? "",
        city: (data.city as string) ?? "",
      });
    };

    loadProfile();
  }, [user]);

  const handleSave = async () => {
    if (!user) {
      setStatus("Please sign in to update your profile.");
      return;
    }

    setLoading(true);
    setStatus(null);
    try {
      if (auth.currentUser && form.displayName) {
        await updateProfile(auth.currentUser, {
          displayName: form.displayName,
        });
      }
      await setDoc(
        doc(db, "users", user.uid),
        {
          displayName: form.displayName,
          phoneNumber: form.phoneNumber,
          city: form.city,
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );
      setStatus("Profile updated.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Update failed.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background font-sans text-on-background">
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-16 sm:px-12">
          <h1 className="text-2xl font-semibold text-on-surface">
            Sign in to manage your profile.
          </h1>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-sans text-on-background">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-16 sm:px-12">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-semibold uppercase tracking-wide text-secondary">
            Profile
          </p>
          <h1 className="text-3xl font-semibold text-on-surface sm:text-4xl">
            Manage your profile details.
          </h1>
        </header>

        <section className="grid gap-4 rounded-3xl bg-surface p-6 shadow-sm">
          <label className="text-sm font-semibold text-on-surface">
            Full Name
          </label>
          <input
            type="text"
            value={form.displayName}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, displayName: event.target.value }))
            }
            className="rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
          />

          <label className="text-sm font-semibold text-on-surface">
            Phone Number
          </label>
          <input
            type="tel"
            value={form.phoneNumber}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, phoneNumber: event.target.value }))
            }
            className="rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
          />

          <label className="text-sm font-semibold text-on-surface">City</label>
          <input
            type="text"
            value={form.city}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, city: event.target.value }))
            }
            className="rounded-2xl border border-primary/20 bg-background px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
          />

          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition disabled:opacity-40"
          >
            Save Profile
          </button>

          {status ? (
            <p className="text-xs text-on-surface/70">{status}</p>
          ) : null}
        </section>
      </main>
    </div>
  );
}

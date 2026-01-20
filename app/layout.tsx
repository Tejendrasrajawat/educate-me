import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import NavTabs from "./components/NavTabs";
import AuthStatus from "./components/AuthStatus";
import { AuthProvider } from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Exam Prep",
  description: "Exam Prep",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider>
          <div className="min-h-screen bg-background text-on-background">
            <header className="fixed inset-x-0 top-0 z-50 border-b border-primary/10 bg-background/80 backdrop-blur">
              <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4 sm:px-12">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-secondary">
                    Govt Exam Prep
                  </p>
                  <p className="text-lg font-semibold text-on-surface">
                    Educate Me
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <NavTabs />
                  <AuthStatus />
                </div>
              </div>
            </header>
            <div className="pt-20">{children}</div>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}

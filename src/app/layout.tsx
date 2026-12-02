import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import CssBaseline from "@mui/material/CssBaseline";
import "./tailwind.css";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Stores Stock | Surelock",
  description: "Product and stock management for the Stores department.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-screen flex-col">
        <AppRouterCacheProvider>
          <CssBaseline />

          <header className="border-b border-[#dde5e8] bg-white">
            <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-5 px-8 py-[22px] [@media(max-width:700px)]:px-5 [@media(max-width:700px)]:py-4">
              <Link
                href="/"
                className="flex items-center gap-3 font-[750] tracking-[0.035em] no-underline"
              >
                <span
                  className="grid size-[38px] place-items-center rounded-[9px] bg-accent text-[1.35rem] text-white"
                  aria-hidden="true"
                >
                  S
                </span>
                <span>
                  SURELOCK <span className="px-[7px] text-[#bac8cc]">/</span>{" "}
                  <span className="font-[450] tracking-normal">Stores</span>
                </span>
              </Link>
              <span className="text-[0.875rem] text-[#546974] [@media(max-width:700px)]:hidden">
                Stock management
              </span>
            </div>
          </header>

          <main className="m-auto w-full max-w-[1200px] flex-1 px-8 pt-12 pb-16 [@media(max-width:700px)]:px-[18px] [@media(max-width:700px)]:pt-7 [@media(max-width:700px)]:pb-10">
            {children}
          </main>

          <footer className="border-t border-[#dde5e8] px-8 py-5 text-center text-[0.875rem] text-[#546974]">
            Surelock · Stores department
          </footer>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}

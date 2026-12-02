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
      <body>
        <AppRouterCacheProvider>
          <CssBaseline />

          <header className="site-header">
            <div className="header-inner">
              <Link href="/" className="brand">
                <span className="brand-mark" aria-hidden="true">
                  S
                </span>
                <span>
                  SURELOCK <span className="brand-divider">/</span>{" "}
                  <span className="brand-light">Stores</span>
                </span>
              </Link>
              <span className="header-label">Stock management</span>
            </div>
          </header>

          <main className="main-shell">{children}</main>

          <footer className="site-footer">Surelock · Stores department</footer>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}

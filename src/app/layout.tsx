import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ProofBoard — proof, not claims",
  description: "A single link that shows what a developer actually shipped.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink text-text antialiased">{children}</body>
    </html>
  );
}

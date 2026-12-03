import type { Metadata } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "ProofBoard — proof, not claims",
  description: "A single link that shows what a developer actually shipped.",
  openGraph: {
    type: "website",
    siteName: "ProofBoard",
    title: "ProofBoard — proof, not claims",
    description: "A single link that shows what a developer actually shipped.",
    images: ["/api/og?username=proofboard"],
  },
  twitter: {
    card: "summary_large_image",
    title: "ProofBoard — proof, not claims",
    description: "A single link that shows what a developer actually shipped.",
    images: ["/api/og?username=proofboard"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink text-text antialiased">{children}</body>
    </html>
  );
}

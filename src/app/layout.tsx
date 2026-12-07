import type { Metadata, Viewport } from "next";
import { ErrorReporter } from "@/components/ErrorReporter";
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

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink text-text antialiased">
        <ErrorReporter />
        <div className="flex min-h-screen flex-col">{children}</div>
      </body>
    </html>
  );
}

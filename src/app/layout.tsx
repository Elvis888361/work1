import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Fee SESMag Agent - AI-Powered Document Review",
  description: "An AI agent that mimics Fee, a fictional SESMag character, to provide inclusive design reviews from a high-tech-access perspective. Upload PDF documents for SESMag analysis.",
  keywords: ["SESMag", "GenderMag", "inclusive design", "accessibility", "AI", "document review", "Fee persona"],
  authors: [{ name: "TECH*3500 Student" }],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased`}>
        {children}
      </body>
    </html>
  );
}

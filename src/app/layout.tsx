
import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  preload: false,
  variable: "--font-inter",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  preload: false,
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  title: {
    default: "KV Studio | Beautiful Digital Invitations",
    template: "%s | KV Studio",
  },
  description:
    "Create, customize and share beautiful digital invitations for weddings, birthdays, engagements and celebrations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body
        className={`${inter.variable} ${playfair.variable} antialiased`}
      >
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}

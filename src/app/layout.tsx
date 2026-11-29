import type { Metadata, Viewport } from "next";
import { Outfit, Sora, Urbanist } from "next/font/google";
import "./globals.css";
import { Nav, BottomNav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { BookingProvider } from "@/lib/booking";

const urbanist = Urbanist({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700", "800"], variable: "--font-urbanist", display: "swap" });
const outfit = Outfit({ subsets: ["latin"], weight: ["200", "300", "400", "500", "600", "700"], variable: "--font-outfit", display: "swap" });
// Sora stands in for Codec Pro (commercial). With a licence, load Codec Pro via next/font/local into --font-heading.
const sora = Sora({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-heading", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Happen Here — Don't just discover events. Make them happen.", template: "%s · Happen Here" },
  description:
    "Discover UK events, host free private parties, sell tickets with zero initial platform commission, and make the events your community wants actually happen.",
};

export const viewport: Viewport = { themeColor: "#f4f1f0", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${urbanist.variable} ${outfit.variable} ${sora.variable}`}>
      <body className="min-h-dvh">
        <div className="ambient" aria-hidden />
        <BookingProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-black">
            Skip to content
          </a>
          <Nav />
          <main id="main" className="pb-32">{children}</main>
          <Footer />
          <BottomNav />
        </BookingProvider>
      </body>
    </html>
  );
}

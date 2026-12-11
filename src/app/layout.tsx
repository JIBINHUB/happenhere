import { Analytics } from "@/components/analytics";
import { Splash } from "@/components/splash";
import { PageTransitions } from "@/components/page-transitions";
import { EdgeFades } from "@/components/edge-fades";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Nav, BottomNav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { BookingProvider } from "@/lib/booking";
import { EventsProvider } from "@/lib/events";


export const metadata: Metadata = {
  title: { default: "Brittix — Don't just discover events. Make them happen.", template: "%s · Brittix" },
  description:
    "Discover UK events, host free private parties, sell tickets with zero initial platform commission, and make the events your community wants actually happen.",
};

export const viewport: Viewport = { themeColor: "#09090b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        {/* Google Sans (OFL, Google Fonts). Not yet in next/font's catalogue, so it's linked directly. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&display=swap" />
      </head>
      <body className="min-h-dvh">
        <div className="bx-sky" aria-hidden><div /></div>
        <Splash />
        <EdgeFades />
        <PageTransitions />
        <Analytics />
        <EventsProvider>
        <BookingProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[22px] focus:bg-white focus:px-4 focus:py-2 focus:text-black">
            Skip to content
          </a>
          <Nav />
          <main id="main" className="pb-32">{children}</main>
          <Footer />
          <BottomNav />
        </BookingProvider>
        </EventsProvider>
      </body>
    </html>
  );
}

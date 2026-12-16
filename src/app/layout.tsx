import FrostGradient from "@/components/frost-gradient";
import { Analytics } from "@/components/analytics";
import { Splash } from "@/components/splash";
import { PageTransitions } from "@/components/page-transitions";
import { SmoothScroll } from "@/components/smooth-scroll";
import { AccountSync } from "@/components/account-sync";
import { EdgeFades } from "@/components/edge-fades";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE, siteJsonLd } from "@/lib/seo";
import { Nav, BottomNav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { BookingProvider } from "@/lib/booking";
import { EventsProvider } from "@/lib/events";


const DESCRIPTION =
  "Discover UK events, host free private parties, sell tickets with zero initial platform commission, and make the events your community wants actually happen.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Brittix — Don't just discover events. Make them happen.", template: "%s · Brittix" },
  description: DESCRIPTION,
  applicationName: "Brittix",
  keywords: ["UK events", "event tickets UK", "things to do near me", "gigs", "comedy", "cinema nights", "festivals", "community events", "sell tickets", "host a party", "Brittix"],
  openGraph: {
    type: "website", siteName: "Brittix", locale: "en_GB", url: SITE,
    title: "Brittix — Don't just discover events. Make them happen.",
    description: DESCRIPTION,
    images: [{ url: "/photos/party-arena.jpg", alt: "A crowd under the lights at a Brittix event" }],
  },
  twitter: { card: "summary_large_image", title: "Brittix — Don't just discover events. Make them happen.", description: DESCRIPTION, images: ["/photos/party-arena.jpg"] },
  other: { "geo.region": "GB", "geo.placename": "United Kingdom" },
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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }} />
      </head>
      <body className="min-h-dvh">
        <div className="bx-sky" aria-hidden><div><div className="bx-frost"><FrostGradient angle={180} color="#2f6bff" lightColor="#7f9cff" depth={2.2} spread={0.42} /></div></div></div>
        <Splash />
        <EdgeFades />
        <PageTransitions />
        <SmoothScroll />
        <AccountSync />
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

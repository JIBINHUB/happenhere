import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Host a free private party: invites, RSVPs and a countdown",
  description: "Throw a birthday, house party or get-together the easy way. Make a beautiful invite in two minutes, share one link, track RSVPs and count down together. Free on Brittix.",
  alternates: { canonical: "/host" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

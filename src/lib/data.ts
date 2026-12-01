/**
 * DEMO DATA — illustrative only.
 * Every event, person, count and price below is fictional placeholder content for the UI build.
 * Photography is AI-generated imagery created for Brittix (party scenes and portraits of people who do not
 * exist), stored in /public/photos and /public/people. Replace with licensed assets before launch.
 * The real source of truth will be the Neon PostgreSQL API.
 */

/** Local images: small sizes use the resized copies in /sm so cards and avatars stay light. */
export const img = (id: string, w = 1200, _h?: number) => {
  if (id.startsWith("/people/")) return w <= 320 ? id.replace("/people/", "/people/sm/") : id;
  return w <= 900 ? id.replace("/photos/", "/photos/sm/") : id;
};

export const PHOTOS = {
  djLights: "/photos/party-rooftop.jpg",
  crowdHands: "/photos/party-daytime.jpg",
  confetti: "/photos/party-balloons.jpg",
  crowdLights: "/photos/party-arena.jpg",
  stage: "/photos/party-club.jpg",
  festival: "/photos/party-festival.jpg",
  concert: "/photos/party-warehouse.jpg",
  band: "/photos/party-kitchen.jpg",
  dj: "/photos/party-dj.jpg",
  handsUp: "/photos/party-warehouse.jpg",
  festival2: "/photos/party-garden.jpg",
  birthday: "/photos/party-cake.jpg",
  friends: "/photos/party-kitchen.jpg",
  theatre: "/photos/party-livingroom.jpg",
  party: "/photos/party-livingroom.jpg",
  sparkle: "/photos/party-rooftop.jpg",
  cinema: "/photos/party-staircase.jpg",
  mic: "/photos/party-getready.jpg",
  club: "/photos/party-club.jpg",
  crowd2: "/photos/party-daytime.jpg",
  workshop: "/photos/party-garden.jpg",
  dinner: "/photos/party-garden.jpg",
} as const;

export const AVATARS = [
  "/people/person-3.jpg",
  "/people/person-1.jpg",
  "/people/person-5.jpg",
  "/people/person-6.jpg",
  "/people/person-2.jpg",
  "/people/person-4.jpg",
];

export type Pillar = "discover" | "party" | "tickets" | "happen";

export type TicketTier = {
  id: string;
  name: string;
  pricePence: number;
  note?: string;
  remaining: number;
};

export type EventItem = {
  slug: string;
  title: string;
  subtitle?: string;
  category: string;
  city: string;
  venue: string;
  address: string;
  startsAt: string; // ISO UTC
  doors?: string;
  cover: string;
  gallery: string[];
  host: { name: string; avatar: string; verified: boolean };
  description: string;
  tags: string[];
  joined: number;
  ageRule: string;
  accessibility: string[];
  seating: "reserved" | "general";
  lineup?: { name: string; photo: string }[];
  tiers: TicketTier[];
  terms: string;
};

export const EVENTS: EventItem[] = [
  {
    slug: "winter-music-festival-2026",
    title: "Winter Music Festival",
    subtitle: "2026 Edition",
    category: "Festivals",
    city: "London",
    venue: "Roundhouse",
    address: "Chalk Farm Rd, London NW1 8EH",
    startsAt: "2026-12-19T18:00:00Z",
    doors: "17:30",
    cover: PHOTOS.festival,
    gallery: [PHOTOS.crowdHands, PHOTOS.stage, PHOTOS.confetti, PHOTOS.handsUp],
    host: { name: "Celiarn", avatar: AVATARS[5], verified: true },
    description:
      "A cozy, pressure-free night with great music and easygoing vibes. Meet new people, enjoy genuine moments 🤘 and let conversations flow naturally 🌿 A bright city hangout made for connection, comfort, and good energy ⚡",
    tags: ["Gathering", "Social", "Night Out", "Live Music"],
    lineup: [
      { name: "DJ Kalo", photo: "/people/person-7.jpg" },
      { name: "Rafi Sax", photo: "/people/person-8.jpg" },
      { name: "Nova b2b Iri", photo: "/people/person-6.jpg" },
    ],
    joined: 150,
    ageRule: "18+ · ID required",
    accessibility: ["Step-free access", "Accessible toilets", "Companion seats"],
    seating: "reserved",
    tiers: [
      { id: "royal", name: "Royal Circle", pricePence: 9900, remaining: 24 },
      { id: "stalls", name: "Stalls", pricePence: 6500, remaining: 88 },
      { id: "balcony", name: "Balcony", pricePence: 4200, remaining: 60 },
    ],
    terms:
      "Tickets are non-transferable. Full refund if the event is cancelled or postponed and you can't attend the new date.",
  },
  {
    slug: "malayalam-nights-manchester",
    title: "Malayalam Nights",
    subtitle: "Live in Manchester",
    category: "Concerts",
    city: "Manchester",
    venue: "Albert Hall",
    address: "27 Peter St, Manchester M2 5QR",
    startsAt: "2027-01-23T19:00:00Z",
    doors: "18:15",
    cover: PHOTOS.concert,
    gallery: [PHOTOS.band, PHOTOS.crowdLights, PHOTOS.stage],
    host: { name: "Kerala Arts UK", avatar: AVATARS[0], verified: true },
    description:
      "An evening of Malayalam film classics and new indie sounds, made happen by 200+ community requests. Families welcome in the stalls.",
    tags: ["Community", "Malayali", "Live Music"],
    joined: 212,
    ageRule: "All ages · Under 14s with an adult",
    accessibility: ["Step-free access", "Hearing loop"],
    seating: "reserved",
    tiers: [
      { id: "royal", name: "Premium", pricePence: 5500, remaining: 30 },
      { id: "stalls", name: "Stalls", pricePence: 3500, remaining: 110 },
      { id: "balcony", name: "Balcony", pricePence: 2200, remaining: 70 },
    ],
    terms: "Refunds available up to 7 days before the event.",
  },
  {
    slug: "after-dark-dj-sessions",
    title: "After Dark",
    subtitle: "DJ Sessions",
    category: "Nightlife",
    city: "Bristol",
    venue: "Motion",
    address: "74-78 Avon St, Bristol BS2 0PX",
    startsAt: "2026-12-12T22:00:00Z",
    cover: PHOTOS.dj,
    gallery: [PHOTOS.club, PHOTOS.djLights],
    host: { name: "Low Frequency", avatar: AVATARS[2], verified: true },
    description: "Six hours of house and garage across two rooms. No phones on the dancefloor, just the music.",
    tags: ["Nightlife", "House", "Garage"],
    lineup: [
      { name: "Low Freq", photo: "/people/person-4.jpg" },
      { name: "Mira K", photo: "/people/person-1.jpg" },
    ],
    joined: 480,
    ageRule: "18+ · ID required",
    accessibility: ["Step-free access"],
    seating: "general",
    tiers: [
      { id: "early", name: "Early bird", pricePence: 1500, remaining: 0, note: "Sold out" },
      { id: "ga", name: "General admission", pricePence: 2200, remaining: 140 },
      { id: "late", name: "After 1am", pricePence: 1200, remaining: 80 },
    ],
    terms: "No re-entry. Refunds only if the event is cancelled.",
  },
  {
    slug: "laugh-lines-comedy",
    title: "Laugh Lines",
    subtitle: "Stand-up Showcase",
    category: "Comedy",
    city: "Edinburgh",
    venue: "The Stand",
    address: "5 York Pl, Edinburgh EH1 3EB",
    startsAt: "2026-12-05T20:00:00Z",
    cover: PHOTOS.theatre,
    gallery: [PHOTOS.mic],
    host: { name: "Stand Up North", avatar: AVATARS[1], verified: true },
    description: "Five fresh comics, one host, zero heckling (okay, maybe a bit).",
    tags: ["Comedy", "Night Out"],
    joined: 64,
    ageRule: "16+",
    accessibility: ["Accessible toilets"],
    seating: "general",
    tiers: [{ id: "ga", name: "General admission", pricePence: 1400, remaining: 36 }],
    terms: "Refunds up to 48 hours before showtime.",
  },
  {
    slug: "midnight-screening-classics",
    title: "Midnight Classics",
    subtitle: "Cult Cinema Night",
    category: "Cinema",
    city: "Leeds",
    venue: "Hyde Park Picture House",
    address: "73 Brudenell Rd, Leeds LS6 1JD",
    startsAt: "2026-12-13T23:30:00Z",
    cover: PHOTOS.cinema,
    gallery: [PHOTOS.cinema],
    host: { name: "Reel North", avatar: AVATARS[3], verified: false },
    description: "A double bill of cult classics on 35mm, with popcorn and a pre-show quiz.",
    tags: ["Cinema", "Late Night"],
    joined: 38,
    ageRule: "15+",
    accessibility: ["Wheelchair spaces", "Subtitled"],
    seating: "reserved",
    tiers: [
      { id: "royal", name: "Recliner", pricePence: 1800, remaining: 10 },
      { id: "stalls", name: "Classic", pricePence: 1100, remaining: 60 },
      { id: "balcony", name: "Front rows", pricePence: 800, remaining: 20 },
    ],
    terms: "Refunds up to 24 hours before showtime.",
  },
  {
    slug: "street-food-social",
    title: "Street Food Social",
    subtitle: "Winter Market",
    category: "Food",
    city: "Birmingham",
    venue: "Digbeth Dining Club",
    address: "Lower Trinity St, Birmingham B9 4AG",
    startsAt: "2026-12-06T17:00:00Z",
    cover: PHOTOS.dinner,
    gallery: [PHOTOS.friends],
    host: { name: "Digbeth Eats", avatar: AVATARS[4], verified: true },
    description: "Twelve traders, two DJs and heaters everywhere. Free entry. Pay as you eat.",
    tags: ["Food", "Free", "Social"],
    joined: 900,
    ageRule: "All ages",
    accessibility: ["Step-free access"],
    seating: "general",
    tiers: [{ id: "free", name: "Free entry", pricePence: 0, remaining: 400 }],
    terms: "Free registration. Entry subject to capacity.",
  },
];

export const CATEGORIES = [
  "All",
  "Concerts",
  "Festivals",
  "Nightlife",
  "Comedy",
  "Cinema",
  "Theatre",
  "Community",
  "Food",
  "Workshops",
  "Students",
  "Sports",
];

export const CITIES = ["London", "Manchester", "Birmingham", "Bristol", "Leeds", "Edinburgh", "Glasgow", "Cardiff", "Belfast"];

export function getEvent(slug: string) {
  return EVENTS.find((e) => e.slug === slug);
}

/* ---------- Reverse marketplace (Make Events Happen) ---------- */

export type Proposal = {
  id: string;
  organiser: string;
  verified: boolean;
  venue: string;
  date: string;
  pricePence: number;
  capacity: number;
  minSales: number;
  votes: number;
  expires: string;
};

export type EventRequest = {
  id: string;
  title: string;
  city: string;
  cover: string;
  createdBy: string;
  interested: number;
  uniqueVoters: number;
  status: "gathering" | "proposals" | "confirmed";
  summary: string;
  dateVotes: { label: string; votes: number }[];
  budgetVotes: { label: string; votes: number }[];
  weekly: number[];
  proposals: Proposal[];
};

export const REQUESTS: EventRequest[] = [
  {
    id: "malayalam-concert-manchester",
    title: "Malayalam live concert in Manchester",
    city: "Manchester",
    cover: PHOTOS.band,
    createdBy: "Anu P.",
    interested: 200,
    uniqueVoters: 140,
    status: "proposals",
    summary:
      "There's never been a proper Malayalam concert up north. Let's show organisers there's an audience — vote on dates, budget and venue size.",
    dateVotes: [
      { label: "Jan", votes: 32 },
      { label: "Feb", votes: 58 },
      { label: "Mar", votes: 41 },
      { label: "Apr", votes: 9 },
    ],
    budgetVotes: [
      { label: "£15–25", votes: 46 },
      { label: "£25–40", votes: 71 },
      { label: "£40–60", votes: 19 },
      { label: "£60+", votes: 4 },
    ],
    weekly: [12, 26, 41, 63, 92, 130, 168, 200],
    proposals: [
      {
        id: "p1",
        organiser: "Kerala Arts UK",
        verified: true,
        venue: "Albert Hall, 1,900 cap.",
        date: "Sat 21 Feb 2027",
        pricePence: 3500,
        capacity: 1900,
        minSales: 600,
        votes: 88,
        expires: "Closes 15 Dec",
      },
      {
        id: "p2",
        organiser: "Northern Beats Live",
        verified: true,
        venue: "O2 Ritz, 1,500 cap.",
        date: "Sat 14 Mar 2027",
        pricePence: 2800,
        capacity: 1500,
        minSales: 500,
        votes: 52,
        expires: "Closes 15 Dec",
      },
    ],
  },
  {
    id: "silent-disco-glasgow",
    title: "Silent disco on a boat, Glasgow",
    city: "Glasgow",
    cover: PHOTOS.club,
    createdBy: "Callum R.",
    interested: 86,
    uniqueVoters: 61,
    status: "gathering",
    summary: "Three channels, one boat, the Clyde at night. Who's in?",
    dateVotes: [
      { label: "May", votes: 12 },
      { label: "Jun", votes: 30 },
      { label: "Jul", votes: 19 },
    ],
    budgetVotes: [
      { label: "£10–20", votes: 28 },
      { label: "£20–30", votes: 25 },
      { label: "£30+", votes: 8 },
    ],
    weekly: [4, 9, 20, 35, 52, 70, 86],
    proposals: [],
  },
  {
    id: "anime-film-marathon-leeds",
    title: "Studio anime film marathon, Leeds",
    city: "Leeds",
    cover: PHOTOS.cinema,
    createdBy: "Priya S.",
    interested: 143,
    uniqueVoters: 97,
    status: "gathering",
    summary: "An all-day marathon with breaks for ramen. Big screen, proper sound.",
    dateVotes: [
      { label: "Feb", votes: 40 },
      { label: "Mar", votes: 38 },
      { label: "Apr", votes: 19 },
    ],
    budgetVotes: [
      { label: "£10–20", votes: 51 },
      { label: "£20–30", votes: 39 },
      { label: "£30+", votes: 7 },
    ],
    weekly: [10, 22, 48, 77, 101, 125, 143],
    proposals: [],
  },
];

export function getRequest(id: string) {
  return REQUESTS.find((r) => r.id === id);
}

/* ---------- Venue layout for District-style seat map ---------- */

export type SeatState = "available" | "sold" | "blocked";
export type Seat = { id: string; row: string; number: number; state: SeatState; accessible?: boolean } | null;
export type SeatSection = { tierId: string; rows: { row: string; seats: Seat[] }[] };

/** Deterministic pseudo-random so the demo map is stable between renders. */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function buildRow(row: string, count: number, aisleAfter: number[], soldRate: number, seed: number, accessibleIdx: number[] = []): Seat[] {
  const seats: Seat[] = [];
  let n = count;
  for (let i = 0; i < count; i++) {
    const r = rand(seed + i);
    seats.push({
      id: `${row}${n}`,
      row,
      number: n,
      state: r < soldRate ? "sold" : "available",
      accessible: accessibleIdx.includes(i),
    });
    n--;
    if (aisleAfter.includes(i + 1)) seats.push(null);
  }
  return seats;
}

export function buildLayout(): SeatSection[] {
  return [
    {
      tierId: "balcony",
      rows: ["P", "O", "N"].map((r, i) => ({ row: r, seats: buildRow(r, 18, [4, 14], 0.35, 10 + i * 31) })),
    },
    {
      tierId: "royal",
      rows: ["M", "L", "K"].map((r, i) => ({ row: r, seats: buildRow(r, 18, [4, 14], 0.45, 100 + i * 17) })),
    },
    {
      tierId: "stalls",
      rows: ["J", "H", "G", "F", "E", "D", "C", "B", "A"].map((r, i) => ({
        row: r,
        seats: buildRow(r, 18, [4, 14], 0.28, 300 + i * 13, r === "A" ? [0, 1, 16, 17] : []),
      })),
    },
  ];
}

/* ---------- Formatting (en-GB, Europe/London) ---------- */

export const gbp = (pence: number) =>
  pence === 0
    ? "Free"
    : new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: pence % 100 ? 2 : 0 }).format(pence / 100);

export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", ...opts }).format(new Date(iso));

export const fmtTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(iso))
    .toUpperCase();

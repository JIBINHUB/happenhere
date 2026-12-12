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
  dj: "/photos/real-dj.jpg",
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
  dinner: "/photos/real-market.jpg",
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
  /** Picture for cards, rails, stories and tickets when the cover is a full poster with its own text. */
  thumb?: string;
  /** Width / height of the cover. When set, desktop shows the whole photo at this shape instead of cropping it to the screen height. */
  coverAspect?: number;
  gallery: string[];
  host: { name: string; avatar: string; verified: boolean };
  description: string;
  /** Longer "About the event" copy: headings, paragraphs and lists. Falls back to description. */
  about?: { h?: string; p?: string; li?: string[] }[];
  tags: string[];
  joined: number;
  ageRule: string;
  accessibility: string[];
  seating: "reserved" | "general";
  lineup?: { name: string; photo?: string; role?: string }[];
  tiers: TicketTier[];
  terms: string;
  /** Open for booking. Events without it show as "coming soon", blurred. */
  onSale?: boolean;
  /** Shown first in every home rail and story row. */
  featured?: boolean;
  /** One performance only (no demo extra dates in the seat picker). */
  singleShow?: boolean;
  /** Seat plan to use in the seat picker; defaults to the demo theatre. */
  seatPlan?: "quad" | "simple" | "custom";
  /** Layout designed in a dashboard (used when seatPlan is "custom"). */
  seatMap?: SeatMap;
  /** Changes to a built-in venue plan made in a dashboard: seats taken out (a gap) and wheelchair spaces. */
  layoutEdits?: { removed: string[]; accessible: string[] };
  /** Prices go by age, not by seat: seats are picked per section and priced by the ticket counts chosen. */
  agePricing?: boolean;
  /** Organiser's own artwork: the full programme poster, ticket designs and the venue seating plan. */
  poster?: string;
  ticketArt?: { tierId: string; src: string }[];
  seatPlanImage?: string;
  contact?: string[];
  /** Short deals shown under "Offers for you": a headline and one line of detail. */
  offers?: { title: string; note: string }[];
};

export const EVENTS: EventItem[] = [
  {
    slug: "magic-star-night-2027",
    title: "Magic Star Night",
    subtitle: "Family Entertainment Show",
    category: "Concerts",
    city: "Plymouth",
    venue: "Plymouth Marjon University Hall",
    address: "Plymouth Marjon University, Plymouth PL6 8BH",
    startsAt: "2027-01-10T16:00:00Z",
    cover: "/events/magic-star-night/poster-sky.jpg",
    thumb: "/events/magic-star-night/cover.jpg",
    coverAspect: 1500 / 2000,
    gallery: [],
    host: { name: "Devon Star Limited", avatar: "/events/magic-star-night/samraj.jpg", verified: true },
    description:
      "Devon Star Limited, in association with Mallu S Wheels UK, presents a family entertainment show: the magic of Magician Samraj, playback singer Anwar Sadath and Idea Star Singer winner Soniya, with music, dance and magic on one stage.",
    about: [
      { p: "One night. Endless wonders. Unforgettable memories." },
      { p: "Plymouth, get ready for an extraordinary night of magic, music and entertainment. Devon Star Limited, in association with Mallu S Wheels UK, presents Magic Star Night 2027, a celebration bringing together spectacular magic, live music, dance and entertainment under one roof." },
      { p: "Get ready for an unforgettable evening where imagination meets entertainment, with an exciting line-up of talented performers and spectacular experiences for the whole family." },
      { h: "The line-up" },
      { li: ["Samraj, the master of illusions", "Anwar Sadath, playback singer", "Soniya, Idea Star Singer winner"] },
    ],
    tags: ["Family", "Magic", "Live Music", "Dance", "Malayali"],
    lineup: [
      { name: "Magician Samraj", role: "Magician", photo: "/events/magic-star-night/lineup-samraj.jpg" },
      { name: "Anwar Sadath", role: "Playback singer", photo: "/events/magic-star-night/lineup-anwar.jpg" },
      { name: "Soniya", role: "Idea Star Singer winner", photo: "/events/magic-star-night/lineup-soniya.jpg" },
    ],
    joined: 320,
    ageRule: "All ages · Child tickets 5 to 12",
    accessibility: [],
    seating: "reserved",
    featured: true,
    onSale: true,
    singleShow: true,
    seatPlan: "quad",
    agePricing: true,
    tiers: [
      { id: "vip", name: "VIP", pricePence: 3000, note: "Front row AA, by the stage", remaining: 7 },
      { id: "adult", name: "Adults", pricePence: 2000, note: "13 years and above", remaining: 90 },
      { id: "child", name: "Child", pricePence: 1500, note: "5 to 12 years", remaining: 90 },
    ],
    contact: ["07458 320740", "07770 647101"],
    offers: [
      { title: "Child tickets £15", note: "Ages 5 to 12 · £5 less than an adult ticket" },
      { title: "No booking fees", note: "The price you see is the price you pay" },
      { title: "VIP row for £30", note: "Row AA, right in front of the stage" },
    ],
    terms: "Each ticket admits one. Child tickets are for ages 5 to 12; adult tickets for 13 and above.",
  },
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

export const CITIES = ["London", "Plymouth", "Manchester", "Birmingham", "Bristol", "Leeds", "Edinburgh", "Glasgow", "Cardiff", "Belfast"];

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
export type Seat = { id: string; row: string; number: number; state: SeatState; accessible?: boolean; /** No seat here (pillar, gap): keeps the space only. */ hidden?: boolean } | null;
/** A block of seats inside a row, `cols` seats wide, so blocks line up from row to row; or a label such as "Control room". */
export type SeatBlock = { seats: Seat[]; cols: number; align: "start" | "center" | "end" } | { label: string; cols: number };
export type SeatSection = { tierId: string; title?: string; rows: { row: string; seats: Seat[]; blocks?: SeatBlock[] }[] };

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

/**
 * The Quad Theatre (Plymouth Marjon University) as set out for Magic Star Night. Stage is below row AA.
 * Front of house: VIP row AA, then Economy rows BB to HH (12 seats each). Behind them the theatre's
 * own rows A to L, seat for seat from the venue's plan. Sold seats are as the organiser reported them.
 */
function quadLayout(): SeatSection[] {
  const run = (row: string, from: number, to: number, sold = false, tag = ""): Seat[] =>
    Array.from({ length: to - from + 1 }, (_, i) => ({ id: `${row}${from + i}${tag}`, row, number: from + i, state: sold ? ("sold" as const) : ("available" as const) }));
  const row = (r: string, left: Seat[], centre: Seat[], right: Seat[], C = 14, L = 7) => ({
    row: r,
    seats: [...left, null, ...centre, null, ...right],
    blocks: [
      { seats: left, cols: L, align: "end" as const },
      { seats: centre, cols: C, align: "center" as const },
      { seats: right, cols: L, align: "start" as const },
    ],
  });
  // A to E: 6 + 12 + 6, the centre split in small groups as on the venue plan
  const sideCentreSide = (r: string, sold: boolean) =>
    row(r, run(r, 1, 6, sold), [...run(r, 7, 8, sold), null, ...run(r, 9, 12, sold), null, ...run(r, 13, 16, sold), null, ...run(r, 17, 18, sold)], run(r, 19, 24, sold));
  const front = (r: string, sold: (n: number) => boolean) => {
    const seats = Array.from({ length: 12 }, (_, i): Seat => ({ id: `${r}${i + 1}`, row: r, number: i + 1, state: sold(i + 1) ? "sold" : "available" }));
    return { row: r, seats, blocks: [{ cols: 7, label: "" }, { seats, cols: 14, align: "center" as const }, { cols: 7, label: "" }] };
  };
  const rear = (r: string, label = "") => {
    const left = run(r, 1, 7, false, " left"), right = run(r, 1, 7, false, " right");
    return {
      row: r,
      seats: [...left, ...right],
      blocks: [
        { seats: left, cols: 7, align: "end" as const },
        { label, cols: 14 },
        { seats: right, cols: 7, align: "start" as const },
      ],
    };
  };
  return [
    {
      tierId: "adult",
      title: "Stalls",
      rows: [
        rear("L", "Control room"),
        rear("K"),
        row("J", [], run("J", 1, 13), []),
        row("H", run("H", 1, 5), run("H", 6, 18), run("H", 19, 21)),
        row("G", run("G", 1, 3), run("G", 4, 16), run("G", 17, 21)),
        row("F", run("F", 1, 6, true), run("F", 7, 19, true), run("F", 20, 25, true)),
        ...["E", "D", "C", "B", "A"].map((r) => sideCentreSide(r, true)),
      ],
    },
    {
      tierId: "adult",
      title: "Economy",
      rows: [...["HH", "GG", "FF", "EE", "DD", "CC"].map((r) => front(r, () => true)), front("BB", (n) => n >= 4 && n <= 8)],
    },
    {
      tierId: "vip",
      title: "VIP",
      rows: [front("AA", (n) => n <= 5)],
    },
  ];
}

/** Plain hall for events made in the owner dashboard: VIP rows at the front when there's a VIP price. */
function simpleLayout(capacity: number, vip: boolean): SeatSection[] {
  const perRow = capacity > 240 ? 20 : capacity > 120 ? 16 : 12;
  const rowCount = Math.max(1, Math.min(26, Math.ceil(capacity / perRow)));
  const names = Array.from({ length: rowCount }, (_, i) => String.fromCharCode(65 + i)); // A is the front row
  const aisles = perRow >= 16 ? [4, perRow - 4] : [3, perRow - 3];
  const rowOf = (r: string) => ({ row: r, seats: buildRow(r, perRow, aisles, 0, 0) });
  const vipRows = vip ? names.slice(0, Math.min(2, Math.max(1, rowCount - 1))) : [];
  const rest = names.filter((n) => !vipRows.includes(n));
  const sections: SeatSection[] = [];
  if (rest.length) sections.push({ tierId: "standard", rows: [...rest].reverse().map(rowOf) });
  if (vipRows.length) sections.push({ tierId: "vip", title: "VIP", rows: [...vipRows].reverse().map(rowOf) });
  return sections;
}

/** Applies dashboard changes to a built-in plan; seat ids never change. */
function withEdits(sections: SeatSection[], edits?: EventItem["layoutEdits"]): SeatSection[] {
  if (!edits || (!edits.removed.length && !edits.accessible.length)) return sections;
  const removed = new Set(edits.removed), accessible = new Set(edits.accessible);
  const fix = (s: Seat): Seat => {
    if (!s) return s;
    if (removed.has(s.id)) return { ...s, state: "blocked", hidden: true };
    return accessible.has(s.id) ? { ...s, accessible: true } : s;
  };
  return sections.map((sec) => ({
    ...sec,
    rows: sec.rows.map((r) => {
      const seats = r.seats.map(fix);
      // blocks hold the same seat objects as `seats`, so rebuild them from the fixed list
      const byId = new Map(seats.filter((x): x is NonNullable<Seat> => !!x).map((x) => [x.id, x]));
      const blocks = r.blocks?.map((b) => ("seats" in b ? { ...b, seats: b.seats.map((x) => (x ? byId.get(x.id) ?? x : x)) } : b));
      return { ...r, seats, blocks };
    }),
  }));
}

export function buildLayout(plan?: EventItem["seatPlan"], ev?: Pick<EventItem, "tiers" | "seatMap" | "layoutEdits">): SeatSection[] {
  if (plan === "quad") return withEdits(quadLayout(), ev?.layoutEdits);
  if (plan === "custom" && ev?.seatMap) return compileSeatMap(ev.seatMap).sections;
  if (plan === "simple") {
    const total = (ev?.tiers ?? []).reduce((n, t) => n + t.remaining, 0) || 100;
    return simpleLayout(total, !!ev?.tiers.some((t) => t.id === "vip"));
  }
  return withEdits([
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
  ], ev?.layoutEdits);
}

/** Performances offered in the seat picker: the event night, plus demo extra dates for the sample events. */
export function performancesFor(e: Pick<EventItem, "startsAt" | "singleShow">): string[] {
  if (e.singleShow) return [e.startsAt];
  const base = new Date(e.startsAt).getTime();
  return [0, 1, 2].flatMap((d) => [0, 3].map((h) => new Date(base + d * 864e5 + h * 36e5).toISOString())).slice(0, 5);
}

/** An event row from the owner dashboard (Supabase), shaped like the built-in events. */
export type DbEvent = {
  slug: string; title: string; subtitle: string; category: string; city: string; venue: string; address: string;
  starts_at: string; seating: "reserved" | "general"; price_pence: number; vip_price_pence: number | null; capacity: number;
  organiser: string; description: string; image: string; on_sale?: boolean; organiser_id?: string | null; seat_map?: SeatMap | null;
  /** Built into the website: `details` holds its full design (poster, line-up, prices, venue plan). */
  builtin?: boolean; details?: EventItem | null;
};

/* ---------- Seat layouts designed in the dashboards ---------- */

export type SeatZone = { id: string; name: string; price_pence: number; color: string };
/** A band of rows, counted from the stage backwards. `blocks` are seats per block left to right, with aisles between. */
export type SeatMapSection = { id: string; name: string; zone: string; rows: number; blocks: number[]; numbering: "ltr" | "rtl" };
export type SeatMap = { v: 1; zones: SeatZone[]; sections: SeatMapSection[]; removed: string[]; accessible: string[] };

/** Row names from the front: A to Z, then AA, BB, CC… */
export const rowName = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(65 + (i % 26)).repeat(Math.floor(i / 26) + 1));

/**
 * Turns a designed layout into seat-map sections (listed back to front, like the built-in plans) and counts
 * seats per zone. Seat numbers run across the whole row, so seat ids (row + number) stay unique.
 */
export function compileSeatMap(map: SeatMap) {
  const removed = new Set(map.removed), accessible = new Set(map.accessible);
  const counts: Record<string, number> = {};
  let rowIndex = 0;
  const front: SeatSection[] = map.sections.map((sec) => {
    const width = sec.blocks.reduce((a, b) => a + b, 0);
    const rows = Array.from({ length: sec.rows }, () => {
      const row = rowName(rowIndex++);
      let pos = 0;
      const blocks = sec.blocks.map((n, bi) => {
        const seats: Seat[] = Array.from({ length: n }, () => {
          const number = sec.numbering === "rtl" ? width - pos : pos + 1;
          pos++;
          const id = `${row}${number}`;
          if (removed.has(id)) return { id: `${id}-gap`, row, number, state: "blocked" as const, hidden: true };
          counts[sec.zone] = (counts[sec.zone] ?? 0) + 1;
          return { id, row, number, state: "available" as const, accessible: accessible.has(id) };
        });
        const align = sec.blocks.length === 1 ? ("center" as const) : bi === 0 ? ("end" as const) : bi === sec.blocks.length - 1 ? ("start" as const) : ("center" as const);
        return { seats, cols: n, align };
      });
      return { row, seats: blocks.flatMap((b, i) => (i ? [null, ...b.seats] : b.seats)), blocks };
    });
    return { tierId: sec.zone, title: sec.name, rows: rows.reverse() };
  });
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { sections: front.reverse(), counts, total };
}

export function dbToEvent(d: DbEvent): EventItem {
  // Built-in event: keep its design, take the parts that can be edited in a dashboard from the database
  if (d.details) {
    const base = d.details;
    return {
      ...base,
      title: d.title, subtitle: d.subtitle || undefined, category: d.category, city: d.city, venue: d.venue,
      address: d.address || base.address, startsAt: new Date(d.starts_at).toISOString(),
      description: d.description || base.description, cover: d.image || base.cover,
      host: { ...base.host, name: d.organiser || base.host.name }, onSale: !!d.on_sale,
    };
  }
  if (d.seating === "reserved" && d.seat_map?.sections?.length) {
    const { counts } = compileSeatMap(d.seat_map);
    const base = dbToEvent({ ...d, seat_map: null, vip_price_pence: null });
    return {
      ...base,
      seatPlan: "custom",
      seatMap: d.seat_map,
      tiers: d.seat_map.zones.filter((z) => counts[z.id]).map((z) => ({ id: z.id, name: z.name, pricePence: z.price_pence, remaining: counts[z.id] })),
    };
  }
  const vip = d.seating === "reserved" && d.vip_price_pence != null;
  const vipSeats = vip ? Math.min(d.capacity - 1, (d.capacity > 240 ? 20 : d.capacity > 120 ? 16 : 12) * 2) : 0;
  return {
    slug: d.slug,
    title: d.title,
    subtitle: d.subtitle || undefined,
    category: d.category,
    city: d.city,
    venue: d.venue,
    address: d.address || `${d.venue}, ${d.city}`,
    startsAt: new Date(d.starts_at).toISOString(),
    cover: d.image || PHOTOS.crowdLights,
    gallery: [],
    host: { name: d.organiser, avatar: AVATARS[0], verified: true },
    description: d.description || `${d.title} at ${d.venue}, ${d.city}.`,
    tags: [d.category],
    joined: 0,
    ageRule: "All ages",
    accessibility: [],
    seating: d.seating,
    tiers: [
      ...(vip ? [{ id: "vip", name: "VIP", pricePence: d.vip_price_pence!, remaining: vipSeats }] : []),
      { id: "standard", name: d.seating === "reserved" ? "Standard" : "General admission", pricePence: d.price_pence, remaining: d.capacity - vipSeats },
    ],
    terms: "Tickets are non-refundable unless the event is cancelled. Please bring your ticket on your phone.",
    onSale: true,
    singleShow: true,
    seatPlan: d.seating === "reserved" ? "simple" : undefined,
  };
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

/** City shown first: where the first open (on-sale) event is happening. */
export const DEFAULT_CITY = EVENTS.find((e) => e.onSale)?.city ?? "London";

/** Built-in events (database version when there is one, else the copy in the code), then the other dashboard events. */
export function mergeEvents(rows: DbEvent[]): EventItem[] {
  const bySlug = new Map(rows.map((d) => [d.slug, d]));
  return [
    ...EVENTS.map((e) => (bySlug.has(e.slug) ? dbToEvent(bySlug.get(e.slug)!) : e)),
    ...rows.filter((d) => !EVENTS.some((e) => e.slug === d.slug)).map(dbToEvent),
  ];
}

/** Big-name UK shows for the home page "Artists on tour" row, and their photo credits (shown in the footer). */
export const filePage = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`;

/**
 * "Artists on tour in the UK": real announced UK shows, biggest names first, then the acts on
 * Brittix events. Dates, venues and tour names come from the official announcements linked on
 * each card; times are only shown where the listing gives one. Photos are openly licensed
 * Wikimedia Commons images, credited in the footer; each is kept on our site as a small square WebP in /public/artists so the row loads fast. Brittix acts use their event poster.
 */
export type Artist = {
  name: string;
  genre: string;
  tour: string;
  /** ISO date; `time` says whether the listing gives a start time. */
  show: string;
  time?: boolean;
  venue: string;
  city: string;
  hue: string;
  /** Commons file and its credit. */
  file?: string;
  by?: string;
  licence?: string;
  /** Local photo for acts on Brittix events. */
  img?: string;
  /** Where the date comes from (external), or the Brittix event page. */
  source?: string;
  href?: string;
};

// Ordered by fan base, biggest first.
const LIST: Artist[] = [
  { name: "Harry Styles", genre: "Pop", tour: "Together, Together Tour", show: "2027-08-25T12:00:00Z", venue: "Wembley Stadium", city: "London", file: "HarryStylesWembley170623_(65_of_93)_(52982678051)_(cropped_2).jpg", by: "Raph_PH", licence: "CC BY 2.0", source: "https://discover.ticketmaster.co.uk/news/harry-styles-announces-2027-uk-tour-dates-80131/", hue: "from-[#7b2ff7] to-[#f012b4]" },
  { name: "Shreya Ghoshal", genre: "Bollywood · Playback", tour: "The Unstoppable Tour", show: "2027-06-04T17:30:00Z", time: true, venue: "The O2", city: "London", file: "Shreya_Ghoshal_Behindwoods_Gold_Icons_Awards_2023_(cropped).jpg", by: "Behindwoods", licence: "CC BY-SA 3.0", source: "https://www.theo2.co.uk/events/detail/shreya-ghoshal", hue: "from-[#f012b4] to-[#ff9a5e]" },
  { name: "Foo Fighters", genre: "Rock", tour: "2027 Stadium Tour", show: "2027-09-09T12:00:00Z", venue: "Wembley Stadium", city: "London", file: "FoosDublin210819-6_(48620330261)_(cropped).jpg", by: "Raph_PH", licence: "CC BY 2.0", source: "https://www.popscoop.org/2026/11/16/foo-fighters-announce-major-2027-uk-and-european-tour-including-two-wembley-stadium-shows/", hue: "from-[#2f8cff] to-[#7b2ff7]" },
  { name: "Udit Narayan", genre: "Bollywood · Playback", tour: "Live in London", show: "2026-12-20T12:00:00Z", venue: "OVO Arena Wembley", city: "London", file: "Udit-Narayan-2019.jpg", by: "Bollywood Hungama", licence: "CC BY-SA 3.0", source: "https://www.bandsintown.com/a/67484-udit-narayan", hue: "from-[#ff9a5e] to-[#f012b4]" },
  { name: "Jubin Nautiyal", genre: "Bollywood · Pop", tour: "Live in London", show: "2026-12-13T12:00:00Z", venue: "OVO Arena Wembley", city: "London", file: "Jubin_Nauityal_at_the_Good_Homes_Awards_2015.jpg", by: "Bollywood Hungama", licence: "CC BY 3.0", source: "https://www.ovoarena.co.uk/events/detail/jubin-nautiyal-1", hue: "from-[#14b8a6] to-[#2f8cff]" },
  { name: "Sam Fender", genre: "Indie rock", tour: "Proper Massive Stadium Tour", show: "2027-06-18T12:00:00Z", venue: "Wembley Stadium", city: "London", file: "Boardmaster21_(67)_(51386236113)_(cropped)_2.jpg", by: "Raph_PH", licence: "CC BY 2.0", source: "https://www.musicweek.com/live/read/sam-fender-to-play-2027-stadium-tour-including-wembley-dates-with-album-pre-orders-now-open/095303", hue: "from-[#7b2ff7] to-[#2f8cff]" },
];


/** Local, pre-sized copy of each photo: /public/artists/<name>.webp (320 × 320). */
const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const STARS: Artist[] = LIST.map((a) => ({ ...a, img: `/artists/${slug(a.name)}.webp` }));

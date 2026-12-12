/**
 * Iconly-style icon set: soft rounded strokes (1.7px) with a matching Bold (filled) variant.
 * Navigation uses Light when inactive and Bold when active.
 */
type P = { className?: string; size?: number; bold?: boolean };

const svg = (size = 22) => ({ width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true as const });
const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const solid = { fill: "currentColor", fillRule: "evenodd" as const, clipRule: "evenodd" as const };

/* ---------- Navigation icons (Light + Bold) ---------- */

const HOME = "M10.6 4.1Q12 3 13.4 4.1L19.6 9Q20.5 9.7 20.3 10.8L19.1 18.8Q18.9 20.5 17.2 20.5H6.8Q5.1 20.5 4.9 18.8L3.7 10.8Q3.5 9.7 4.4 9Z";
const DOOR = "M9.6 20.5V17A2.4 2.4 0 0 1 14.4 17V20.5";
export const IHome = ({ className, size, bold }: P) => (
  <svg {...svg(size)} className={className}>
    {bold ? <path {...solid} d={`${HOME} ${DOOR}Z`} /> : <><path {...line} d={HOME} /><path {...line} d={DOOR} /></>}
  </svg>
);

const CIRCLE = "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z";
const DIAMOND = "M15.3 8.7L13.6 13.6L8.7 15.3L10.4 10.4Z";
export const ICompass = ({ className, size, bold }: P) => (
  <svg {...svg(size)} className={className}>
    {bold ? <path {...solid} d={`${CIRCLE} ${DIAMOND}`} /> : <><path {...line} d={CIRCLE} /><path {...line} d={DIAMOND} /></>}
  </svg>
);

const TICKET = "M3.8 7.6A2.6 2.6 0 0 1 6.4 5h11.2a2.6 2.6 0 0 1 2.6 2.6v1.6a2.4 2.4 0 0 0 0 4.8v1.6A2.6 2.6 0 0 1 17.6 18.6H6.4a2.6 2.6 0 0 1-2.6-2.6v-1.6a2.4 2.4 0 0 0 0-4.8z";
export const ITicket = ({ className, size, bold }: P) => (
  <svg {...svg(size)} className={className}>
    {bold ? (
      <path {...solid} d={`${TICKET} M13.3 7.6h1.4v1.8h-1.4z M13.3 10.9h1.4v1.8h-1.4z M13.3 14.2h1.4v1.8h-1.4z`} />
    ) : (
      <>
        <path {...line} d={TICKET} />
        <path {...line} d="M14 8v1.2M14 11.2v1.2M14 14.4v1.2" />
      </>
    )}
  </svg>
);

// Party popper — Iconly-style: rounded cone + streamers and confetti dots
const CONE = "M3.95 19.2l3.55-9.95a1.15 1.15 0 0 1 1.9-.42l5.67 5.67a1.15 1.15 0 0 1-.42 1.9L4.7 19.95a.6.6 0 0 1-.75-.75z";
export const IParty = ({ className, size, bold }: P) => (
  <svg {...svg(size)} className={className}>
    {bold ? (
      <path {...solid} stroke="currentColor" strokeWidth={1} strokeLinejoin="round" d={CONE} />
    ) : (
      <>
        <path {...line} d={CONE} />
        <path {...line} d="M6.6 13.1l4.3 4.3" />
      </>
    )}
    <path {...line} d="M13.2 9.8c1.2-1.6 1.3-3.5.1-5.3M14.6 11.3c1.6-1.1 3.6-1.3 5.4-.2" />
    <path {...line} strokeWidth={2.6} d="M17.6 5.6h.01M20.3 7.9h.01M10.4 4.2h.01M20 14.4h.01" />
  </svg>
);

const SQUARE = "M7.2 3.5h9.6a3.7 3.7 0 0 1 3.7 3.7v9.6a3.7 3.7 0 0 1-3.7 3.7H7.2a3.7 3.7 0 0 1-3.7-3.7V7.2a3.7 3.7 0 0 1 3.7-3.7z";
export const IChart = ({ className, size, bold }: P) => (
  <svg {...svg(size)} className={className}>
    {bold ? (
      <path {...solid} d={`${SQUARE} M7.3 12.3a.85.85 0 0 1 1.7 0v3.4a.85.85 0 0 1-1.7 0z M11.15 8.3a.85.85 0 0 1 1.7 0v7.4a.85.85 0 0 1-1.7 0z M15 10.3a.85.85 0 0 1 1.7 0v5.4a.85.85 0 0 1-1.7 0z`} />
    ) : (
      <>
        <path {...line} d={SQUARE} />
        <path {...line} d="M8.15 15.7v-3.4M12 15.7V8.3M15.85 15.7v-5.4" />
      </>
    )}
  </svg>
);

const HORN = "M4 10.3v3.4a1.8 1.8 0 0 0 1.8 1.8h1.4l8.9 3.9a1.1 1.1 0 0 0 1.5-1V5.6a1.1 1.1 0 0 0-1.5-1L7.2 8.5H5.8A1.8 1.8 0 0 0 4 10.3z";
export const IMegaphone = ({ className, size, bold }: P) => (
  <svg {...svg(size)} className={className}>
    <path {...(bold ? { ...solid, stroke: "currentColor", strokeWidth: 1.2, strokeLinejoin: "round" as const } : line)} d={HORN} />
    <path {...line} d="M7.6 15.8l1 3.7M20.6 10v4" />
  </svg>
);

const USER_HEAD = "M12 3.5a4 4 0 1 0 0 8a4 4 0 1 0 0-8z";
const USER_BODY = "M5 19.2c0-2.6 3.1-4.2 7-4.2s7 1.6 7 4.2c0 .8-.6 1.3-1.4 1.3H6.4c-.8 0-1.4-.5-1.4-1.3z";
export const IUser = ({ className, size, bold }: P) => (
  <svg {...svg(size)} className={className}>
    <path {...(bold ? solid : line)} d={USER_HEAD} />
    <path {...(bold ? solid : line)} d={USER_BODY} />
  </svg>
);

const HEART = "M12 20s-7.8-4.6-7.8-10.3A4.4 4.4 0 0 1 12 7.1a4.4 4.4 0 0 1 7.8 2.6C19.8 15.4 12 20 12 20z";
export const IHeart = ({ className, size, bold, filled }: P & { filled?: boolean }) => (
  <svg {...svg(size)} className={className}>
    <path {...(bold || filled ? { ...solid, stroke: "currentColor", strokeWidth: 1.2, strokeLinejoin: "round" as const } : line)} d={HEART} />
  </svg>
);

const BOOKMARK = "M6.5 4.8A1.8 1.8 0 0 1 8.3 3h7.4a1.8 1.8 0 0 1 1.8 1.8V20l-5.5-3.6L6.5 20z";
export const IBookmark = ({ className, size, bold }: P) => (
  <svg {...svg(size)} className={className}>
    <path {...(bold ? { ...solid, stroke: "currentColor", strokeWidth: 1.2, strokeLinejoin: "round" as const } : line)} d={BOOKMARK} />
  </svg>
);

/* ---------- UI icons (Light) ---------- */

export const IArrowLeft = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M19 12H5.5M11 6l-6 6 6 6" /></svg>);
export const IArrowRight = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M5 12h13.5M13 6l6 6-6 6" /></svg>);
export const IArrowUpRight = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M7 17L17 7M8.5 7H17v8.5" /></svg>);
export const IChevronLeft = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M14.5 6l-6 6 6 6" /></svg>);
export const IChevronDown = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M6.5 9.5l5.5 5.5 5.5-5.5" /></svg>);
export const IShare = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M12 14.5V4M8 7.5l4-4 4 4M8.5 10.5H7.2A2.2 2.2 0 0 0 5 12.7v5.1A2.2 2.2 0 0 0 7.2 20h9.6a2.2 2.2 0 0 0 2.2-2.2v-5.1a2.2 2.2 0 0 0-2.2-2.2h-1.3" /></svg>);
export const ISend = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M20 4L10.5 13.5M20 4l-5.8 16-3.7-6.5L4 9.8z" /></svg>);
export const IPin = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M12 20.5s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><path {...line} d="M12 7.3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4z" /></svg>);
export const IChevronRight = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M9.5 6l6 6-6 6" /></svg>);
export const ITag = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M3.5 12.2V5.6a2.1 2.1 0 0 1 2.1-2.1h6.6a2 2 0 0 1 1.4.6l6.8 6.8a2 2 0 0 1 0 2.8l-6.6 6.6a2 2 0 0 1-2.8 0L4.1 13.6a2 2 0 0 1-.6-1.4z" /><path {...line} d="M8.2 8.2h.01" strokeWidth={2.6} /></svg>);
export const ICalendar = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M7 4.5h10A3 3 0 0 1 20 7.5v9.5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3zM4 9.5h16M8.2 3v3M15.8 3v3" /><path {...line} d="M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 16.5h.01M12 16.5h.01" /></svg>);
export const IClock = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d={CIRCLE} /><path {...line} d="M12 7.5V12l3 2" /></svg>);
export const IPound = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M16 7.6A3.5 3.5 0 0 0 9.6 9v3.4c0 2.5-1 4.6-2.6 5.6h10M7 12.5h7" /></svg>);
export const IDownload = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M12 4v10.5M7.5 10l4.5 4.5 4.5-4.5M5 19.5h14" /></svg>);
export const IWallet = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-9A2.5 2.5 0 0 1 6.5 5zM20 10h-3.5a2 2 0 0 0 0 4H20M4 9h9" /></svg>);
export const ISearch = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M11 3.8a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 1 0 0-14.4zM16.3 16.3L20 20" /></svg>);
export const IBell = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M12 3.5a5.6 5.6 0 0 0-5.6 5.6v2.6c0 1-.4 1.9-1 2.6l-.5.6c-.6.8 0 2 1 2h12.2c1 0 1.6-1.2 1-2l-.5-.6c-.6-.7-1-1.6-1-2.6V9.1A5.6 5.6 0 0 0 12 3.5zM9.8 19.5a2.4 2.4 0 0 0 4.4 0" /></svg>);
export const IMore = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} strokeWidth={2.4} d="M6 12h.01M12 12h.01M18 12h.01" /></svg>);
export const ICheck = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M5 12.5l4.5 4.5L19 7.5" /></svg>);
/** Verified badge: a smooth eight-lobed seal with a white tick. */
export const IVerified = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path fill="currentColor" d="M12.00 1.65 L12.67 1.77 L13.30 2.11 L13.87 2.58 L14.39 3.09 L14.88 3.52 L15.39 3.82 L15.96 3.97 L16.61 4.01 L17.33 4.02 L18.07 4.09 L18.76 4.29 L19.32 4.68 L19.71 5.24 L19.91 5.93 L19.98 6.67 L19.99 7.39 L20.03 8.04 L20.18 8.61 L20.48 9.12 L20.91 9.61 L21.42 10.13 L21.89 10.70 L22.23 11.33 L22.35 12.00 L22.23 12.67 L21.89 13.30 L21.42 13.87 L20.91 14.39 L20.48 14.88 L20.18 15.39 L20.03 15.96 L19.99 16.61 L19.98 17.33 L19.91 18.07 L19.71 18.76 L19.32 19.32 L18.76 19.71 L18.07 19.91 L17.33 19.98 L16.61 19.99 L15.96 20.03 L15.39 20.18 L14.88 20.48 L14.39 20.91 L13.87 21.42 L13.30 21.89 L12.67 22.23 L12.00 22.35 L11.33 22.23 L10.70 21.89 L10.13 21.42 L9.61 20.91 L9.12 20.48 L8.61 20.18 L8.04 20.03 L7.39 19.99 L6.67 19.98 L5.93 19.91 L5.24 19.71 L4.68 19.32 L4.29 18.76 L4.09 18.07 L4.02 17.33 L4.01 16.61 L3.97 15.96 L3.82 15.39 L3.52 14.88 L3.09 14.39 L2.58 13.87 L2.11 13.30 L1.77 12.67 L1.65 12.00 L1.77 11.33 L2.11 10.70 L2.58 10.13 L3.09 9.61 L3.52 9.12 L3.82 8.61 L3.97 8.04 L4.01 7.39 L4.02 6.67 L4.09 5.93 L4.29 5.24 L4.68 4.68 L5.24 4.29 L5.93 4.09 L6.67 4.02 L7.39 4.01 L8.04 3.97 L8.61 3.82 L9.12 3.52 L9.61 3.09 L10.13 2.58 L10.70 2.11 L11.33 1.77Z" /><path fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" d="M8.4 12.3l2.4 2.4 4.8-5" /></svg>);
export const IPlus = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M12 5v14M5 12h14" /></svg>);
export const IMinus = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M5 12h14" /></svg>);
export const IX = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></svg>);
export const IAccess = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M12 3.6a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2zM6.5 8.8h11M12 8.8v5m0 0l-3 6.4m3-6.4l3 6.4" /></svg>);
/** Wheelchair user (International Symbol of Access style) */
export const IWheelchair = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path fill="currentColor" d="M10.2 2.6a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z" /><path {...line} strokeWidth={2.1} d="M10 8.2v5.6h5.2l2.6 5.4 1.6-.7M10 10.9h4.6M7.6 11.6a5.2 5.2 0 1 0 7.1 6.7" /></svg>);
/** Seat (armchair, seen from the front) */
export const ISeat = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M7 11V6.5A2.5 2.5 0 0 1 9.5 4h5A2.5 2.5 0 0 1 17 6.5V11M5 11.5a1.5 1.5 0 0 1 3 0V14h8v-2.5a1.5 1.5 0 0 1 3 0V17a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 17zM7.5 18.5V20.5M16.5 18.5V20.5" /></svg>);
/** Row of seats */
export const IRows = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M4 7h3M10.5 7h3M17 7h3M4 12h3M10.5 12h3M17 12h3M4 17h3M10.5 17h3M17 17h3" strokeWidth={2.4} /></svg>);
/** Rounded "gap" (seat taken out) */
export const IGap = ({ className, size }: P) => (<svg {...svg(size)} className={className}><rect {...line} x="5" y="5" width="14" height="14" rx="3.5" strokeDasharray="3 3" /><path {...line} d="M9.5 9.5l5 5M14.5 9.5l-5 5" /></svg>);
/** Undo arrow */
export const IUndo = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M8.5 6.5L4.5 10.5l4 4M5 10.5h9.5a5 5 0 0 1 0 10H11" /></svg>);

export const IShield = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M12 3.2l6.6 2.6v5.4c0 4.3-2.8 7.8-6.6 9.6-3.8-1.8-6.6-5.3-6.6-9.6V5.8zM9.2 12l2 2 3.8-3.9" /></svg>);
export const ISun = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>);
export const ISpark = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M13 3L5.5 13.5H11L10 21l7.5-10.5H12z" /></svg>);
export const IZoomIn = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M11 3.8a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 1 0 0-14.4zM16.3 16.3L20 20M11 8v6M8 11h6" /></svg>);
export const IZoomOut = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M11 3.8a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 1 0 0-14.4zM16.3 16.3L20 20M8 11h6" /></svg>);
export const IMusic = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M9 17.5V6.2l10-2v11.3M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z" /></svg>);
export const IMoon = ({ className, size }: P) => (<svg {...svg(size)} className={className}><path {...line} d="M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.6 7.6 0 1 0 10.1 10.1z" /></svg>);

export const IPhone = ({ className, size }: P) => (
  <svg {...svg(size)} className={className}>
    <path {...line} d="M6.6 3.8h2.2l1.4 4-1.9 1.3a11 11 0 0 0 6.6 6.6l1.3-1.9 4 1.4v2.2A2.6 2.6 0 0 1 17.6 20 14.4 14.4 0 0 1 4 6.4a2.6 2.6 0 0 1 2.6-2.6z" />
  </svg>
);

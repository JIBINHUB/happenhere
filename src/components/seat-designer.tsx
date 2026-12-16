"use client";

/**
 * Seat builder for the owner and organiser dashboards.
 *
 * Sections (VVIP, VIP, Standard, Balcony…) are listed from the stage backwards, each with its own price,
 * number of rows, seats per row and aisles. On the live plan you can select seats, whole rows (tap the row
 * letter), whole sections, or drag a box over many seats, then change them all at once: take seats out,
 * put them back, mark wheelchair spaces, set how many seats a row has, add or delete rows, or move rows to
 * another section. Seats booked by customers can never be taken out or deleted.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import {
  DbEvent, EventItem, SeatBlockDef, SeatMapV2, SeatRowDef, SeatSectionDef, SeatZone,
  buildLayout, compileSeatMap, gbp, layoutToMap, rowName, rowSeatIds, toV2,
} from "@/lib/data";
import { ICheck, IGap, IPlus, IRows, ISeat, IUndo, IWheelchair, IX } from "@/components/icons";

const uid = () => Math.random().toString(36).slice(2, 8);
const MAX_SEATS = 5000;
// Built-in plans: cool colours, so the gold and orange stay free for VVIP and VIP
const CALM = ["#4da3ff", "#8b7bff", "#2ec4b6", "#9be15d", "#ff8fab"];
const PALETTE = ["#ff5a24", "#f7b32b", "#8b7bff", "#4da3ff", "#2ec4b6", "#f012b4", "#9be15d", "#ff8fab"];

const PRESETS = [
  { name: "VVIP", color: "#f7b32b", mult: 2.5, front: true, rows: 1, seats: 10, aisles: 0 },
  { name: "VIP", color: "#ff5a24", mult: 1.8, front: true, rows: 2, seats: 12, aisles: 0 },
  { name: "Premium", color: "#8b7bff", mult: 1.3, front: false, rows: 3, seats: 16, aisles: 2 },
  { name: "Standard", color: "#4da3ff", mult: 1, front: false, rows: 6, seats: 20, aisles: 2 },
  { name: "Balcony", color: "#2ec4b6", mult: 0.75, front: false, rows: 3, seats: 20, aisles: 1 },
  { name: "Custom", color: "#f012b4", mult: 1, front: false, rows: 3, seats: 12, aisles: 1 },
];

/* ---------- Starting layouts ---------- */

/** The layout a dashboard-made event already has: its saved design, or the plain hall it gets without one. */
export function startingMap(e: DbEvent): SeatMapV2 {
  if (e.seat_map?.sections?.length) return structuredClone(toV2(e.seat_map));
  const perRow = e.capacity > 240 ? 20 : e.capacity > 120 ? 16 : 12;
  const rows = Math.max(1, Math.min(26, Math.ceil(e.capacity / perRow)));
  const vip = e.vip_price_pence != null;
  const vipRows = vip ? Math.min(2, Math.max(1, rows - 1)) : 0;
  const zones: SeatZone[] = [{ id: "standard", name: "Standard", price_pence: e.price_pence, color: PALETTE[3] }];
  if (vip) zones.unshift({ id: "vip", name: "VIP", price_pence: e.vip_price_pence!, color: PALETTE[0] });
  const sections: SeatSectionDef[] = [];
  let i = 0;
  const make = (n: number) => Array.from({ length: n }, () => makeRow(rowName(i++), perRow, 2, "rtl"));
  if (vipRows) sections.push({ id: uid(), name: "VIP", zone: "vip", rows: make(vipRows) });
  if (rows - vipRows > 0) sections.push({ id: uid(), name: "Stalls", zone: "standard", rows: make(rows - vipRows) });
  return { v: 2, zones, sections, removed: [], accessible: [] };
}

/** A built-in event's plan (e.g. Magic Star Night) as a layout, with exactly the same seat names. */
export function builtinMap(ev: EventItem): SeatMapV2 {
  if (ev.seatPlan === "custom" && ev.seatMap) return structuredClone(toV2(ev.seatMap));
  const zones: SeatZone[] = ev.tiers.filter((t) => !(ev.agePricing && t.id === "child")).map((t, i) => ({
    id: t.id, name: ev.agePricing && t.id === "adult" ? "Adults & children" : t.name, price_pence: t.pricePence,
    color: /vip/i.test(t.id + t.name) ? "#ff5a24" : CALM[i % CALM.length], ...(ev.agePricing && t.id === "adult" ? { ages: true } : {}),
  }));
  return layoutToMap(buildLayout(ev.seatPlan, ev), zones);
}

/* ---------- Row helpers ---------- */

const seatBlocks = (r: SeatRowDef) => r.blocks.filter((b) => b.label == null);
const rowTotal = (r: SeatRowDef) => seatBlocks(r).reduce((n, b) => n + b.seats, 0);
const aislesOf = (r: SeatRowDef) => Math.max(0, seatBlocks(r).length - 1);
const dirOf = (r: SeatRowDef) => seatBlocks(r)[0]?.dir ?? "ltr";

/** Seats split into blocks as evenly as possible; spare seats go to the middle blocks */
function split(total: number, parts: number) {
  const base = Math.floor(total / parts), extra = total - base * parts;
  const out: number[] = Array(parts).fill(base);
  const order = Array.from({ length: parts }, (_, i) => i).sort((a, b) => Math.abs(a - (parts - 1) / 2) - Math.abs(b - (parts - 1) / 2));
  for (let i = 0; i < extra; i++) out[order[i]]++;
  return out.filter((n) => n > 0);
}

/** A plain row: seats numbered 1… across the whole row (1 on the left, or on the right with "rtl") */
function makeRow(name: string, total: number, aisles: number, dir: "ltr" | "rtl", suffix?: string): SeatRowDef {
  let pos = 0;
  return {
    name,
    blocks: split(Math.max(1, total), Math.min(aisles + 1, Math.max(1, total))).map((n) => {
      const b: SeatBlockDef = { seats: n, start: dir === "rtl" ? total - pos : pos + 1, dir, ...(suffix ? { suffix } : {}) };
      pos += n;
      return b;
    }),
  };
}

/** Change how many seats a row has, keeping its blocks, aisles and numbering style */
function resizeRow(r: SeatRowDef, total: number): SeatRowDef {
  const blocks = seatBlocks(r);
  const old = rowTotal(r);
  if (!blocks.length || !old) return makeRow(r.name, total, 0, "ltr");
  if (total === old) return r;
  // Is the numbering one run across the row (1…N), or does each block count on its own (1 left, 1 right)?
  const continuous = blocks.every((b, i) => i === 0 || ((b.suffix ?? "") === (blocks[0].suffix ?? "") && b.dir === blocks[0].dir &&
    b.start === (blocks[i - 1].dir === "rtl" ? blocks[i - 1].start - blocks[i - 1].seats : blocks[i - 1].start + blocks[i - 1].seats)));
  // New sizes in proportion (largest remainder)
  const raw = blocks.map((b) => (b.seats / old) * total);
  const sizes = raw.map(Math.floor);
  let left = total - sizes.reduce((a, b) => a + b, 0);
  raw.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { sizes[i]++; left--; } });
  const first = blocks[0];
  const rtlFromTotal = first.dir === "rtl" && first.start === old;
  let pos = 0;
  let k = 0;
  return {
    ...r,
    blocks: r.blocks.map((b) => {
      if (b.label != null) return b;
      const n = sizes[k++];
      let start = b.start;
      if (continuous) start = first.dir === "rtl" ? (rtlFromTotal ? total : first.start) - pos : first.start + pos;
      pos += n;
      const gaps = b.gaps?.filter((g) => g < n);
      const next: SeatBlockDef = { ...b, seats: n, start };
      if (gaps?.length) next.gaps = gaps; else delete next.gaps;
      return next;
    }).filter((b) => b.label != null || b.seats > 0),
  };
}

const NAMES = Array.from({ length: 26 * 8 }, (_, i) => rowName(i));
/** The next row name after `after` that isn't used yet (A, B… Z, AA, BB…) */
function nextName(after: string | null, used: Set<string>) {
  let i = after ? NAMES.indexOf(after) : -1;
  if (after && i < 0) i = Math.max(-1, ...[...used].map((n) => NAMES.indexOf(n)));
  for (let k = i + 1; k < NAMES.length; k++) if (!used.has(NAMES[k])) return NAMES[k];
  return `R${used.size + 1}`;
}
const usedNames = (m: SeatMapV2) => new Set(m.sections.flatMap((s) => s.rows.map((r) => r.name)));
const lastName = (m: SeatMapV2) => {
  const all = [...usedNames(m)].map((n) => NAMES.indexOf(n)).filter((i) => i >= 0);
  return all.length ? NAMES[Math.max(...all)] : null;
};

/* ---------- The builder ---------- */

export function SeatDesigner({ title, start, lockedZones, zoneNotes, locked, onSave, onClose }: {
  title: string;
  start: SeatMapV2;
  /** zones whose price is set elsewhere (built-in events: "Pictures and prices") */
  lockedZones?: Set<string>;
  zoneNotes?: Record<string, string>;
  /** seats booked by customers or held at checkout */
  locked: Set<string>;
  onSave: (map: SeatMapV2, total: number, minPrice: number) => Promise<string | null>;
  onClose: () => void;
}) {
  const [map, setMap] = useState<SeatMapV2>(() => structuredClone(start));
  const [history, setHistory] = useState<SeatMapV2[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(map.sections[0]?.id ?? null);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [adding, setAdding] = useState(false);
  /** What a tap on a seat does: select it, take it out / put it back, or make it a wheelchair space */
  const [tool, setTool] = useState<"select" | "remove" | "wheelchair">("select");
  /** seats painted in this drag (remove / wheelchair tools), applied together when the mouse lets go */
  const [paint, setPaint] = useState<Set<string>>(new Set());

  const compiled = useMemo(() => compileSeatMap(map), [map]);
  const zoneOf = useCallback((id: string) => map.zones.find((z) => z.id === id), [map.zones]);
  const removed = useMemo(() => new Set(map.removed), [map.removed]);

  const update = (next: SeatMapV2, note?: string) => {
    setHistory((h) => [...h.slice(-40), map]);
    setMap(next);
    setDirty(true);
    setMsg(note ? { text: note } : null);
  };
  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setMap(prev);
    setPicked(new Set());
    setDirty(true);
    setMsg(null);
  };
  const setSection = (id: string, fn: (s: SeatSectionDef) => SeatSectionDef, note?: string) => update({ ...map, sections: map.sections.map((s) => (s.id === id ? fn(s) : s)) }, note);
  const setZone = (id: string, patch: Partial<SeatZone>) => update({ ...map, zones: map.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) });

  /** Seats in these rows that customers have booked */
  const bookedIn = (rows: SeatRowDef[]) => rows.flatMap(rowSeatIds).filter((id) => locked.has(id));
  /** After a reshape, every booked seat must still exist */
  const keepsBookings = (next: SeatMapV2) => {
    const { ids } = compileSeatMap(next);
    const lost = [...locked].filter((id) => !ids.has(id) && compiled.ids.has(id));
    if (lost.length) setMsg({ text: `That would remove seats customers have booked (${lost.slice(0, 6).join(", ")}${lost.length > 6 ? "…" : ""}), so nothing was changed.` });
    return !lost.length;
  };
  const reshape = (next: SeatMapV2, note?: string) => { if (keepsBookings(next)) update(next, note); };

  /* Sections */
  const addSection = (p: (typeof PRESETS)[number]) => {
    const base = Math.min(...map.zones.map((z) => z.price_pence).filter((n) => n > 0), 1500);
    const zone: SeatZone = { id: uid(), name: p.name, price_pence: Math.round((base * p.mult) / 50) * 50, color: p.color };
    const used = usedNames(map);
    let after = lastName(map);
    const rows = Array.from({ length: p.rows }, () => {
      const name = nextName(after, used);
      used.add(name);
      after = name;
      return makeRow(name, p.seats, p.aisles, "ltr");
    });
    const sec: SeatSectionDef = { id: uid(), name: p.name, zone: zone.id, rows };
    update({ ...map, zones: [...map.zones, zone], sections: p.front ? [sec, ...map.sections] : [...map.sections, sec] }, `${p.name} added with ${p.rows * p.seats} seats. Set its price and size on the left.`);
    setOpen(sec.id);
    setAdding(false);
  };
  const setRows = (sec: SeatSectionDef, n: number) => {
    if (n < sec.rows.length) {
      const gone = sec.rows.slice(n);
      if (bookedIn(gone).length) return setMsg({ text: `Row ${gone.map((r) => r.name).join(", ")} has seats customers have booked, so it can't be deleted.` });
      return setSection(sec.id, (s) => ({ ...s, rows: s.rows.slice(0, n) }));
    }
    const used = usedNames(map);
    const rows = [...sec.rows];
    while (rows.length < n) {
      const last = rows[rows.length - 1];
      const name = nextName(lastName({ ...map, sections: [{ ...sec, rows }] }) ?? lastName(map), used);
      used.add(name);
      rows.push(last ? { ...structuredClone(last), name } : makeRow(name, 12, 1, "ltr"));
    }
    setSection(sec.id, (s) => ({ ...s, rows }));
  };
  const deleteSection = (sec: SeatSectionDef) => {
    if (bookedIn(sec.rows).length) return setMsg({ text: `${sec.name} has seats customers have booked, so it can't be deleted.` });
    if (!confirm(`Delete the ${sec.name} section and its ${sec.rows.length} rows?`)) return;
    const next = { ...map, sections: map.sections.filter((s) => s.id !== sec.id) };
    if (!next.sections.some((s) => s.zone === sec.zone) && !lockedZones?.has(sec.zone)) next.zones = next.zones.filter((z) => z.id !== sec.zone);
    update(next, `${sec.name} deleted.`);
  };
  const moveSection = (i: number, d: -1 | 1) => { const n = [...map.sections]; [n[i], n[i + d]] = [n[i + d], n[i]]; update({ ...map, sections: n }); };
  const duplicateSection = (sec: SeatSectionDef) => {
    const used = usedNames(map);
    let after = lastName(map);
    const rows = sec.rows.map((r) => { const name = nextName(after, used); used.add(name); after = name; return { ...structuredClone(r), name }; });
    const copy = { ...sec, id: uid(), name: `${sec.name} 2`, rows };
    update({ ...map, sections: [...map.sections, copy] }, `${sec.name} copied to the back.`);
    setOpen(copy.id);
  };
  const sectionAll = (sec: SeatSectionDef, fn: (r: SeatRowDef) => SeatRowDef) => reshape({ ...map, sections: map.sections.map((s) => (s.id === sec.id ? { ...s, rows: s.rows.map(fn) } : s)) });

  /* Selection */
  const pickMany = (ids: string[], add = false) => setPicked((p) => {
    if (!add && ids.length && ids.length === p.size && ids.every((id) => p.has(id))) return new Set();
    const n = new Set(add ? p : []);
    ids.forEach((id) => n.add(id));
    return n;
  });
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  // Rows whose every seat is selected
  const fullRows = useMemo(() => map.sections.flatMap((s) => s.rows.filter((r) => { const ids = rowSeatIds(r); return ids.length > 0 && ids.every((id) => picked.has(id)); }).map((r) => ({ sec: s, row: r }))), [map, picked]);

  /* Bulk changes */
  const ids = [...picked];
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const takeOut = () => {
    const blocked = ids.filter((id) => locked.has(id));
    const ok = ids.filter((id) => !locked.has(id));
    update({ ...map, removed: [...new Set([...map.removed, ...ok])], accessible: map.accessible.filter((x) => !ok.includes(x)) },
      `${plural(ok.length, "seat")} taken out.${blocked.length ? ` ${plural(blocked.length, "booked seat")} left in.` : ""}`);
    setPicked(new Set());
  };
  const putBack = () => { update({ ...map, removed: map.removed.filter((x) => !picked.has(x)) }, `${plural(ids.length, "seat")} put back.`); setPicked(new Set()); };
  const wheelchair = (on: boolean) => {
    const live = ids.filter((id) => !removed.has(id));
    update({ ...map, accessible: on ? [...new Set([...map.accessible, ...live])] : map.accessible.filter((x) => !picked.has(x)) },
      on ? `${plural(live.length, "wheelchair space")} marked.` : `${plural(ids.length, "seat")} set back to normal.`);
    setPicked(new Set());
  };
  const setFullRows = (fn: (r: SeatRowDef) => SeatRowDef, note: string) => {
    const keys = new Set(fullRows.map(({ row }) => row.name));
    const next = { ...map, sections: map.sections.map((s) => ({ ...s, rows: s.rows.map((r) => (keys.has(r.name) ? fn(r) : r)) })) };
    if (!keepsBookings(next)) return;
    update(next, note);
    setPicked(new Set(next.sections.flatMap((s) => s.rows.filter((r) => keys.has(r.name)).flatMap(rowSeatIds))));
  };
  const deleteRows = () => {
    const rows = fullRows.map((x) => x.row);
    if (bookedIn(rows).length) return setMsg({ text: "Some of these rows have seats customers have booked, so they can't be deleted." });
    const keys = new Set(rows.map((r) => r.name));
    update({ ...map, sections: map.sections.map((s) => ({ ...s, rows: s.rows.filter((r) => !keys.has(r.name)) })) }, `${plural(rows.length, "row")} deleted.`);
    setPicked(new Set());
  };
  const addRowBehind = () => {
    const { sec, row } = fullRows[fullRows.length - 1];
    const name = nextName(lastName(map), usedNames(map));
    const copy = { ...structuredClone(row), name };
    update({ ...map, sections: map.sections.map((s) => (s.id === sec.id ? { ...s, rows: s.rows.flatMap((r) => (r === row ? [r, copy] : [r])) } : s)) }, `Row ${name} added behind row ${row.name}.`);
    setPicked(new Set(rowSeatIds(copy)));
  };
  const moveRows = (target: string) => {
    const keys = new Set(fullRows.map(({ row }) => row.name));
    const moving = map.sections.flatMap((s) => s.rows.filter((r) => keys.has(r.name)));
    const name = map.sections.find((s) => s.id === target)?.name;
    update({ ...map, sections: map.sections.map((s) => ({ ...s, rows: s.id === target ? [...s.rows.filter((r) => !keys.has(r.name)), ...moving] : s.rows.filter((r) => !keys.has(r.name)) })).filter((s) => s.rows.length) }, `${plural(moving.length, "row")} moved to ${name}.`);
  };
  const renameRow = (row: SeatRowDef, name: string) => {
    const clean = name.trim().toUpperCase().slice(0, 4);
    if (!clean || clean === row.name) return;
    if (usedNames(map).has(clean)) return setMsg({ text: `There's already a row ${clean}.` });
    if (bookedIn([row]).length) return setMsg({ text: `Row ${row.name} has booked seats, so its name can't change.` });
    update({ ...map, sections: map.sections.map((s) => ({ ...s, rows: s.rows.map((r) => (r === row ? { ...r, name: clean } : r)) })) }, `Row ${row.name} is now row ${clean}.`);
    setPicked(new Set(rowSeatIds({ ...row, name: clean })));
  };

  /* Remove and wheelchair tools: tap a seat, or drag across seats, to flip them */
  const flip = (seatIds: string[]) => {
    if (!seatIds.length) return;
    if (tool === "remove") {
      const first = seatIds[0];
      const putBackNow = removed.has(first);
      const ok = seatIds.filter((id) => !locked.has(id));
      const skipped = seatIds.length - ok.length;
      if (putBackNow) update({ ...map, removed: map.removed.filter((x) => !ok.includes(x)) }, `${plural(ok.length, "seat")} put back.`);
      else if (ok.length) update({ ...map, removed: [...new Set([...map.removed, ...ok])], accessible: map.accessible.filter((x) => !ok.includes(x)) },
        `${plural(ok.length, "seat")} taken out.${skipped ? ` ${plural(skipped, "booked seat")} left in.` : ""}`);
      else setMsg({ text: "Booked seats can't be taken out." });
    } else if (tool === "wheelchair") {
      const live = seatIds.filter((id) => !removed.has(id));
      const on = !map.accessible.includes(seatIds[0]);
      update({ ...map, accessible: on ? [...new Set([...map.accessible, ...live])] : map.accessible.filter((x) => !seatIds.includes(x)) },
        on ? `${plural(live.length, "wheelchair space")} marked.` : `${plural(seatIds.length, "seat")} set back to normal.`);
    }
  };
  /** One seat more or fewer at the end of a row */
  const growRow = (name: string, by: 1 | -1) => {
    const next = { ...map, sections: map.sections.map((s) => ({ ...s, rows: s.rows.map((r) => (r.name === name ? resizeRow(r, Math.max(1, Math.min(80, rowTotal(r) + by))) : r)) })) };
    reshape(next, by > 0 ? `Seat added to row ${name}.` : `Seat removed from row ${name}.`);
  };
  /** A new row at the back of a section, the same as its last row */
  const addRowTo = (sec: SeatSectionDef) => {
    const last = sec.rows[sec.rows.length - 1];
    const name = nextName(lastName(map), usedNames(map));
    const row = last ? { ...structuredClone(last), name } : makeRow(name, 12, 1, "ltr");
    update({ ...map, sections: map.sections.map((s) => (s.id === sec.id ? { ...s, rows: [...s.rows, row] } : s)) }, `Row ${name} added to ${sec.name}.`);
  };
  /** Take the back row out of a section */
  const dropRowFrom = (sec: SeatSectionDef) => {
    if (sec.rows.length <= 1) return setMsg({ text: `${sec.name} needs at least one row. Delete the section instead.` });
    setRows(sec, sec.rows.length - 1);
  };

  /* Drag a box over seats to select many */
  const canvasRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; add: boolean; moved: boolean } | null>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const painting = useRef(false);
  const seatAt = (x: number, y: number) => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>("[data-seat]")?.dataset.seat;
  const onPointerDown = (e: React.PointerEvent) => {
    if (tool !== "select") {
      if (e.button !== 0 || e.pointerType === "touch") return;
      const id = seatAt(e.clientX, e.clientY);
      if (!id) return;
      e.preventDefault();
      painting.current = true;
      setPaint(new Set([id]));
      return;
    }
    if (e.button !== 0 || e.pointerType === "touch" || (e.target as HTMLElement).closest("button,input,select")) return;
    drag.current = { x: e.clientX, y: e.clientY, add: e.shiftKey || e.metaKey || e.ctrlKey, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (painting.current) {
      const id = seatAt(e.clientX, e.clientY);
      if (id) setPaint((p) => (p.has(id) ? p : new Set(p).add(id)));
      return;
    }
    const d = drag.current, el = canvasRef.current;
    if (!d || !el) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    d.moved = true;
    const r = el.getBoundingClientRect();
    setBox({ x: Math.min(d.x, e.clientX) - r.left + el.scrollLeft, y: Math.min(d.y, e.clientY) - r.top + el.scrollTop, w: Math.abs(e.clientX - d.x), h: Math.abs(e.clientY - d.y) });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (painting.current) {
      painting.current = false;
      const list = [...paint];
      setPaint(new Set());
      flip(list);
      return;
    }
    const d = drag.current, el = canvasRef.current;
    drag.current = null;
    setBox(null);
    if (!d || !el) return;
    if (!d.moved) { if (!d.add) setPicked(new Set()); return; }
    const x1 = Math.min(d.x, e.clientX), x2 = Math.max(d.x, e.clientX), y1 = Math.min(d.y, e.clientY), y2 = Math.max(d.y, e.clientY);
    const hit = [...el.querySelectorAll<HTMLElement>("[data-seat]")].filter((s) => {
      const b = s.getBoundingClientRect();
      return b.right > x1 && b.left < x2 && b.bottom > y1 && b.top < y2;
    }).map((s) => s.dataset.seat!);
    pickMany(hit, d.add);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input,select,textarea")) return;
      if (e.key === "Escape") setPicked(new Set());
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  /* Save */
  const save = async () => {
    if (compiled.duplicates.length) return setMsg({ text: `Two seats have the same name (${compiled.duplicates.slice(0, 4).join(", ")}). Rename one of the rows.` });
    if (!compiled.total) return setMsg({ text: "Add at least one seat." });
    if (compiled.total > MAX_SEATS) return setMsg({ text: `That's ${compiled.total} seats. The most is ${MAX_SEATS}.` });
    if (map.sections.some((s) => !s.name.trim())) return setMsg({ text: "Give every section a name." });
    const lost = [...locked].filter((id) => !compiled.ids.has(id) || removed.has(id));
    if (lost.length) return setMsg({ text: `Booked seats must stay in the plan: ${lost.slice(0, 6).join(", ")}.` });
    const usedZones = new Set(map.sections.map((s) => s.zone));
    const clean: SeatMapV2 = {
      ...map,
      zones: map.zones.filter((z) => usedZones.has(z.id)),
      removed: map.removed.filter((id) => compiled.ids.has(id)),
      accessible: map.accessible.filter((id) => compiled.ids.has(id) && !removed.has(id)),
      ...(map.presold ? { presold: map.presold.filter((id) => compiled.ids.has(id)) } : {}),
    };
    setSaving(true);
    const err = await onSave(clean, compiled.total, Math.min(...clean.zones.filter((z) => compiled.counts[z.id]).map((z) => z.price_pence)));
    setSaving(false);
    if (err) return setMsg({ text: err });
    setMap(clean);
    setDirty(false);
    setMsg({ text: "Seat plan saved. Customers see it now.", ok: true });
  };

  const revenue = map.zones.reduce((n, z) => n + (compiled.counts[z.id] ?? 0) * z.price_pence, 0);
  const sameSeats = fullRows.length && fullRows.every(({ row }) => rowTotal(row) === rowTotal(fullRows[0].row)) ? rowTotal(fullRows[0].row) : null;
  const sectionSeats = (sec: SeatSectionDef) => sec.rows.reduce((n, r) => n + rowSeatIds(r).filter((id) => !removed.has(id)).length, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="label">Seat builder</p>
          <p className="mt-1 text-[22px] font-semibold leading-tight">{title}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={undo} disabled={!history.length} className="flex items-center gap-2 rounded-full bg-tint px-4 py-2.5 text-[14px] hover:bg-tint-2 disabled:opacity-35"><IUndo size={16} />Undo</button>
          <button type="button" onClick={() => { if (!dirty || confirm("Leave without saving your changes?")) onClose(); }} className="rounded-full bg-tint px-4 py-2.5 text-[14px] hover:bg-tint-2">Close</button>
          <button type="button" onClick={save} disabled={saving || !dirty} className="flex items-center gap-2 rounded-full bg-flame px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-flame-2 disabled:opacity-40"><ICheck size={16} />{saving ? "Saving…" : "Save plan"}</button>
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Seats" value={compiled.total.toLocaleString("en-GB")} />
        <Stat label="Sections" value={String(map.sections.length)} />
        <Stat label="Wheelchair" value={String(map.accessible.filter((id) => !removed.has(id) && compiled.ids.has(id)).length)} icon={<IWheelchair size={14} />} />
        <Stat label="Full house" value={gbp(revenue)} />
      </div>
      {locked.size > 0 && <p className="rounded-[16px] bg-sun/10 px-4 py-3 text-[13.5px] text-sun">{plural(locked.size, "seat")} booked by customers {locked.size === 1 ? "is" : "are"} marked with a yellow dot. They keep their names and can&apos;t be taken out.</p>}
      {msg && <p role="status" className={clsx("rounded-[16px] px-4 py-3 text-[14px]", msg.ok ? "bg-track/15 text-track-fg" : "bg-tint text-white")}>{msg.text}</p>}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        {/* Sections */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[16px] font-semibold">Sections</p>
              <p className="text-[12px] text-fg-3">Nearest the stage at the top</p>
            </div>
            <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding} className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-[#111]"><IPlus size={15} />Add section</button>
          </div>
          {adding && (
            <div className="card grid grid-cols-3 gap-2 rounded-[20px] p-3">
              {PRESETS.map((p) => (
                <button key={p.name} type="button" onClick={() => addSection(p)} className="rounded-[14px] border border-hair p-2.5 text-left transition-colors hover:border-white/40 hover:bg-white/[0.04]">
                  <span className="flex gap-[3px]">{Array.from({ length: 4 }, (_, i) => <span key={i} className="h-2.5 w-2.5 rounded-t-[4px] rounded-b-[2px]" style={{ background: p.color }} />)}</span>
                  <span className="mt-2 block text-[13.5px] font-semibold">{p.name}</span>
                  <span className="block text-[11px] text-fg-3">{p.rows} × {p.seats} seats</span>
                </button>
              ))}
            </div>
          )}
          <ul className="space-y-2.5">
            {map.sections.map((sec, i) => {
              const z = zoneOf(sec.zone);
              const isOpen = open === sec.id;
              const totals = [...new Set(sec.rows.map(rowTotal))];
              const aisles = [...new Set(sec.rows.map(aislesOf))];
              const dirs = [...new Set(sec.rows.map(dirOf))];
              const lockedPrice = lockedZones?.has(sec.zone);
              const priceText = z ? (lockedPrice || z.ages ? zoneNotes?.[z.id] ?? gbp(z.price_pence) : gbp(z.price_pence)) : "";
              return (
                <li key={sec.id} className="card overflow-hidden rounded-[20px]" style={{ boxShadow: `inset 4px 0 0 ${z?.color ?? "#fff"}` }}>
                  <button type="button" onClick={() => setOpen(isOpen ? null : sec.id)} aria-expanded={isOpen} className="flex w-full items-center gap-3 py-3 pl-5 pr-4 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">{sec.name}</span>
                      <span className="num block text-[12px] text-fg-3">{plural(sec.rows.length, "row")} · {sectionSeats(sec)} seats · {priceText}</span>
                    </span>
                    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className={clsx("shrink-0 text-fg-3 transition-transform", isOpen && "rotate-180")}><path d="M1 3l4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.5" /></svg>
                  </button>
                  {isOpen && (
                    <div className="space-y-4 border-t border-hair py-4 pl-5 pr-4">
                      <div className="grid grid-cols-[1fr_auto] gap-2">
                        <label className="block"><span className="label">Name</span>
                          <input value={sec.name} onChange={(e) => setSection(sec.id, (s) => ({ ...s, name: e.target.value }))} className={fieldCls} />
                        </label>
                        <label className="block"><span className="label">Colour</span>
                          <span className="relative mt-1 block h-10 w-10 cursor-pointer rounded-[12px] border border-white/20" style={{ background: z?.color }}>
                            <input type="color" value={z?.color ?? "#ffffff"} onChange={(e) => z && setZone(z.id, { color: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`${sec.name} colour`} />
                          </span>
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block"><span className="label">Price group</span>
                          <select value={sec.zone} onChange={(e) => {
                            if (e.target.value === "__new") {
                              const used = new Set(map.zones.map((x) => x.color));
                              const nz: SeatZone = { id: uid(), name: sec.name, price_pence: z?.price_pence ?? 1500, color: PALETTE.find((c) => !used.has(c)) ?? PALETTE[0] };
                              update({ ...map, zones: [...map.zones, nz], sections: map.sections.map((s) => (s.id === sec.id ? { ...s, zone: nz.id } : s)) });
                            } else setSection(sec.id, (s) => ({ ...s, zone: e.target.value }));
                          }} className={fieldCls}>
                            {map.zones.map((zz) => <option key={zz.id} value={zz.id}>{zz.name}</option>)}
                            <option value="__new">+ Its own price</option>
                          </select>
                        </label>
                        <label className="block"><span className="label">Price</span>
                          {lockedPrice ? (
                            <span className="mt-1 flex h-10 items-center rounded-[12px] bg-tint/50 px-3 text-[13px] text-fg-2">{priceText}</span>
                          ) : (
                            <span className="mt-1 flex h-10 items-center rounded-[12px] border border-hair bg-tint px-3 focus-within:border-white/40">
                              <span className="text-[13px] text-fg-3">£</span>
                              <input type="number" min={0} step="0.5" value={(z?.price_pence ?? 0) / 100} aria-label={`${sec.name} price`}
                                onChange={(e) => z && setZone(z.id, { price_pence: Math.max(0, Math.round(Number(e.target.value) * 100)) })}
                                className="num h-full w-full bg-transparent pl-1 text-[14px] outline-none" />
                            </span>
                          )}
                        </label>
                      </div>
                      {lockedPrice && <p className="-mt-2 text-[11.5px] text-fg-3">Change this price in Events → Edit → Pictures and prices.</p>}
                      <Stepper label="Rows" value={sec.rows.length} min={1} max={60} onChange={(v) => setRows(sec, v)} />
                      <Stepper label={totals.length > 1 ? "Seats per row (rows differ)" : "Seats per row"} value={totals.length === 1 ? totals[0] : Math.max(...totals)} min={1} max={80}
                        onChange={(v) => sectionAll(sec, (r) => resizeRow(r, v))} />
                      <div>
                        <span className="label">Aisles in each row</span>
                        <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-[14px] bg-tint p-1" role="radiogroup" aria-label="Aisles">
                          {[0, 1, 2, 3].map((n) => {
                            const on = aisles.length === 1 && aisles[0] === n;
                            return (
                              <button key={n} type="button" role="radio" aria-checked={on} title={n === 0 ? "No aisle" : `${n} aisle${n === 1 ? "" : "s"}`}
                                onClick={() => sectionAll(sec, (r) => makeRow(r.name, rowTotal(r), n, dirOf(r), seatBlocks(r)[0]?.suffix))}
                                className={clsx("flex h-9 items-center justify-center gap-[3px] rounded-[10px]", on ? "bg-white text-[#111]" : "text-fg-2 hover:text-white")}>
                                {Array.from({ length: n + 1 }, (_, k) => <span key={k} className="h-3 w-2.5 rounded-[3px] bg-current" />)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <span className="label">Seat 1 is on the (facing the stage)</span>
                        <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-[14px] bg-tint p-1" role="radiogroup" aria-label="Seat numbering">
                          {(["ltr", "rtl"] as const).map((d) => {
                            const on = dirs.length === 1 && dirs[0] === d;
                            return (
                              <button key={d} type="button" role="radio" aria-checked={on}
                                onClick={() => sectionAll(sec, (r) => makeRow(r.name, rowTotal(r), aislesOf(r), d, seatBlocks(r)[0]?.suffix))}
                                className={clsx("h-9 rounded-[10px] text-[13px]", on ? "bg-white font-semibold text-[#111]" : "text-fg-2 hover:text-white")}>
                                {d === "ltr" ? "Left" : "Right"}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 border-t border-hair pt-3">
                        <SmallBtn onClick={() => pickMany(sec.rows.flatMap(rowSeatIds))}><IRows size={13} />Select all</SmallBtn>
                        <SmallBtn disabled={i === 0} onClick={() => moveSection(i, -1)}>↑ Nearer stage</SmallBtn>
                        <SmallBtn disabled={i === map.sections.length - 1} onClick={() => moveSection(i, 1)}>↓ Further back</SmallBtn>
                        <SmallBtn onClick={() => duplicateSection(sec)}>Copy</SmallBtn>
                        <SmallBtn danger disabled={map.sections.length === 1} onClick={() => deleteSection(sec)}>Delete</SmallBtn>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Live plan */}
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-full border border-hair bg-tint p-1" role="radiogroup" aria-label="What tapping a seat does">
              {([["select", "Select", <ISeat key="s" size={15} />], ["remove", "Remove / restore", <IGap key="g" size={15} />], ["wheelchair", "Wheelchair", <IWheelchair key="w" size={15} />]] as const).map(([k, label, icon]) => (
                <button key={k} type="button" role="radio" aria-checked={tool === k} onClick={() => { setTool(k); setPicked(new Set()); }}
                  className={clsx("flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors", tool === k ? "bg-white text-[#111]" : "text-fg-2 hover:text-white")}>
                  {icon}{label}
                </button>
              ))}
            </div>
            <p className="text-[12.5px] text-fg-3">
              {tool === "select" ? "Tap seats, a row letter or a section name, or drag a box. Shift adds more." : tool === "remove" ? "Tap or drag across seats to take them out. Tap a taken-out seat to put it back." : "Tap or drag across seats to make them wheelchair spaces. Tap again to undo."}
              {" "}Use − / + at the end of a row to change its seats.
            </p>
          </div>
          <div ref={canvasRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
            className="no-scrollbar relative select-none overflow-auto rounded-[26px] border border-hair px-4 pb-8 pt-6 md:px-8"
            style={{ backgroundColor: "rgb(14 14 52 / 0.7)", backgroundImage: "radial-gradient(rgb(255 255 255 / 0.07) 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
            <div className="mx-auto w-max min-w-full">
              {/* Stage */}
              <div className="mx-auto mb-7 w-[min(560px,90%)]">
                <svg viewBox="0 0 400 44" className="block w-full" aria-hidden>
                  <defs><linearGradient id="stageGlow" x1="0" x2="1"><stop offset="0" stopColor="#ff5a24" /><stop offset=".5" stopColor="#f012b4" /><stop offset="1" stopColor="#8b7bff" /></linearGradient></defs>
                  <path d="M40 40 Q200 6 360 40" fill="none" stroke="url(#stageGlow)" strokeOpacity=".22" strokeWidth="16" strokeLinecap="round" />
                  <path d="M10 40 Q200 -8 390 40" fill="none" stroke="url(#stageGlow)" strokeWidth="4" strokeLinecap="round" />
                </svg>
                <p className="-mt-0.5 text-center text-[11px] font-semibold uppercase tracking-[0.55em] text-fg-2 [margin-right:-0.55em]">Stage</p>
              </div>
              <div className="space-y-4">
                {map.sections.map((sec, si) => {
                  const z = zoneOf(sec.zone);
                  const color = z?.color ?? "#ffffff";
                  // compiled sections are back to front; this one is at the mirrored index
                  const compiledSec = compiled.sections[compiled.sections.length - 1 - si];
                  const rows = compiledSec ? [...compiledSec.rows].reverse() : [];
                  const secIds = sec.rows.flatMap(rowSeatIds);
                  const allPicked = secIds.length > 0 && secIds.every((id) => picked.has(id));
                  return (
                    <section key={sec.id} aria-label={sec.name} className="rounded-[22px] px-3 pb-3 pt-2.5" style={{ background: `${color}10`, boxShadow: `inset 0 0 0 1px ${color}38` }}>
                      <div className="mb-2 flex items-center justify-center">
                        <button type="button" onClick={(e) => pickMany(secIds, e.shiftKey)} aria-pressed={allPicked}
                          className={clsx("flex items-center gap-2 rounded-full px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.12em]", allPicked ? "bg-white text-[#111]" : "text-fg-2 hover:bg-white/10")}>
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                          {sec.name}
                          <span className="num font-normal normal-case tracking-normal opacity-70">{z ? (z.ages ? zoneNotes?.[z.id] ?? "" : gbp(z.price_pence)) : ""}</span>
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {rows.map((row) => {
                          const rowIds = row.seats.filter((s): s is NonNullable<typeof s> => !!s).map((s) => s.id);
                          const rowAll = rowIds.length > 0 && rowIds.every((id) => picked.has(id));
                          const pill = (
                            <button type="button" onClick={(e) => pickMany(rowIds, e.shiftKey)} aria-pressed={rowAll} aria-label={`Select row ${row.row}`}
                              className={clsx("num grid h-6 min-w-[30px] shrink-0 place-items-center rounded-full px-1.5 text-[10.5px] font-semibold transition-colors", rowAll ? "bg-white text-[#111]" : "bg-white/[0.06] text-fg-3 hover:bg-white/15 hover:text-white")}>
                              {row.row}
                            </button>
                          );
                          return (
                            <div key={row.row} className="flex items-center justify-center gap-2.5">
                              <span aria-hidden className="w-12 shrink-0" />
                              {pill}
                              <div className="flex gap-3.5">
                                {row.blocks!.map((b, bi) => "label" in b ? (
                                  <span key={bi} className="grid place-items-center text-[10px] uppercase tracking-[0.14em] text-fg-3" style={{ width: `calc(${b.cols} * 28px - 4px)` }}>{b.label}</span>
                                ) : (
                                  <div key={bi} className={clsx("flex gap-1", b.align === "end" ? "justify-end" : b.align === "center" ? "justify-center" : "justify-start")} style={{ width: `calc(${b.cols} * 28px - 4px)` }}>
                                    {b.seats.map((st, k) => {
                                      if (!st) return <span key={`g${k}`} className="w-2" />;
                                      const isPicked = picked.has(st.id);
                                      const out = !!st.hidden;
                                      const booked = locked.has(st.id);
                                      return (
                                        <button key={st.id} type="button" data-seat={st.id} onClick={(e) => {
                                            if (tool === "select") return e.shiftKey ? pickMany([st.id], true) : toggle(st.id);
                                            // mouse taps were applied on pointer up; this is for touch
                                            if ((e.nativeEvent as PointerEvent).pointerType === "touch" || e.detail === 0) flip([st.id]);
                                          }}
                                          title={`${st.id}${out ? " · taken out" : st.accessible ? " · wheelchair space" : ""}${st.state === "sold" ? " · sold before Brittix" : ""}${booked ? " · booked by a customer" : ""}`}
                                          aria-label={`Seat ${st.id}${out ? ", taken out" : st.accessible ? ", wheelchair space" : ""}${booked ? ", booked" : ""}`}
                                          aria-pressed={isPicked}
                                          className={clsx("num relative grid h-6 w-6 shrink-0 place-items-center rounded-t-[8px] rounded-b-[4px] text-[8.5px] font-semibold transition-transform duration-100 hover:scale-110",
                                            out ? "border border-dashed border-white/25 text-white/35" : st.accessible ? "bg-white" : "text-[#111]",
                                            isPicked && "z-10 scale-[1.18] ring-2 ring-white ring-offset-2 ring-offset-[#12123a]",
                                            paint.has(st.id) && "z-10 scale-[1.15] ring-2 ring-sun ring-offset-1 ring-offset-[#12123a]",
                                            tool !== "select" && "cursor-crosshair")}
                                          style={out ? undefined : st.accessible ? { color } : { background: color, opacity: st.state === "sold" ? 0.45 : 1 }}>
                                          {out ? <IX size={10} /> : st.accessible ? <IWheelchair size={14} /> : st.number}
                                          {booked && !out && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-[#12123a] bg-sun" />}
                                        </button>
                                      );
                                    })}
                                  </div>
                                ))}
                              </div>
                              {pill}
                              <span className="flex shrink-0 overflow-hidden rounded-full bg-white/[0.06] text-[13px] leading-none">
                                <button type="button" onClick={() => growRow(row.row, -1)} aria-label={`One seat fewer in row ${row.row}`} title="Remove a seat" className="grid h-6 w-6 place-items-center text-fg-3 hover:bg-white/15 hover:text-white">−</button>
                                <button type="button" onClick={() => growRow(row.row, 1)} aria-label={`One seat more in row ${row.row}`} title="Add a seat" className="grid h-6 w-6 place-items-center text-fg-3 hover:bg-white/15 hover:text-white">+</button>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-2.5 flex justify-center gap-2">
                        <button type="button" onClick={() => addRowTo(sec)} className="flex items-center gap-1 rounded-full border border-dashed border-white/25 px-3 py-1 text-[12px] text-fg-2 hover:border-white/50 hover:text-white"><IPlus size={12} />Add row</button>
                        {sec.rows.length > 1 && <button type="button" onClick={() => dropRowFrom(sec)} className="rounded-full px-3 py-1 text-[12px] text-fg-3 hover:bg-white/10 hover:text-white">Remove back row</button>}
                      </div>
                    </section>
                  );
                })}
              </div>
              <div className="mt-5 flex justify-center">
                <button type="button" onClick={() => { setAdding(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex items-center gap-1.5 rounded-full bg-white/[0.08] px-4 py-2 text-[13px] font-semibold hover:bg-white/[0.14]"><IPlus size={14} />Add section</button>
              </div>
            </div>
            {box && <div className="pointer-events-none absolute rounded-[6px] border border-white/70 bg-white/10" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />}
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-fg-2">
            <li className="flex items-center gap-2"><span className="grid h-4 w-4 place-items-center rounded-t-[5px] rounded-b-[3px] bg-white text-tickets"><IWheelchair size={11} /></span>Wheelchair space</li>
            <li className="flex items-center gap-2"><span className="grid h-4 w-4 place-items-center rounded-t-[5px] rounded-b-[3px] border border-dashed border-white/30 text-white/40"><IX size={8} /></span>Taken out</li>
            <li className="flex items-center gap-2"><span className="h-4 w-4 rounded-t-[5px] rounded-b-[3px] bg-white/40" />Sold before Brittix</li>
            <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-sun" />Booked by a customer</li>
          </ul>
        </div>
      </div>

      {/* Action dock */}
      {picked.size > 0 && (
        <div className="sticky bottom-24 z-20 md:bottom-6">
          <div className="mx-auto max-w-[980px] rounded-[24px] border border-white/10 bg-[#17174a]/95 p-3.5 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-[#111]">
                <ISeat size={15} />{plural(picked.size, "seat")}{fullRows.length ? ` · ${plural(fullRows.length, "row")}` : ""}
              </span>
              <DockBtn icon={<IGap size={16} />} onClick={takeOut}>Take out</DockBtn>
              <DockBtn icon={<IPlus size={16} />} onClick={putBack}>Put back</DockBtn>
              <DockBtn icon={<IWheelchair size={16} />} onClick={() => wheelchair(true)}>Wheelchair</DockBtn>
              <DockBtn icon={<ISeat size={16} />} onClick={() => wheelchair(false)}>Normal</DockBtn>
              <button type="button" onClick={() => setPicked(new Set())} className="ml-auto flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] text-fg-3 hover:text-white"><IX size={14} />Clear</button>
            </div>
            {fullRows.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-fg-3">Rows</span>
                <div className="flex items-center rounded-full bg-white/[0.08]">
                  <button type="button" aria-label="One seat fewer in each row" onClick={() => setFullRows((r) => resizeRow(r, Math.max(1, rowTotal(r) - 1)), "One seat fewer in each selected row.")} className="grid h-9 w-9 place-items-center text-[17px]">−</button>
                  <span className="num min-w-[92px] text-center text-[13px]">{sameSeats ?? "–"} seats each</span>
                  <button type="button" aria-label="One seat more in each row" onClick={() => setFullRows((r) => resizeRow(r, Math.min(80, rowTotal(r) + 1)), "One seat more in each selected row.")} className="grid h-9 w-9 place-items-center text-[17px]">+</button>
                </div>
                <DockBtn icon={<IPlus size={16} />} onClick={addRowBehind}>Add row behind</DockBtn>
                <DockBtn icon={<IX size={15} />} onClick={deleteRows}>Delete {fullRows.length === 1 ? "row" : "rows"}</DockBtn>
                {map.sections.length > 1 && (
                  <select aria-label="Move rows to section" value="" onChange={(e) => e.target.value && moveRows(e.target.value)}
                    className="h-9 rounded-full border border-hair bg-white/[0.08] px-3 text-[13px] outline-none">
                    <option value="">Move to section…</option>
                    {map.sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                )}
                {fullRows.length === 1 && (
                  <label className="flex items-center gap-2 text-[13px] text-fg-2">Name
                    <input key={fullRows[0].row.name} defaultValue={fullRows[0].row.name} maxLength={4} aria-label="Row name"
                      onBlur={(e) => renameRow(fullRows[0].row, e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                      className="num h-9 w-16 rounded-full border border-hair bg-white/[0.08] px-3 text-center uppercase outline-none focus:border-white/40" />
                  </label>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const fieldCls = "mt-1 h-10 w-full rounded-[12px] border border-hair bg-tint px-3 text-[14px] outline-none focus:border-white/40";

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const set = (v: number) => onChange(Math.max(min, Math.min(max, Math.round(v) || min)));
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="label">{label}</span>
      <div className="flex shrink-0 items-center rounded-[12px] border border-hair bg-tint">
        <button type="button" aria-label={`Fewer: ${label}`} onClick={() => set(value - 1)} disabled={value <= min} className="grid h-9 w-9 place-items-center text-[17px] disabled:opacity-30">−</button>
        <input type="number" min={min} max={max} value={text} aria-label={label}
          onChange={(e) => setText(e.target.value)} onBlur={() => { if (Number(text) !== value) set(Number(text)); }} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          className="num h-9 w-12 bg-transparent text-center text-[14px] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
        <button type="button" aria-label={`More: ${label}`} onClick={() => set(value + 1)} disabled={value >= max} className="grid h-9 w-9 place-items-center text-[17px] disabled:opacity-30">+</button>
      </div>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="card rounded-[18px] px-4 py-3">
      <p className="label flex items-center gap-1.5">{icon}{label}</p>
      <p className="num mt-1 text-[22px] font-semibold leading-none">{value}</p>
    </div>
  );
}

function SmallBtn({ children, onClick, disabled, danger }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={clsx("flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] disabled:opacity-30", danger ? "text-flame-2 hover:bg-flame/10" : "bg-tint hover:bg-tint-2")}>
      {children}
    </button>
  );
}

function DockBtn({ icon, children, onClick }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3.5 py-2 text-[13px] font-medium hover:bg-white/[0.16]">
      {icon}{children}
    </button>
  );
}

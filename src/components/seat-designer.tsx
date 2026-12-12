"use client";

/**
 * Seat layout designer for the owner and organiser dashboards. An organiser sets price zones, then builds the
 * venue from the stage backwards as sections of rows split into blocks (aisles between blocks), and taps seats
 * on the live plan to remove them (pillars, gaps) or mark wheelchair spaces. Saved as the event's seat_map.
 */
import { useMemo, useState } from "react";
import clsx from "clsx";
import { DbEvent, SeatMap, SeatMapSection, SeatZone, compileSeatMap, gbp } from "@/lib/data";
import { IAccess } from "@/components/icons";

const COLORS = ["#ff5a24", "#8b7bff", "#2ec4b6", "#f7b32b", "#f012b4", "#4da3ff", "#9be15d", "#ff8fab"];
const uid = () => Math.random().toString(36).slice(2, 8);
const MAX_SEATS = 5000;

/** The layout an event already has: its saved design, or the plain hall it gets without one (same seat numbers). */
export function startingMap(e: DbEvent): SeatMap {
  if (e.seat_map?.sections?.length) return e.seat_map;
  const perRow = e.capacity > 240 ? 20 : e.capacity > 120 ? 16 : 12;
  const rows = Math.max(1, Math.min(26, Math.ceil(e.capacity / perRow)));
  const blocks = perRow === 12 ? [3, 6, 3] : perRow === 16 ? [4, 8, 4] : [4, 12, 4];
  const vip = e.vip_price_pence != null;
  const vipRows = vip ? Math.min(2, Math.max(1, rows - 1)) : 0;
  const zones: SeatZone[] = [{ id: "standard", name: "Standard", price_pence: e.price_pence, color: COLORS[1] }];
  if (vip) zones.unshift({ id: "vip", name: "VIP", price_pence: e.vip_price_pence!, color: COLORS[0] });
  const sections: SeatMapSection[] = [];
  if (vipRows) sections.push({ id: uid(), name: "VIP", zone: "vip", rows: vipRows, blocks, numbering: "rtl" });
  if (rows - vipRows > 0) sections.push({ id: uid(), name: "Stalls", zone: "standard", rows: rows - vipRows, blocks, numbering: "rtl" });
  return { v: 1, zones, sections, removed: [], accessible: [] };
}

const TEMPLATES: { name: string; note: string; make: (price: number) => SeatMap }[] = [
  {
    name: "Theatre",
    note: "VIP front rows, stalls in three blocks, balcony",
    make: (p) => ({
      v: 1, removed: [], accessible: [],
      zones: [
        { id: "vip", name: "VIP", price_pence: Math.round(p * 1.8), color: COLORS[0] },
        { id: "stalls", name: "Stalls", price_pence: p, color: COLORS[1] },
        { id: "balcony", name: "Balcony", price_pence: Math.round(p * 0.75), color: COLORS[2] },
      ],
      sections: [
        { id: uid(), name: "VIP", zone: "vip", rows: 2, blocks: [4, 10, 4], numbering: "ltr" },
        { id: uid(), name: "Stalls", zone: "stalls", rows: 8, blocks: [6, 12, 6], numbering: "ltr" },
        { id: uid(), name: "Balcony", zone: "balcony", rows: 4, blocks: [10, 10], numbering: "ltr" },
      ],
    }),
  },
  {
    name: "Hall",
    note: "One price, two aisles",
    make: (p) => ({
      v: 1, removed: [], accessible: [],
      zones: [{ id: "standard", name: "Standard", price_pence: p, color: COLORS[1] }],
      sections: [{ id: uid(), name: "Hall", zone: "standard", rows: 10, blocks: [5, 10, 5], numbering: "ltr" }],
    }),
  },
  {
    name: "Concert",
    note: "Front, middle and rear price bands",
    make: (p) => ({
      v: 1, removed: [], accessible: [],
      zones: [
        { id: "front", name: "Front", price_pence: Math.round(p * 1.5), color: COLORS[0] },
        { id: "middle", name: "Middle", price_pence: p, color: COLORS[3] },
        { id: "rear", name: "Rear", price_pence: Math.round(p * 0.7), color: COLORS[2] },
      ],
      sections: [
        { id: uid(), name: "Front", zone: "front", rows: 4, blocks: [8, 8], numbering: "ltr" },
        { id: uid(), name: "Middle", zone: "middle", rows: 8, blocks: [6, 10, 6], numbering: "ltr" },
        { id: uid(), name: "Rear", zone: "rear", rows: 6, blocks: [6, 10, 6], numbering: "ltr" },
      ],
    }),
  },
];

type Tool = "remove" | "accessible";

export function SeatDesigner({ event, hasSales, onSave, onClose }: {
  event: DbEvent; hasSales: boolean; onSave: (map: SeatMap, total: number, minPrice: number) => Promise<string | null>; onClose: () => void;
}) {
  const [map, setMap] = useState<SeatMap>(() => structuredClone(startingMap(event)));
  const [open, setOpen] = useState<string | null>(map.sections[0]?.id ?? null);
  const [tool, setTool] = useState<Tool>("remove");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [dirty, setDirty] = useState(false);

  const compiled = useMemo(() => compileSeatMap(map), [map]);
  const update = (m: SeatMap) => { setMap(m); setDirty(true); setMsg(""); };
  const zoneOf = (id: string) => map.zones.find((z) => z.id === id);

  const setSection = (id: string, patch: Partial<SeatMapSection>) => update({ ...map, sections: map.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const moveSection = (i: number, d: -1 | 1) => {
    const next = [...map.sections];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    update({ ...map, sections: next });
  };
  const addSection = () => {
    const s: SeatMapSection = { id: uid(), name: `Section ${map.sections.length + 1}`, zone: map.zones[map.zones.length - 1].id, rows: 4, blocks: [6, 10, 6], numbering: "ltr" };
    update({ ...map, sections: [...map.sections, s] });
    setOpen(s.id);
  };
  const setZone = (id: string, patch: Partial<SeatZone>) => update({ ...map, zones: map.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) });
  const addZone = () => {
    const used = new Set(map.zones.map((z) => z.color));
    update({ ...map, zones: [...map.zones, { id: uid(), name: `Zone ${map.zones.length + 1}`, price_pence: map.zones[0]?.price_pence ?? 1500, color: COLORS.find((c) => !used.has(c)) ?? COLORS[0] }] });
  };
  const toggleSeat = (id: string) => {
    const key = tool === "remove" ? "removed" : "accessible";
    const otherKey = key === "removed" ? "accessible" : "removed";
    // Built from the latest map, so quick taps in a row all count
    setMap((m) => {
      const list = new Set(m[key]);
      if (list.has(id)) list.delete(id); else list.add(id);
      // A removed seat can't also be a wheelchair space
      return { ...m, [key]: [...list], [otherKey]: m[otherKey].filter((x) => x !== id) };
    });
    setDirty(true);
    setMsg("");
  };

  const save = async () => {
    if (!compiled.total) return setMsg("Add at least one seat.");
    if (compiled.total > MAX_SEATS) return setMsg(`That's ${compiled.total} seats. The most is ${MAX_SEATS}.`);
    if (map.zones.some((z) => !z.name.trim())) return setMsg("Give every price zone a name.");
    const usedZones = map.zones.filter((z) => compiled.counts[z.id]);
    setSaving(true);
    const err = await onSave(map, compiled.total, Math.min(...usedZones.map((z) => z.price_pence)));
    setSaving(false);
    if (err) return setMsg(err);
    setDirty(false);
    setMsg("Seat layout saved. Customers now see this plan.");
  };

  const revenue = map.zones.reduce((n, z) => n + (compiled.counts[z.id] ?? 0) * z.price_pence, 0);
  // Front of the plan first, as the organiser sees it from the stage
  const plan = useMemo(() => [...compiled.sections].reverse().map((s) => ({ ...s, rows: [...s.rows].reverse() })), [compiled]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="label">Seat layout designer</p>
          <p className="mt-1 text-[20px] font-semibold">{event.title} {event.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => { if (!dirty || confirm("Leave without saving your changes?")) onClose(); }} className="rounded-full bg-tint px-4 py-2.5 text-[14px] hover:bg-tint-2">Back to seats</button>
          <button type="button" onClick={save} disabled={saving || !dirty} className="rounded-full bg-flame px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-flame-2 disabled:opacity-40">{saving ? "Saving…" : "Save layout"}</button>
        </div>
      </div>
      {hasSales && <p className="rounded-[16px] bg-sun/15 px-4 py-3 text-[13.5px] text-sun">This event already has sold or held seats. They keep their seat numbers, so change rows and blocks carefully.</p>}
      {msg && <p role="status" className={clsx("text-[14px]", msg.startsWith("Seat layout saved") ? "text-track-fg" : "text-flame-2")}>{msg}</p>}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[400px_minmax(0,1fr)]">
        {/* Controls */}
        <div className="space-y-5">
          <div className="card rounded-[22px] p-5">
            <p className="text-[15px] font-semibold">Start from a template</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {TEMPLATES.map((t) => (
                <button key={t.name} type="button" title={t.note}
                  onClick={() => { if (confirm(`Replace the current layout with the ${t.name} template?`)) { const m = t.make(event.price_pence || 1500); update(m); setOpen(m.sections[0].id); } }}
                  className="rounded-[16px] bg-tint px-3 py-3 text-left hover:bg-tint-2">
                  <span className="block text-[14px] font-medium">{t.name}</span>
                  <span className="mt-0.5 block text-[11.5px] leading-snug text-fg-3">{t.note}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card rounded-[22px] p-5">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-semibold">Price zones</p>
              <button type="button" onClick={addZone} disabled={map.zones.length >= 8} className="rounded-full bg-tint px-3 py-1.5 text-[13px] hover:bg-tint-2 disabled:opacity-40">+ Zone</button>
            </div>
            <ul className="mt-3 space-y-2">
              {map.zones.map((z) => {
                const used = map.sections.some((s) => s.zone === z.id);
                return (
                  <li key={z.id} className="flex items-center gap-2">
                    <label className="relative h-9 w-9 shrink-0 cursor-pointer rounded-full" style={{ background: z.color }} title="Colour">
                      <input type="color" value={z.color} onChange={(e) => setZone(z.id, { color: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`${z.name} colour`} />
                    </label>
                    <input value={z.name} onChange={(e) => setZone(z.id, { name: e.target.value })} aria-label="Zone name" className="h-10 min-w-0 flex-1 rounded-[12px] border border-hair bg-tint px-3 text-[14px] outline-none focus:border-white/40" />
                    <div className="flex h-10 w-[96px] items-center rounded-[12px] border border-hair bg-tint px-2.5 focus-within:border-white/40">
                      <span className="text-[13px] text-fg-3">£</span>
                      <input type="number" min={0} step="0.5" value={z.price_pence / 100} aria-label={`${z.name} price`}
                        onChange={(e) => setZone(z.id, { price_pence: Math.max(0, Math.round(Number(e.target.value) * 100)) })}
                        className="num h-full w-full bg-transparent pl-1 text-[14px] outline-none" />
                    </div>
                    <button type="button" disabled={used || map.zones.length === 1} onClick={() => update({ ...map, zones: map.zones.filter((x) => x.id !== z.id) })}
                      title={used ? "Used by a section" : "Remove zone"} aria-label={`Remove ${z.name}`} className="grid h-9 w-9 place-items-center rounded-full text-fg-3 hover:bg-tint-2 disabled:opacity-25">×</button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="card rounded-[22px] p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[15px] font-semibold">Sections</p>
                <p className="text-[12px] text-fg-3">From the stage backwards. Rows are lettered A, B, C… from the front.</p>
              </div>
              <button type="button" onClick={addSection} disabled={map.sections.length >= 12} className="shrink-0 rounded-full bg-tint px-3 py-1.5 text-[13px] hover:bg-tint-2 disabled:opacity-40">+ Section</button>
            </div>
            <ul className="mt-3 space-y-2">
              {map.sections.map((s, i) => {
                const z = zoneOf(s.zone);
                const isOpen = open === s.id;
                const seats = s.rows * s.blocks.reduce((a, b) => a + b, 0);
                return (
                  <li key={s.id} className="overflow-hidden rounded-[16px] border border-hair">
                    <button type="button" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-white/[0.03]">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: z?.color }} />
                      <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{s.name}</span>
                      <span className="num shrink-0 text-[12px] text-fg-3">{s.rows} × {s.blocks.join("+")} · {seats}</span>
                      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className={clsx("shrink-0 transition-transform", isOpen && "rotate-180")}><path d="M1 3l4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.5" /></svg>
                    </button>
                    {isOpen && (
                      <div className="space-y-3 border-t border-hair px-3.5 py-3.5">
                        <div className="grid grid-cols-2 gap-2">
                          <label className="block"><span className="label">Name</span>
                            <input value={s.name} onChange={(e) => setSection(s.id, { name: e.target.value })} className="mt-1 h-10 w-full rounded-[12px] border border-hair bg-tint px-3 text-[14px] outline-none focus:border-white/40" />
                          </label>
                          <label className="block"><span className="label">Price zone</span>
                            <select value={s.zone} onChange={(e) => setSection(s.id, { zone: e.target.value })} className="mt-1 h-10 w-full rounded-[12px] border border-hair bg-tint px-2 text-[14px] outline-none">
                              {map.zones.map((zz) => <option key={zz.id} value={zz.id}>{zz.name} · {gbp(zz.price_pence)}</option>)}
                            </select>
                          </label>
                        </div>
                        <Stepper label="Rows" value={s.rows} min={1} max={40} onChange={(v) => setSection(s.id, { rows: v })} />
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="label">Seats per block (aisles between)</span>
                            <div className="flex gap-1">
                              <button type="button" disabled={s.blocks.length >= 6} onClick={() => setSection(s.id, { blocks: [...s.blocks, s.blocks[s.blocks.length - 1]] })} className="rounded-full bg-tint px-2.5 py-1 text-[12px] hover:bg-tint-2 disabled:opacity-40">+ Block</button>
                              <button type="button" disabled={s.blocks.length <= 1} onClick={() => setSection(s.id, { blocks: s.blocks.slice(0, -1) })} className="rounded-full bg-tint px-2.5 py-1 text-[12px] hover:bg-tint-2 disabled:opacity-40">− Block</button>
                            </div>
                          </div>
                          <div className="mt-2 grid grid-cols-3 gap-2">
                            {s.blocks.map((n, bi) => (
                              <Stepper key={bi} small label={s.blocks.length === 1 ? "Seats" : bi === 0 ? "Left" : bi === s.blocks.length - 1 ? "Right" : "Centre"} value={n} min={1} max={60}
                                onChange={(v) => setSection(s.id, { blocks: s.blocks.map((x, k) => (k === bi ? v : x)) })} />
                            ))}
                          </div>
                        </div>
                        <label className="block"><span className="label">Seat numbers</span>
                          <select value={s.numbering} onChange={(e) => setSection(s.id, { numbering: e.target.value as SeatMapSection["numbering"] })} className="mt-1 h-10 w-full rounded-[12px] border border-hair bg-tint px-2 text-[14px] outline-none">
                            <option value="ltr">1 on the left (facing the stage)</option>
                            <option value="rtl">1 on the right (facing the stage)</option>
                          </select>
                        </label>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button type="button" disabled={i === 0} onClick={() => moveSection(i, -1)} className="rounded-full bg-tint px-3 py-1.5 text-[12.5px] hover:bg-tint-2 disabled:opacity-30">Move nearer stage</button>
                          <button type="button" disabled={i === map.sections.length - 1} onClick={() => moveSection(i, 1)} className="rounded-full bg-tint px-3 py-1.5 text-[12.5px] hover:bg-tint-2 disabled:opacity-30">Move back</button>
                          <button type="button" onClick={() => { const c = { ...s, id: uid(), name: `${s.name} copy` }; update({ ...map, sections: [...map.sections.slice(0, i + 1), c, ...map.sections.slice(i + 1)] }); setOpen(c.id); }} className="rounded-full bg-tint px-3 py-1.5 text-[12.5px] hover:bg-tint-2">Duplicate</button>
                          <button type="button" disabled={map.sections.length === 1} onClick={() => update({ ...map, sections: map.sections.filter((x) => x.id !== s.id) })} className="rounded-full px-3 py-1.5 text-[12.5px] text-flame-2 hover:bg-flame/10 disabled:opacity-30">Delete</button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Live plan */}
        <div className="min-w-0 space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Summary label="Seats" value={String(compiled.total)} />
            <Summary label="Sections" value={String(map.sections.length)} />
            <Summary label="Wheelchair spaces" value={String(map.accessible.length)} />
            <Summary label="Full house" value={revenue ? gbp(revenue) : "£0"} />
          </div>

          <div className="card rounded-[22px]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hair px-5 py-3.5">
              <p className="text-[13px] text-fg-2">Tap a seat to {tool === "remove" ? "remove it (pillar, gap, sound desk) or bring it back" : "mark it as a wheelchair space"}.</p>
              <div className="flex gap-1 rounded-full bg-tint p-1" role="radiogroup" aria-label="Tap tool">
                {(["remove", "accessible"] as Tool[]).map((t) => (
                  <button key={t} type="button" role="radio" aria-checked={tool === t} onClick={() => setTool(t)}
                    className={clsx("rounded-full px-3.5 py-1.5 text-[12.5px] font-medium", tool === t ? "bg-white text-[#111]" : "text-fg-2")}>
                    {t === "remove" ? "Remove seats" : "Wheelchair spaces"}
                  </button>
                ))}
              </div>
            </div>
            <div className="no-scrollbar overflow-auto px-5 pb-6 pt-5">
              <div className="mx-auto w-max min-w-full">
                <div className="mx-auto mb-8 w-[min(560px,80%)]">
                  <div className="brand-line h-[3px] rounded-full" />
                  <p className="mt-2 text-center text-[11px] font-semibold uppercase tracking-[0.5em] text-fg-2 [margin-right:-0.5em]">Stage</p>
                </div>
                <div className="space-y-6">
                  {plan.map((sec, si) => {
                    const z = zoneOf(sec.tierId);
                    return (
                      <section key={si} aria-label={sec.title}>
                        <div className="mb-2.5 flex items-center justify-center gap-2 text-[11.5px] uppercase tracking-[0.12em] text-fg-2">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: z?.color }} />
                          {sec.title} · {z ? gbp(z.price_pence) : ""}
                        </div>
                        <div className="space-y-1.5">
                          {sec.rows.map((row) => (
                            <div key={row.row} className="flex items-center justify-center gap-2">
                              <span className="num w-6 text-center text-[10.5px] text-fg-3">{row.row}</span>
                              <div className="flex gap-4">
                                {row.blocks!.map((b, bi) => "seats" in b && (
                                  <div key={bi} className="flex gap-[4px]">
                                    {b.seats.map((st) => {
                                      if (!st) return null;
                                      const realId = st.hidden ? st.id.replace(/-gap$/, "") : st.id;
                                      return (
                                        <button key={st.id} type="button" onClick={() => toggleSeat(realId)}
                                          title={`${realId}${st.hidden ? " (removed)" : st.accessible ? " (wheelchair space)" : ""}`}
                                          aria-label={`Seat ${realId}${st.hidden ? ", removed" : st.accessible ? ", wheelchair space" : ""}`}
                                          className={clsx("num grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[6px] text-[8.5px] font-medium transition-transform hover:scale-110",
                                            st.hidden ? "border border-dashed border-white/15 text-transparent" : "text-[#111]")}
                                          style={st.hidden ? undefined : { background: st.accessible ? "#fff" : z?.color }}>
                                          {st.hidden ? "" : st.accessible ? <IAccess size={12} /> : st.number}
                                        </button>
                                      );
                                    })}
                                  </div>
                                ))}
                              </div>
                              <span className="num w-6 text-center text-[10.5px] text-fg-3">{row.row}</span>
                            </div>
                          ))}
                        </div>
                      </section>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-fg-2">
            {map.zones.map((z) => (
              <li key={z.id} className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[4px]" style={{ background: z.color }} />{z.name} · {gbp(z.price_pence)} <span className="num text-fg-3">{compiled.counts[z.id] ?? 0} seats</span></li>
            ))}
            <li className="flex items-center gap-2"><span className="grid h-3.5 w-3.5 place-items-center rounded-[4px] bg-white text-[#111]"><IAccess size={9} /></span>Wheelchair space</li>
            <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[4px] border border-dashed border-white/30" />Removed</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function Stepper({ label, value, min, max, onChange, small }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; small?: boolean }) {
  const set = (v: number) => onChange(Math.max(min, Math.min(max, Math.round(v) || min)));
  return (
    <div className={clsx(!small && "flex items-center justify-between")}>
      <span className="label">{label}</span>
      <div className={clsx("flex items-center rounded-[12px] border border-hair bg-tint", small ? "mt-1" : "")}>
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} onClick={() => set(value - 1)} disabled={value <= min} className="grid h-9 w-9 place-items-center text-[17px] disabled:opacity-30">−</button>
        <input type="number" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={label}
          className="num h-9 w-full min-w-[36px] bg-transparent text-center text-[14px] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
        <button type="button" aria-label={`More ${label.toLowerCase()}`} onClick={() => set(value + 1)} disabled={value >= max} className="grid h-9 w-9 place-items-center text-[17px] disabled:opacity-30">+</button>
      </div>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="card rounded-[18px] px-4 py-3">
      <p className="label">{label}</p>
      <p className="num mt-1 text-[22px] font-semibold leading-none">{value}</p>
    </div>
  );
}

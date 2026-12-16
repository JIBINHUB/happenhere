"use client";

/**
 * Owner overview (brittix.com/jibin): sales analytics from the real bookings in Supabase.
 * Kept minimal: plain numbers with change against the period before, one chart (period before dashed,
 * show dates marked), a sortable event list, latest orders, this month, order sizes and a sales calendar.
 * Click an event to focus everything on it.
 */
import * as React from "react";
import clsx from "clsx";
import type { Booking } from "@/lib/admin-api";
import { type EventItem, gbp, img } from "@/lib/data";

const DAY = 86_400_000;
const DAYS = 730;
const RANGES = [
  { id: "7d", label: "7D", days: 7, bucket: 1 },
  { id: "30d", label: "30D", days: 30, bucket: 1 },
  { id: "90d", label: "90D", days: 90, bucket: 3 },
  { id: "1y", label: "12M", days: 364, bucket: 7 },
] as const;
type Metric = "money" | "tickets" | "orders" | "customers";
const METRICS: { id: Metric; label: string }[] = [
  { id: "money", label: "Money taken" },
  { id: "tickets", label: "Tickets sold" },
  { id: "orders", label: "Orders" },
  { id: "customers", label: "Customers" },
];
// One accent (Brittix aurora) on white and greys
const C = { blue: "#7cc6f6", lilac: "#b8b2f0", peach: "#f6b5a0", amber: "#ffb347", good: "#4cd964", bad: "#ff7444" };

const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0);
const sum = (a: number[], from: number, to: number) => {
  let s = 0;
  for (let i = Math.max(0, from); i < Math.min(a.length, to); i++) s += a[i];
  return s;
};
const pct = (a: number, b: number) => (b === 0 ? (a > 0 ? Infinity : 0) : ((a - b) / b) * 100);
const fmt = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}k` : Math.round(n).toLocaleString("en-GB"));
const pounds = (p: number) => (p >= 1e6 ? `£${(p / 1e5).toFixed(1)}k` : gbp(Math.round(p)));
const dayLabel = (daysAgo: number, long = false) =>
  new Date(Date.now() - daysAgo * DAY).toLocaleDateString("en-GB", long ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" });
const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - +new Date(iso)) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};

function useTween(target: number, ms = 650) {
  const [v, setV] = React.useState(target);
  const from = React.useRef(target);
  React.useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const f = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      const cur = a + (target - a) * (1 - Math.pow(1 - p, 3));
      setV(cur);
      from.current = cur;
      if (p < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

type Series = Record<Metric, number[]>;

export function OwnerAnalytics({ bookings: all, events, organisers }: { bookings: Booking[]; events: EventItem[]; organisers: number }) {
  const [range, setRange] = React.useState<(typeof RANGES)[number]["id"]>("30d");
  const [metric, setMetric] = React.useState<Metric>("money");
  const [compare, setCompare] = React.useState(true);
  const [focus, setFocus] = React.useState("");
  const [sort, setSort] = React.useState<{ key: "tickets" | "orders" | "money" | "avg"; dir: 1 | -1 }>({ key: "money", dir: -1 });

  const R = RANGES.find((r) => r.id === range)!;
  const bySlug = React.useMemo(() => new Map(events.map((e) => [e.slug, e])), [events]);
  const live = React.useMemo(() => all.filter((b) => b.status !== "cancelled"), [all]);
  const today = startOfDay(Date.now());
  const idx = React.useCallback((iso: string) => DAYS - 1 - Math.round((today - startOfDay(+new Date(iso))) / DAY), [today]);

  const build = React.useCallback((list: Booking[]): Series => {
    const s: Series = { money: Array(DAYS).fill(0), tickets: Array(DAYS).fill(0), orders: Array(DAYS).fill(0), customers: Array(DAYS).fill(0) };
    const seen = new Set<string>();
    [...list].sort((a, b) => a.created_at.localeCompare(b.created_at)).forEach((b) => {
      const i = idx(b.created_at);
      if (i < 0 || i >= DAYS) return;
      s.money[i] += b.total_pence ?? 0;
      s.tickets[i] += b.quantity;
      s.orders[i] += 1;
      const who = b.email.toLowerCase();
      if (!seen.has(who)) { seen.add(who); s.customers[i] += 1; } // new customers that day
    });
    return s;
  }, [idx]);

  const active = React.useMemo(() => (focus ? live.filter((b) => b.event_slug === focus) : live), [live, focus]);
  const agg = React.useMemo(() => build(active), [active, build]);
  const inRange = (b: Booking, off = 0) => { const i = idx(b.created_at); return i >= DAYS - (off + 1) * R.days && i < DAYS - off * R.days; };
  const uniq = (list: Booking[]) => new Set(list.map((b) => b.email.toLowerCase())).size;
  const totals: Record<Metric, number> = {
    money: sum(agg.money, DAYS - R.days, DAYS), tickets: sum(agg.tickets, DAYS - R.days, DAYS),
    orders: sum(agg.orders, DAYS - R.days, DAYS), customers: uniq(active.filter((b) => inRange(b))),
  };
  const prev: Record<Metric, number> = {
    money: sum(agg.money, DAYS - 2 * R.days, DAYS - R.days), tickets: sum(agg.tickets, DAYS - 2 * R.days, DAYS - R.days),
    orders: sum(agg.orders, DAYS - 2 * R.days, DAYS - R.days), customers: uniq(active.filter((b) => inRange(b, 1))),
  };
  const seesMoney = live.every((b) => b.total_pence != null);

  // Repeat customers: people with more than one order (all time)
  const perPerson = new Map<string, number>();
  active.forEach((b) => perPerson.set(b.email.toLowerCase(), (perPerson.get(b.email.toLowerCase()) ?? 0) + 1));
  const repeat = [...perPerson.values()].filter((n) => n > 1).length;
  const repeatPct = perPerson.size ? (repeat / perPerson.size) * 100 : 0;

  const buckets = React.useMemo(() => {
    const n = Math.ceil(R.days / R.bucket);
    const cur: number[] = [], before: number[] = [], labels: number[] = [];
    for (let b = 0; b < n; b++) {
      const end = DAYS - (n - 1 - b) * R.bucket;
      cur.push(sum(agg[metric], end - R.bucket, end));
      before.push(sum(agg[metric], end - R.bucket - R.days, end - R.days));
      labels.push(DAYS - end);
    }
    return { cur, before, labels };
  }, [agg, metric, R]);

  // Show dates inside the range, marked on the chart
  const notes = events
    .filter((e) => !focus || e.slug === focus)
    .map((e) => ({ daysAgo: Math.round((today - startOfDay(+new Date(e.startsAt))) / DAY), text: `${e.title} show`, slug: e.slug }))
    .filter((n) => n.daysAgo >= 0 && n.daysAgo < R.days)
    .slice(0, 6);

  // Event table
  const sparkStep = Math.max(1, Math.round(R.days / 16));
  const rows = React.useMemo(() => {
    const slugs = new Set([...live.map((b) => b.event_slug), ...events.filter((e) => +new Date(e.startsAt) > Date.now() && e.onSale).map((e) => e.slug)]);
    return [...slugs].map((slug) => {
      const list = live.filter((b) => b.event_slug === slug);
      const s = build(list);
      const tickets = sum(s.tickets, DAYS - R.days, DAYS), before = sum(s.tickets, DAYS - 2 * R.days, DAYS - R.days);
      const money = sum(s.money, DAYS - R.days, DAYS), orders = sum(s.orders, DAYS - R.days, DAYS);
      const spark: number[] = [];
      for (let i = DAYS - R.days; i < DAYS; i += sparkStep) spark.push(sum(s.tickets, i, i + sparkStep));
      return { slug, e: bySlug.get(slug), tickets, orders, money, avg: tickets ? money / tickets : 0, delta: pct(tickets, before), spark, lifetime: list.reduce((n, b) => n + b.quantity, 0) };
    });
  }, [live, events, build, R, bySlug, sparkStep]);
  const sorted = [...rows].sort((a, b) => (a[sort.key] - b[sort.key]) * sort.dir || b.lifetime - a.lifetime);
  const rank = [...rows].sort((a, b) => b.lifetime - a.lifetime).map((r) => r.slug);

  // Order sizes
  const ranged = active.filter((b) => inRange(b));
  const sizes = [
    { l: "1 ticket", v: ranged.filter((b) => b.quantity === 1).length },
    { l: "2 tickets", v: ranged.filter((b) => b.quantity === 2).length },
    { l: "3 to 4 tickets", v: ranged.filter((b) => b.quantity >= 3 && b.quantity <= 4).length },
    { l: "5 or more", v: ranged.filter((b) => b.quantity >= 5).length },
  ];

  // Heatmap: tickets per day, last 26 weeks
  const heat = React.useMemo(() => {
    const wd = new Date().getDay();
    const cols: { v: number; daysAgo: number }[][] = [];
    for (let w = 0; w < 26; w++) {
      const col: { v: number; daysAgo: number }[] = [];
      for (let d = 0; d < 7; d++) {
        const daysAgo = (25 - w) * 7 + (wd - d);
        col.push({ v: daysAgo >= 0 ? agg.tickets[DAYS - 1 - daysAgo] ?? 0 : -1, daysAgo });
      }
      cols.push(col);
    }
    return { cols, max: Math.max(1, ...cols.flat().map((c) => c.v)) };
  }, [agg]);

  // Months
  const months = React.useMemo(() => {
    const now = new Date();
    return [3, 2, 1, 0].map((m) => {
      const start = new Date(now.getFullYear(), now.getMonth() - m, 1).getTime(), end = new Date(now.getFullYear(), now.getMonth() - m + 1, 1).getTime();
      const list = active.filter((b) => +new Date(b.created_at) >= start && +new Date(b.created_at) < end);
      return { label: new Date(start).toLocaleDateString("en-GB", { month: "short" }), money: list.reduce((n, b) => n + (b.total_pence ?? 0), 0), tickets: list.reduce((n, b) => n + b.quantity, 0) };
    });
  }, [active]);
  const paidByCard = active.filter((b) => b.payment_status === "paid").length;
  const nextShow = events.filter((e) => (!focus || e.slug === focus) && +new Date(e.startsAt) > Date.now()).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  const lifetime = live.reduce((n, b) => n + b.quantity, 0);

  const focusE = focus ? bySlug.get(focus) : undefined;
  const rangeTickets = rows.reduce((n, r) => n + r.tickets, 0);

  return (
    <div>
      <style>{CSS}</style>

      {/* one quiet line: what you're looking at, and the period */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p className="num mr-auto text-[13px] text-fg-3">
          {focusE ? (
            <button type="button" onClick={() => setFocus("")} className="text-white hover:opacity-70">{focusE.title} <span className="text-fg-3">✕</span></button>
          ) : (
            <>{events.length} events · {organisers} organiser{organisers === 1 ? "" : "s"} · {fmt(lifetime)} tickets all time</>
          )}
        </p>
        <div className="flex gap-4">
          {RANGES.map((r) => (
            <button key={r.id} type="button" onClick={() => setRange(r.id)} className={clsx("num text-[12.5px] font-medium transition-colors", range === r.id ? "text-white" : "text-white/35 hover:text-white/70")}>{r.label}</button>
          ))}
        </div>
      </div>

      {/* numbers */}
      <div className="mt-8 grid grid-cols-2 gap-y-7 md:grid-cols-5">
        {METRICS.map((m) => (
          <Kpi key={m.id} label={m.label} value={totals[m.id]} money={m.id === "money"} hidden={m.id === "money" && !seesMoney} delta={pct(totals[m.id], prev[m.id])} active={metric === m.id} onClick={() => setMetric(m.id)} />
        ))}
        <div className="md:border-l md:border-white/8 md:pl-5">
          <p className="text-[12px] text-fg-3">Repeat customers</p>
          <Tween value={repeatPct} format={(n) => `${n.toFixed(0)}%`} className="mt-1.5 block text-[28px] font-medium tracking-[-0.03em]" />
          <p className="num mt-1 text-[11.5px] text-fg-3">{repeat} of {perPerson.size}</p>
        </div>
      </div>

      {/* chart */}
      <Section title={`${METRICS.find((m) => m.id === metric)!.label} · ${R.bucket > 1 ? `${R.bucket}-day steps` : "daily"}`}
        right={<button type="button" onClick={() => setCompare((c) => !c)} className={clsx("text-[12px] transition-colors", compare ? "text-white" : "text-white/35 hover:text-white/70")}>– – Period before</button>}>
        <Chart cur={buckets.cur} before={compare ? buckets.before : null} labels={buckets.labels} bucket={R.bucket} money={metric === "money"} notes={notes} keyId={range + metric + focus} />
      </Section>

      <div className="grid gap-x-12 xl:grid-cols-[1fr_300px]">
        {/* events */}
        <Section title="Events" right={<span className="text-[11.5px] text-fg-3">Tap one to focus</span>}>
          <div className="no-scrollbar overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-[13px]">
              <thead>
                <tr className="text-left text-[11.5px] text-fg-3">
                  <th className="pb-2 font-normal">Event</th>
                  {([["tickets", "Tickets"], ["orders", "Orders"], ["avg", "Avg"], ["money", "Money"]] as const).map(([k, l]) => (
                    <th key={k} className="pb-2 text-right font-normal">
                      <button type="button" onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (-s.dir as 1 | -1) : -1 }))} className={clsx("hover:text-white", sort.key === k && "text-white")}>
                        {l}{sort.key === k ? (sort.dir < 0 ? " ↓" : " ↑") : ""}
                      </button>
                    </th>
                  ))}
                  <th className="pb-2 pl-4 text-right font-normal">Trend</th>
                </tr>
              </thead>
              <tbody>
                {sorted.length === 0 && <tr><td colSpan={6} className="py-6 text-fg-3">No sales yet.</td></tr>}
                {sorted.map((r) => {
                  const on = focus === r.slug;
                  const days = r.e ? Math.round((startOfDay(+new Date(r.e.startsAt)) - today) / DAY) : null;
                  return (
                    <tr key={r.slug} onClick={() => setFocus(on ? "" : r.slug)} className={clsx("cursor-pointer border-t border-white/[0.06] transition-opacity", focus && !on && "opacity-40 hover:opacity-80")}>
                      <td className="py-3 pr-3">
                        <span className="flex items-center gap-3">
                          {r.e ? <Thumb e={r.e} size={28} /> : <span className="h-7 w-7 rounded-full bg-white/10" />}
                          <span className="min-w-0">
                            <span className="block max-w-[220px] truncate">{r.e?.title ?? r.slug}</span>
                            <span className="num block text-[11px] text-fg-3">
                              {days != null && days >= 0 ? (days === 0 ? "Today" : `In ${days} days`) : `${fmt(r.lifetime)} all time`}
                              {rangeTickets ? ` · ${Math.round((r.tickets / rangeTickets) * 100)}% of tickets` : ""}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="num py-3 text-right">
                        {fmt(r.tickets)}
                        <span className="ml-1.5 text-[10.5px]" style={{ color: r.delta >= 0 ? C.good : C.bad }}>{r.delta === Infinity ? "new" : r.delta ? `${r.delta > 0 ? "+" : ""}${r.delta.toFixed(0)}%` : ""}</span>
                      </td>
                      <td className="num py-3 text-right text-fg-2">{fmt(r.orders)}</td>
                      <td className="num py-3 text-right text-fg-2">{seesMoney && r.avg ? pounds(r.avg) : "—"}</td>
                      <td className="num py-3 text-right">{seesMoney ? pounds(r.money) : "—"}</td>
                      <td className="py-3 pl-4"><div className="flex justify-end"><Spark data={r.spark} w={72} h={20} /></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>

        {/* latest orders */}
        <Live bookings={focus ? all.filter((b) => b.event_slug === focus) : all} bySlug={bySlug} />
      </div>

      <div className="grid gap-x-12 lg:grid-cols-3">
        <Month months={months} paidByCard={paidByCard} orders={active.length} nextShow={nextShow} seesMoney={seesMoney} />
        <Section title="Order sizes">
          <Sizes sizes={sizes} total={ranged.length} keyId={range + focus} />
        </Section>
        <Section title="Sales calendar" right={<span className="text-[11.5px] text-fg-3">26 weeks</span>}>
          <Heatmap heat={heat} />
        </Section>
      </div>
    </div>
  );
}

const CSS = `
@keyframes bx-a-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@keyframes bx-a-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes bx-a-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.bx-in{animation:bx-a-in .35s cubic-bezier(.2,.8,.2,1) both}
.bx-grow{transform-origin:0 50%;animation:bx-a-grow .6s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion: reduce){.bx-in,.bx-grow{animation:none}}
`;

/* ---------- pieces ---------- */

function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-12 min-w-0 border-t border-white/8 pt-4">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-[13px] font-medium text-white/80">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

function Tween({ value, format, className }: { value: number; format: (n: number) => string; className?: string }) {
  const v = useTween(value);
  return <span className={clsx("num", className)}>{format(v)}</span>;
}

function Kpi({ label, value, money, hidden, delta, active, onClick }: {
  label: string; value: number; money: boolean; hidden: boolean; delta: number; active: boolean; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className="group text-left md:border-l md:border-white/8 md:pl-5 md:first:border-l-0 md:first:pl-0">
      <span className={clsx("flex items-center gap-1.5 text-[12px] transition-colors", active ? "text-white" : "text-fg-3 group-hover:text-white/80")}>
        {active && <span className="h-1 w-1 rounded-full bg-[image:var(--aurora)]" />}{label}
      </span>
      {hidden ? <span className="num mt-1.5 block text-[28px] font-medium">—</span>
        : <Tween value={value} format={(n) => (money ? pounds(n) : fmt(n))} className="mt-1.5 block text-[28px] font-medium tracking-[-0.03em]" />}
      <span className="num mt-1 block text-[11.5px]" style={{ color: delta >= 0 ? C.good : C.bad }}>
        {delta === Infinity ? "new" : `${delta >= 0 ? "+" : "−"}${Math.abs(delta).toFixed(1)}%`} <span className="text-fg-3">vs before</span>
      </span>
    </button>
  );
}

function Spark({ data, w, h }: { data: number[]; w: number; h: number }) {
  if (data.length < 2) return <svg width={w} height={h} />;
  const mx = Math.max(...data) || 1;
  const d = data.map((v, i) => `${i ? "L" : "M"}${((i / (data.length - 1)) * w).toFixed(1)} ${(h - 2 - (v / mx) * (h - 4)).toFixed(1)}`).join(" ");
  return <svg width={w} height={h} className="overflow-visible"><path d={d} fill="none" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" stroke="rgba(255,255,255,.55)" /></svg>;
}

function Thumb({ e, size }: { e: EventItem; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={img(e.thumb || e.cover, 120)} alt="" width={size} height={size} className="shrink-0 rounded-full bg-white/10 object-cover" style={{ width: size, height: size }}
    onError={(ev) => { ev.currentTarget.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="; }} />;
}

function Chart({ cur, before, labels, bucket, money, notes, keyId }: {
  cur: number[]; before: number[] | null; labels: number[]; bucket: number; money: boolean; notes: { daysAgo: number; text: string }[]; keyId: string;
}) {
  const wrap = React.useRef<HTMLDivElement | null>(null);
  const [W, setW] = React.useState(700);
  const [hi, setHi] = React.useState(-1);
  React.useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.getBoundingClientRect().width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 240, pl = 44, pr = 4, pt = 10, pb = 24;
  const iw = Math.max(10, W - pl - pr), ih = H - pt - pb;
  const raw = Math.max(1, ...cur, ...(before ?? []));
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const max = Math.ceil(raw / (mag / 2)) * (mag / 2);
  const n = cur.length;
  const X = (i: number) => pl + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
  const Y = (v: number) => pt + ih - (v / max) * ih;
  // monotone-ish smoothing that never dips below zero
  const smooth = (vals: number[]) => {
    const p = vals.map((v, i) => [X(i), Y(v)]);
    let d = `M${p[0][0]},${p[0][1]}`;
    for (let i = 1; i < p.length; i++) { const cx = (p[i - 1][0] + p[i][0]) / 2; d += ` C${cx},${p[i - 1][1]} ${cx},${p[i][1]} ${p[i][0]},${p[i][1]}`; }
    return d;
  };
  const curD = smooth(cur);
  const val = (v: number) => (money ? pounds(v) : fmt(v));
  const axis = (t: number) => (money ? (t >= 100000 ? `£${(t / 100000).toFixed(1)}k` : `£${Math.round(t / 100)}`) : t >= 1000 ? `${(t / 1000).toFixed(1)}k` : String(Math.round(t)));
  const xTicks = Math.min(W < 520 ? 3 : 5, n);
  const at = (daysAgo: number) => labels.findIndex((l) => l <= daysAgo && daysAgo < l + bucket);
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHi(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - pl) / iw) * (n - 1)))));
  };
  return (
    <div ref={wrap} className="relative">
      <svg width={W} height={H} className="block touch-none select-none" onPointerMove={onMove} onPointerLeave={() => setHi(-1)}>
        <defs>
          <linearGradient id="bxa-line" x1="0" x2="1"><stop offset="0" stopColor={C.blue} /><stop offset=".45" stopColor={C.lilac} /><stop offset=".75" stopColor={C.peach} /><stop offset="1" stopColor={C.amber} /></linearGradient>
          <linearGradient id="bxa-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.lilac} stopOpacity=".12" /><stop offset="1" stopColor={C.lilac} stopOpacity="0" /></linearGradient>
        </defs>
        {[0, 0.5, 1].map((f, i) => (
          <g key={i}>
            <line x1={pl} x2={W - pr} y1={Y(f * max)} y2={Y(f * max)} stroke="rgba(255,255,255,.06)" />
            <text x={0} y={Y(f * max) + 3.5} fontSize="10.5" fill="rgba(255,255,255,.4)" className="num">{axis(f * max)}</text>
          </g>
        ))}
        {Array.from({ length: xTicks }, (_, k) => {
          const i = Math.round((k / Math.max(1, xTicks - 1)) * (n - 1));
          return <text key={k} x={X(i)} y={H - 4} textAnchor={k === 0 ? "start" : k === xTicks - 1 ? "end" : "middle"} fontSize="10.5" fill="rgba(255,255,255,.4)">{labels[i] === 0 ? "Today" : dayLabel(labels[i])}</text>;
        })}
        {notes.map((nt, k) => {
          const i = at(nt.daysAgo);
          return i < 0 ? null : <line key={k} x1={X(i)} x2={X(i)} y1={pt} y2={pt + ih} strokeDasharray="1 4" stroke="rgba(255,255,255,.3)" />;
        })}
        <g key={keyId}>
          {before && <path d={smooth(before)} fill="none" strokeWidth="1.2" strokeDasharray="3 4" stroke="rgba(255,255,255,.25)" />}
          <path d={`${curD} L${X(n - 1)},${pt + ih} L${X(0)},${pt + ih}Z`} fill="url(#bxa-fill)" className="bx-in" />
          <path d={curD} fill="none" strokeWidth="1.8" strokeLinecap="round" pathLength={1} strokeDasharray="1" stroke="url(#bxa-line)" style={{ animation: "bx-a-draw .8s cubic-bezier(.3,.7,.2,1) both" }} />
        </g>
        {hi >= 0 && (
          <g>
            <line x1={X(hi)} x2={X(hi)} y1={pt} y2={pt + ih} stroke="rgba(255,255,255,.15)" />
            <circle cx={X(hi)} cy={Y(cur[hi])} r="3.5" fill="#fff" />
          </g>
        )}
      </svg>
      {hi >= 0 && (() => {
        const flip = X(hi) > W - 190;
        const here = notes.filter((x) => at(x.daysAgo) === hi);
        return (
          <div className="pointer-events-none absolute top-0 w-[170px] rounded-[10px] bg-[rgb(14_12_40/.95)] px-3 py-2 text-[12px] shadow-[0_12px_30px_-10px_rgba(0,0,0,.6)] backdrop-blur-xl"
            style={{ left: flip ? X(hi) - 182 : X(hi) + 12 }}>
            <p className="text-[11px] text-fg-3">{bucket > 1 ? `${dayLabel(labels[hi] + bucket - 1)} – ${dayLabel(labels[hi])}` : dayLabel(labels[hi], true)}</p>
            <p className="num mt-0.5 text-[15px] font-medium">{val(cur[hi])}</p>
            {before && <p className="num text-[11px] text-fg-3">Before {val(before[hi])}</p>}
            {here.map((x, k) => <p key={k} className="mt-1 text-[11px] text-fg-2">{x.text}</p>)}
          </div>
        );
      })()}
    </div>
  );
}

function Live({ bookings, bySlug }: { bookings: Booking[]; bySlug: Map<string, EventItem> }) {
  const [, tick] = React.useState(0);
  React.useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  const latest = [...bookings].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);
  const today = new Date().toDateString();
  const todays = bookings.filter((b) => b.status !== "cancelled" && new Date(b.created_at).toDateString() === today).length;
  return (
    <Section title="Latest orders" right={<span className="num flex items-center gap-1.5 text-[11.5px] text-fg-3"><span className="h-1.5 w-1.5 rounded-full" style={{ background: C.good }} />{todays} today</span>}>
      {latest.length === 0 && <p className="text-[13px] text-fg-3">No orders yet.</p>}
      <ul>
        {latest.map((b, i) => {
          const e = bySlug.get(b.event_slug), off = b.status === "cancelled";
          return (
            <li key={b.ref} className={clsx("flex items-baseline justify-between gap-3 border-t border-white/[0.06] py-2.5 first:border-t-0 first:pt-0", i === 0 && "bx-in")}>
              <span className="min-w-0">
                <span className={clsx("block truncate text-[13px]", off && "text-fg-3 line-through")}>{b.name.split(" ")[0] || "Someone"} · {b.quantity} ticket{b.quantity === 1 ? "" : "s"}</span>
                <span className="block truncate text-[11.5px] text-fg-3">{e?.title ?? b.event_slug} · {ago(b.created_at)}</span>
              </span>
              <span className={clsx("num shrink-0 text-[13px]", off && "text-fg-3")}>{b.total_pence == null ? "" : off ? "Cancelled" : pounds(b.total_pence)}</span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function Sizes({ sizes, total, keyId }: { sizes: { l: string; v: number }[]; total: number; keyId: string }) {
  const max = Math.max(1, ...sizes.map((x) => x.v));
  return (
    <div className="space-y-3">
      {sizes.map((f, i) => (
        <div key={f.l}>
          <div className="flex items-baseline justify-between text-[12.5px]">
            <span className="text-fg-2">{f.l}</span>
            <span className="num">{f.v} <span className="text-fg-3">· {total ? Math.round((f.v / total) * 100) : 0}%</span></span>
          </div>
          <div className="mt-1.5 h-[3px] rounded-full bg-white/[0.06]">
            <div key={keyId} className="bx-grow h-full rounded-full bg-white/70" style={{ width: `${(f.v / max) * 100}%`, animationDelay: `${i * 60}ms` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Heatmap({ heat }: { heat: { cols: { v: number; daysAgo: number }[][]; max: number } }) {
  const [hi, setHi] = React.useState<{ v: number; daysAgo: number } | null>(null);
  const flat = heat.cols.flat().filter((c) => c.v >= 0).sort((a, b) => a.daysAgo - b.daysAgo);
  const total = flat.reduce((t, c) => t + c.v, 0);
  const best = flat.reduce((m, c) => (c.v > m.v ? c : m), { v: 0, daysAgo: 0 });
  const wd = [0, 0, 0, 0, 0, 0, 0];
  flat.forEach((c) => (wd[new Date(Date.now() - c.daysAgo * DAY).getDay()] += c.v));
  const peak = total ? ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"][wd.indexOf(Math.max(...wd))] : "—";
  return (
    <div>
      <div className="flex gap-[3px]">
        {heat.cols.map((col, w) => (
          <div key={w} className="flex flex-1 flex-col gap-[3px]">
            {col.map((c, d) => {
              const k = c.v < 0 ? -1 : Math.pow(c.v / heat.max, 0.6);
              return <div key={d} onPointerEnter={() => c.v >= 0 && setHi(c)} onPointerLeave={() => setHi(null)} className="aspect-square w-full rounded-[2px]"
                style={{ background: k < 0 ? "transparent" : k < 0.04 ? "rgba(255,255,255,.05)" : `rgba(255,255,255,${(0.15 + k * 0.75).toFixed(2)})` }} />;
            })}
          </div>
        ))}
      </div>
      <p className="num mt-3 text-[11.5px] text-fg-3">
        {hi ? <>{hi.v} tickets · {dayLabel(hi.daysAgo, true)}</> : <>{fmt(total)} tickets · best day {best.v ? `${dayLabel(best.daysAgo)} (${best.v})` : "—"} · busiest on {peak}</>}
      </p>
    </div>
  );
}

function Month({ months, paidByCard, orders, nextShow, seesMoney }: { months: { label: string; money: number; tickets: number }[]; paidByCard: number; orders: number; nextShow?: EventItem; seesMoney: boolean }) {
  const now = months[months.length - 1], last = months[months.length - 2];
  const v = useTween(seesMoney ? now.money : now.tickets);
  const mx = Math.max(1, ...months.map((m) => (seesMoney ? m.money : m.tickets)));
  const days = nextShow ? Math.round((startOfDay(+new Date(nextShow.startsAt)) - startOfDay(Date.now())) / DAY) : 0;
  return (
    <Section title={`This month · ${now.label}`}>
      <p className="num text-[34px] font-medium leading-none tracking-[-0.03em]">{seesMoney ? pounds(v) : fmt(v)}</p>
      <p className="num mt-1.5 text-[11.5px] text-fg-3">{last?.label} {seesMoney ? pounds(last?.money ?? 0) : fmt(last?.tickets ?? 0)} · next show {nextShow ? `${nextShow.title}, ${days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}` : "none"} · card payments {paidByCard} of {orders}</p>
      <div className="mt-5 flex h-16 items-end gap-2">
        {months.map((m, i) => {
          const val = seesMoney ? m.money : m.tickets;
          return (
            <div key={m.label} className="flex flex-1 flex-col items-center gap-1.5">
              <div className={clsx("w-full rounded-[3px]", i === months.length - 1 ? "bg-[image:var(--aurora)]" : "bg-white/15")} style={{ height: `${Math.max(3, (val / mx) * 48)}px` }} />
              <span className="text-[10.5px] text-fg-3">{m.label}</span>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

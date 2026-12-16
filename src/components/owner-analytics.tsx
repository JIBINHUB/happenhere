"use client";

/**
 * Owner overview (brittix.com/jibin): sales analytics from the real bookings in Supabase.
 * Money, tickets, orders and customers with change against the period before, a main chart with
 * the previous period dashed and show dates marked, live orders, order sizes, sales by event,
 * a sales heatmap, this month's money and a sortable event table. Click an event to focus everything on it.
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
// Brittix aurora colours, for charts
const C = { blue: "#7cc6f6", lilac: "#b8b2f0", peach: "#f6b5a0", amber: "#ffb347", sky: "#2f8cff", good: "#4cd964", bad: "#ff7444" };
const SLICE = [C.lilac, C.blue, C.peach, C.amber, C.sky, "rgba(255,255,255,.35)"];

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
  const [toast, setToast] = React.useState<string | null>(null);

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

  // Sales by event (share of tickets in range)
  const share = React.useMemo(() => {
    const m = new Map<string, number>();
    live.filter((b) => inRange(b)).forEach((b) => m.set(b.event_slug, (m.get(b.event_slug) ?? 0) + b.quantity));
    const list = [...m].sort((a, b) => b[1] - a[1]);
    const top = list.slice(0, 5).map(([slug, v]) => ({ label: bySlug.get(slug)?.title ?? slug, v, slug }));
    const rest = list.slice(5).reduce((n, [, v]) => n + v, 0);
    return rest ? [...top, { label: "Other events", v: rest, slug: "" }] : top;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, bySlug, R]);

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

  // A small celebration once per visit for the best-selling event
  React.useEffect(() => {
    if (sessionStorage.getItem("bx.owner.toast")) return;
    const best = [...new Set(live.map((b) => b.event_slug))].map((slug) => ({ slug, n: live.filter((b) => b.event_slug === slug).reduce((s, b) => s + b.quantity, 0) })).sort((a, b) => b.n - a.n)[0];
    if (!best || best.n < 1) return;
    const t = setTimeout(() => { setToast(`${bySlug.get(best.slug)?.title ?? best.slug} has sold ${best.n.toLocaleString("en-GB")} ticket${best.n === 1 ? "" : "s"}`); sessionStorage.setItem("bx.owner.toast", "1"); }, 1000);
    const t2 = setTimeout(() => setToast(null), 7000);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [live, bySlug]);

  const focusE = focus ? bySlug.get(focus) : undefined;
  const spark = (m: Metric) => {
    const n = Math.min(20, R.days), step = R.days / n, out: number[] = [];
    for (let k = 0; k < n; k++) out.push(sum(agg[m], Math.round(DAYS - R.days + k * step), Math.round(DAYS - R.days + (k + 1) * step)));
    return out;
  };

  return (
    <div className="relative">
      <style>{CSS}</style>
      {/* top bar */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="mr-auto flex min-w-0 items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[image:var(--aurora)] p-[2px]">
            <span className="font-display grid h-full w-full place-items-center rounded-full bg-[#0c0b22] text-[18px]">B</span>
          </span>
          <div className="min-w-0 leading-tight">
            <p className="flex items-center gap-2 text-[15px] font-semibold">Brittix <span className="rounded-full bg-[image:var(--aurora)] px-2 py-[1px] text-[10px] font-bold text-[#111]">Owner</span></p>
            <p className="num truncate text-[12px] text-fg-3">{events.length} events · {organisers} organiser{organisers === 1 ? "" : "s"} · {fmt(lifetime)} tickets all time</p>
          </div>
        </div>
        {focusE && (
          <button type="button" onClick={() => setFocus("")} className="bx-in flex h-9 items-center gap-2 rounded-full bg-white/10 pl-1 pr-3 text-[12.5px] font-medium hover:bg-white/15">
            <Thumb e={focusE} size={26} /> {focusE.title} <span className="text-fg-3">✕</span>
          </button>
        )}
        <div className="flex rounded-full bg-white/[0.07] p-1">
          {RANGES.map((r) => (
            <button key={r.id} type="button" onClick={() => setRange(r.id)} className={clsx("num h-8 rounded-full px-3.5 text-[12px] font-semibold transition-colors", range === r.id ? "bg-white text-[#111]" : "text-fg-3 hover:text-white")}>{r.label}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-4">
        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {METRICS.map((m, i) => (
            <Kpi key={m.id} label={m.label} value={totals[m.id]} money={m.id === "money"} hidden={m.id === "money" && !seesMoney} delta={pct(totals[m.id], prev[m.id])}
              spark={spark(m.id)} active={metric === m.id} onClick={() => setMetric(m.id)} delay={i * 40} />
          ))}
          <div className="card col-span-2 flex flex-col justify-between rounded-[20px] p-4 lg:col-span-1">
            <p className="text-[12px] font-medium text-fg-3">Repeat customers</p>
            <div className="mt-1 flex items-end justify-between gap-2">
              <Tween value={repeatPct} format={(n) => `${n.toFixed(0)}%`} className="text-[26px] font-semibold tracking-[-0.03em]" />
              <Ring value={repeatPct / 100} />
            </div>
            <p className="num mt-1 text-[11.5px] text-fg-3">{repeat} of {perPerson.size} came back for more</p>
          </div>
        </div>

        {/* main chart + live */}
        <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
          <Panel>
            <div className="flex flex-wrap items-center gap-3 px-5 pt-4">
              <div className="mr-auto">
                <p className="text-[14px] font-semibold">{METRICS.find((m) => m.id === metric)!.label} over time</p>
                <p className="text-[11.5px] text-fg-3">{focusE ? focusE.title : "All events"} · {R.bucket > 1 ? `${R.bucket}-day steps` : "daily"}</p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[12px] text-fg-2">
                <Switch on={compare} onClick={() => setCompare((c) => !c)} /> Period before
              </label>
            </div>
            <Chart cur={buckets.cur} before={compare ? buckets.before : null} labels={buckets.labels} bucket={R.bucket} money={metric === "money"} notes={notes} keyId={range + metric + focus} />
          </Panel>
          <Live bookings={focus ? all.filter((b) => b.event_slug === focus) : all} bySlug={bySlug} />
        </div>

        {/* order sizes / sales by event / heatmap */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Order sizes" sub="How many tickets people buy at once">
            <div className="flex flex-col gap-3 px-5 pb-5 pt-1">
              {sizes.map((f, i) => {
                const max = Math.max(1, ...sizes.map((x) => x.v));
                return (
                  <div key={f.l}>
                    <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
                      <span className="text-fg-2">{f.l}</span>
                      <span className="num font-semibold">{f.v} <span className="text-[10.5px] font-medium text-fg-3">{ranged.length ? Math.round((f.v / ranged.length) * 100) : 0}%</span></span>
                    </div>
                    <div className="h-[22px] overflow-hidden rounded-[7px] bg-white/[0.05]">
                      <div key={range + focus} className="bx-grow h-full rounded-[7px]" style={{ width: `${Math.max(2, (f.v / max) * 100)}%`, animationDelay: `${i * 70}ms`, background: "var(--aurora)", opacity: 1 - i * 0.12 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
          <Panel title="Sales by event" sub="Share of tickets in this period">
            <Donut parts={share} keyId={range} onPick={(slug) => slug && setFocus(slug)} />
          </Panel>
          <Panel title="Sales activity" sub="Tickets sold each day, last 26 weeks">
            <Heatmap heat={heat} />
          </Panel>
        </div>

        {/* table + month */}
        <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
          <Panel title="Events" sub="Tap an event to focus the whole dashboard on it">
            <div className="bx-scroll overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-[12.5px]">
                <thead>
                  <tr className="text-left text-[10.5px] font-semibold uppercase tracking-[0.08em] text-fg-3">
                    <th className="py-2 pl-5 pr-2">#</th>
                    <th className="px-2 py-2">Event</th>
                    {([["tickets", "Tickets"], ["orders", "Orders"], ["avg", "Avg ticket"], ["money", "Money"]] as const).map(([k, l]) => (
                      <th key={k} className="px-2 py-2 text-right">
                        <button type="button" onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (-s.dir as 1 | -1) : -1 }))} className={clsx("inline-flex items-center gap-1 uppercase hover:text-white", sort.key === k && "text-white")}>
                          {l}<span className="text-[9px]">{sort.key === k ? (sort.dir < 0 ? "▼" : "▲") : ""}</span>
                        </button>
                      </th>
                    ))}
                    <th className="py-2 pl-2 pr-5 text-right">Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.length === 0 && <tr><td colSpan={7} className="px-5 py-6 text-fg-3">No sales yet.</td></tr>}
                  {sorted.map((r) => {
                    const n = rank.indexOf(r.slug) + 1, on = focus === r.slug;
                    const days = r.e ? Math.round((startOfDay(+new Date(r.e.startsAt)) - today) / DAY) : null;
                    return (
                      <tr key={r.slug} onClick={() => setFocus(on ? "" : r.slug)} className={clsx("cursor-pointer border-t border-white/8 transition-colors hover:bg-white/[0.04]", on && "bg-white/[0.08]")}>
                        <td className={clsx("num py-2.5 pl-5 pr-2 text-[11.5px]", n <= 3 ? "text-white" : "text-fg-3")}>{n}</td>
                        <td className="px-2 py-2.5">
                          <div className="flex items-center gap-2.5">
                            {r.e ? <Thumb e={r.e} size={32} /> : <span className="h-8 w-8 rounded-[9px] bg-white/10" />}
                            <div className="min-w-0 leading-tight">
                              <div className="flex items-center gap-1.5 font-medium">
                                <span className="max-w-[200px] truncate">{r.e?.title ?? r.slug}</span>
                                {days != null && days >= 0 && <span className="num rounded-full bg-track px-1.5 text-[9.5px] font-semibold text-track-fg">{days === 0 ? "TODAY" : `IN ${days}D`}</span>}
                                {n === 1 && r.lifetime > 0 && <span className="text-[11px] text-sun" title="Best seller">★</span>}
                              </div>
                              <div className="num text-[11px] text-fg-3">{fmt(r.lifetime)} all time{r.e ? ` · ${r.e.city}` : ""}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-right">
                          <div className="num font-semibold">{fmt(r.tickets)}</div>
                          <div className="num text-[10.5px]" style={{ color: r.delta >= 0 ? C.good : C.bad }}>{r.delta === Infinity ? "new" : `${r.delta >= 0 ? "+" : ""}${r.delta.toFixed(0)}%`}</div>
                        </td>
                        <td className="num px-2 py-2.5 text-right">{fmt(r.orders)}</td>
                        <td className="num px-2 py-2.5 text-right">{seesMoney ? (r.avg ? pounds(r.avg) : "—") : "—"}</td>
                        <td className="num px-2 py-2.5 text-right">{seesMoney ? pounds(r.money) : "—"}</td>
                        <td className="py-2.5 pl-2 pr-5"><div className="flex justify-end"><Spark data={r.spark} w={84} h={24} /></div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
          <Month months={months} paidByCard={paidByCard} orders={active.length} nextShow={nextShow} seesMoney={seesMoney} />
        </div>
      </div>

      {toast && (
        <div role="status" className="bx-toast fixed bottom-28 right-5 z-40 w-[min(340px,calc(100%-40px))]">
          <div className="flex items-start gap-3 rounded-[18px] border border-white/12 bg-[rgb(14_12_40/.92)] p-3.5 shadow-[0_24px_60px_-16px_rgba(0,0,0,.7)] backdrop-blur-xl">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-[image:var(--aurora)] text-[17px]">🏆</span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold">{toast}</p>
              <p className="mt-0.5 text-[12px] text-fg-3">Your best seller so far.</p>
            </div>
            <button type="button" onClick={() => setToast(null)} aria-label="Close" className="grid h-6 w-6 place-items-center rounded-full text-fg-3 hover:bg-white/10">✕</button>
          </div>
        </div>
      )}
    </div>
  );
}

const CSS = `
@keyframes bx-a-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes bx-a-ping{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.6);opacity:0}}
@keyframes bx-a-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes bx-a-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.bx-in{animation:bx-a-in .4s cubic-bezier(.2,.8,.2,1) both}
.bx-ping{animation:bx-a-ping 1.6s cubic-bezier(0,0,.2,1) infinite}
.bx-grow{transform-origin:0 50%;animation:bx-a-grow .7s cubic-bezier(.2,.8,.2,1) both}
.bx-toast{animation:bx-a-in .45s cubic-bezier(.2,.8,.2,1) both}
.bx-scroll::-webkit-scrollbar{height:8px}.bx-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15);border-radius:8px}
@media (prefers-reduced-motion: reduce){.bx-in,.bx-ping,.bx-grow,.bx-toast{animation:none}}
`;

/* ---------- pieces ---------- */

function Panel({ title, sub, children }: { title?: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="card min-w-0 overflow-hidden rounded-[22px]">
      {title && (
        <div className="px-5 pb-2 pt-4">
          <p className="text-[14px] font-semibold">{title}</p>
          {sub && <p className="text-[11.5px] text-fg-3">{sub}</p>}
        </div>
      )}
      {children}
    </div>
  );
}

function Tween({ value, format, className }: { value: number; format: (n: number) => string; className?: string }) {
  const v = useTween(value);
  return <span className={clsx("num", className)}>{format(v)}</span>;
}

function Delta({ v }: { v: number }) {
  const up = v >= 0;
  return (
    <p className="num mt-1 flex items-center gap-1 text-[11.5px] font-medium" style={{ color: up ? C.good : C.bad }}>
      <svg width="9" height="9" viewBox="0 0 10 10" style={{ transform: up ? undefined : "rotate(180deg)" }}><path d="M5 1l4 6H1z" fill="currentColor" /></svg>
      {v === Infinity ? "new" : `${Math.abs(v).toFixed(1)}%`}
      <span className="font-normal text-fg-3">vs before</span>
    </p>
  );
}

function Kpi({ label, value, money, hidden, delta, spark, active, onClick, delay }: {
  label: string; value: number; money: boolean; hidden: boolean; delta: number; spark: number[]; active: boolean; onClick: () => void; delay: number;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} style={{ animationDelay: `${delay}ms` }}
      className={clsx("card bx-in group relative overflow-hidden rounded-[20px] p-4 text-left transition-all hover:-translate-y-px", active && "ring-2 ring-[#b8b2f0]/70")}>
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium text-fg-3">{label}</span>
        {active && <span className="h-1.5 w-1.5 rounded-full bg-[image:var(--aurora)]" />}
      </div>
      {hidden ? <span className="num mt-1 block text-[26px] font-semibold">—</span>
        : <Tween value={value} format={(n) => (money ? pounds(n) : fmt(n))} className="mt-1 block text-[26px] font-semibold tracking-[-0.03em]" />}
      <Delta v={delta} />
      <div className="pointer-events-none absolute bottom-0 right-0 hidden opacity-60 transition-opacity group-hover:opacity-100 sm:block">
        <Spark data={spark} w={96} h={34} fill />
      </div>
    </button>
  );
}

function Spark({ data, w, h, fill }: { data: number[]; w: number; h: number; fill?: boolean }) {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  if (data.length < 2) return <svg width={w} height={h} />;
  const mx = Math.max(...data) || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - (v / mx) * (h - 6)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  return (
    <svg width={w} height={h} className="overflow-visible">
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="1"><stop offset="0" stopColor={C.blue} /><stop offset=".5" stopColor={C.lilac} /><stop offset="1" stopColor={C.amber} /></linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.lilac} stopOpacity=".3" /><stop offset="1" stopColor={C.lilac} stopOpacity="0" /></linearGradient>
      </defs>
      {fill && <path d={`${d} L${w} ${h} L0 ${h}Z`} fill={`url(#${id}f)`} />}
      <path d={d} fill="none" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" stroke={`url(#${id}s)`} />
    </svg>
  );
}

function Ring({ value }: { value: number }) {
  const r = 16, c = 2 * Math.PI * r;
  const v = useTween(Math.min(1, value));
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg width="42" height="42" viewBox="0 0 42 42" className="-rotate-90">
      <defs><linearGradient id={id}><stop offset="0" stopColor={C.blue} /><stop offset="1" stopColor={C.amber} /></linearGradient></defs>
      <circle cx="21" cy="21" r={r} fill="none" strokeWidth="5" stroke="rgba(255,255,255,.08)" />
      <circle cx="21" cy="21" r={r} fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} stroke={`url(#${id})`} />
    </svg>
  );
}

function Switch({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onClick} className={clsx("relative h-[18px] w-[30px] rounded-full transition-colors", on ? "bg-[image:var(--aurora)]" : "bg-white/20")}>
      <span className="absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-all" style={{ left: on ? 14 : 2 }} />
    </button>
  );
}

function Thumb({ e, size }: { e: EventItem; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={img(e.thumb || e.cover, 120)} alt="" width={size} height={size} className="shrink-0 bg-white/10 object-cover" onError={(ev) => { ev.currentTarget.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="; }} style={{ width: size, height: size, borderRadius: size * 0.28 }} />;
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
  const H = 260, pl = 50, pr = 16, pt = 18, pb = 28;
  const iw = Math.max(10, W - pl - pr), ih = H - pt - pb;
  const raw = Math.max(1, ...cur, ...(before ?? []));
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const max = Math.ceil(raw / (mag / 2)) * (mag / 2);
  const n = cur.length;
  const X = (i: number) => pl + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
  const Y = (v: number) => pt + ih - (v / max) * ih;
  const smooth = (vals: number[]) => {
    const p = vals.map((v, i) => [X(i), Y(v)]);
    let d = `M${p[0][0]},${p[0][1]}`;
    for (let i = 1; i < p.length; i++) { const cx = (p[i - 1][0] + p[i][0]) / 2; d += ` C${cx},${p[i - 1][1]} ${cx},${p[i][1]} ${p[i][0]},${p[i][1]}`; }
    return d;
  };
  const curD = smooth(cur);
  const val = (v: number) => (money ? pounds(v) : fmt(v));
  const axis = (t: number) => (money ? (t >= 100000 ? `£${(t / 100000).toFixed(1)}k` : `£${Math.round(t / 100)}`) : t >= 1000 ? `${(t / 1000).toFixed(1)}k` : String(Math.round(t)));
  const xTicks = Math.min(W < 520 ? 3 : 6, n);
  const at = (daysAgo: number) => labels.findIndex((l) => l <= daysAgo && daysAgo < l + bucket);
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHi(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - pl) / iw) * (n - 1)))));
  };
  return (
    <div ref={wrap} className="relative px-1 pb-2">
      <svg width={W} height={H} className="block touch-none select-none" onPointerMove={onMove} onPointerLeave={() => setHi(-1)}>
        <defs>
          <linearGradient id="bxa-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.lilac} stopOpacity=".32" /><stop offset="1" stopColor={C.lilac} stopOpacity="0" /></linearGradient>
          <linearGradient id="bxa-line" x1="0" x2="1"><stop offset="0" stopColor={C.blue} /><stop offset=".45" stopColor={C.lilac} /><stop offset=".75" stopColor={C.peach} /><stop offset="1" stopColor={C.amber} /></linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => (
          <g key={i}>
            <line x1={pl} x2={W - pr} y1={Y(f * max)} y2={Y(f * max)} stroke="rgba(255,255,255,.07)" strokeDasharray={i ? "2 4" : undefined} />
            <text x={pl - 8} y={Y(f * max) + 3.5} textAnchor="end" fontSize="10.5" fill="rgba(255,255,255,.5)" className="num">{axis(f * max)}</text>
          </g>
        ))}
        {Array.from({ length: xTicks }, (_, k) => {
          const i = Math.round((k / Math.max(1, xTicks - 1)) * (n - 1));
          return <text key={k} x={X(i)} y={H - 8} textAnchor={k === 0 ? "start" : k === xTicks - 1 ? "end" : "middle"} fontSize="10.5" fill="rgba(255,255,255,.5)">{labels[i] === 0 ? "Today" : dayLabel(labels[i])}</text>;
        })}
        {notes.map((nt, k) => {
          const i = at(nt.daysAgo);
          return i < 0 ? null : (
            <g key={k}>
              <line x1={X(i)} x2={X(i)} y1={pt} y2={pt + ih} strokeDasharray="2 3" stroke={`${C.amber}88`} />
              <circle cx={X(i)} cy={pt + 2} r="3.5" fill={C.amber} />
            </g>
          );
        })}
        <g key={keyId}>
          {before && <path d={smooth(before)} fill="none" strokeWidth="1.5" strokeDasharray="4 4" stroke="rgba(255,255,255,.35)" />}
          <path d={`${curD} L${X(n - 1)},${pt + ih} L${X(0)},${pt + ih}Z`} fill="url(#bxa-fill)" className="bx-in" />
          <path d={curD} fill="none" strokeWidth="2.4" strokeLinecap="round" pathLength={1} strokeDasharray="1" stroke="url(#bxa-line)" style={{ animation: "bx-a-draw .9s cubic-bezier(.3,.7,.2,1) both" }} />
          <circle cx={X(n - 1)} cy={Y(cur[n - 1])} r="4" fill={C.amber} />
          <circle cx={X(n - 1)} cy={Y(cur[n - 1])} r="4" fill={C.amber} className="bx-ping" style={{ transformOrigin: `${X(n - 1)}px ${Y(cur[n - 1])}px` }} />
        </g>
        {hi >= 0 && (
          <g>
            <line x1={X(hi)} x2={X(hi)} y1={pt} y2={pt + ih} stroke="rgba(255,255,255,.2)" />
            {before && <circle cx={X(hi)} cy={Y(before[hi])} r="3.5" strokeWidth="2" fill="#0c0b22" stroke="rgba(255,255,255,.5)" />}
            <circle cx={X(hi)} cy={Y(cur[hi])} r="5" strokeWidth="2.5" fill="#0c0b22" stroke={C.lilac} />
          </g>
        )}
      </svg>
      {hi >= 0 && (() => {
        const flip = X(hi) > W - 210;
        const d = before ? pct(cur[hi], before[hi]) : 0;
        const here = notes.filter((x) => at(x.daysAgo) === hi);
        return (
          <div className="pointer-events-none absolute top-3 w-[188px] rounded-[12px] border border-white/12 bg-[rgb(14_12_40/.95)] p-2.5 text-[12px] shadow-[0_12px_30px_-10px_rgba(0,0,0,.6)] backdrop-blur-xl"
            style={{ left: flip ? X(hi) - 200 : Math.max(8, X(hi) + 12) }}>
            <p className="text-[11px] text-fg-3">{bucket > 1 ? `${dayLabel(labels[hi] + bucket - 1)} – ${dayLabel(labels[hi])}` : dayLabel(labels[hi], true)}</p>
            <p className="mt-1 flex items-baseline justify-between"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[image:var(--aurora)]" />This period</span><span className="num font-semibold">{val(cur[hi])}</span></p>
            {before && <p className="mt-0.5 flex items-baseline justify-between text-fg-2"><span className="flex items-center gap-1.5"><span className="h-[2px] w-2 bg-white/40" />Before</span><span className="num">{val(before[hi])}</span></p>}
            {before && <p className="num mt-1 text-[11px] font-medium" style={{ color: d >= 0 ? C.good : C.bad }}>{d >= 0 ? "▲" : "▼"} {d === Infinity ? "new" : `${Math.abs(d).toFixed(0)}%`}</p>}
            {here.map((x, k) => <p key={k} className="mt-1.5 flex items-center gap-1.5 border-t border-white/10 pt-1.5 text-[11px]"><span className="h-1.5 w-1.5 rounded-full" style={{ background: C.amber }} />{x.text}</p>)}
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
    <Panel>
      <div className="flex items-center justify-between px-5 pb-2 pt-4">
        <div>
          <p className="text-[14px] font-semibold">Live orders</p>
          <p className="text-[11.5px] text-fg-3">Newest first, updates by itself</p>
        </div>
        <span className="flex items-center gap-2 rounded-full bg-white/[0.07] px-2.5 py-1 text-[12px]">
          <span className="relative grid h-2 w-2 place-items-center"><span className="bx-ping absolute h-2 w-2 rounded-full" style={{ background: C.good }} /><span className="h-2 w-2 rounded-full" style={{ background: C.good }} /></span>
          <span className="num font-semibold">{todays}</span><span className="text-fg-3">today</span>
        </span>
      </div>
      <div className="flex flex-col px-3 pb-3">
        {latest.length === 0 && <p className="px-2 py-4 text-[13px] text-fg-3">No orders yet.</p>}
        {latest.map((b, i) => {
          const e = bySlug.get(b.event_slug), off = b.status === "cancelled";
          return (
            <div key={b.ref} className={clsx("flex items-center gap-3 rounded-[12px] px-2 py-2", i === 0 && "bx-in")} style={{ opacity: 1 - i * 0.09 }}>
              {e ? <Thumb e={e} size={30} /> : <span className="h-[30px] w-[30px] rounded-[9px] bg-white/10" />}
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[12.5px]"><span className="font-medium">{b.name.split(" ")[0] || "Someone"}</span><span className="text-fg-2"> {off ? "cancelled" : "booked"} {b.quantity} ticket{b.quantity === 1 ? "" : "s"}</span></p>
                <p className="truncate text-[11.5px] text-fg-3">{e?.title ?? b.event_slug} · {ago(b.created_at)}</p>
              </div>
              <span className="num shrink-0 text-[12px] font-semibold" style={{ color: off ? C.bad : undefined }}>{b.total_pence == null ? "" : off ? "✕" : pounds(b.total_pence)}</span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function Donut({ parts, keyId, onPick }: { parts: { label: string; v: number; slug: string }[]; keyId: string; onPick: (slug: string) => void }) {
  const [hi, setHi] = React.useState(-1);
  const total = parts.reduce((n, p) => n + p.v, 0);
  const r = 46, c = 2 * Math.PI * r;
  let acc = 0;
  if (!total) return <p className="px-5 pb-5 pt-2 text-[13px] text-fg-3">No tickets sold in this period.</p>;
  return (
    <div className="flex items-center gap-4 px-5 pb-5 pt-1">
      <div className="relative shrink-0">
        <svg key={keyId} width="120" height="120" viewBox="0 0 120 120" className="-rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="14" stroke="rgba(255,255,255,.06)" />
          {parts.map((p, i) => {
            const s = p.v / total;
            const el = <circle key={i} cx="60" cy="60" r={r} fill="none" strokeWidth={hi === i ? 17 : 14} strokeDasharray={`${Math.max(0, s * c - 2)} ${c}`} strokeDashoffset={-acc * c}
              stroke={SLICE[i % SLICE.length]} style={{ transition: "stroke-width .15s", opacity: hi >= 0 && hi !== i ? 0.35 : 1, cursor: p.slug ? "pointer" : undefined }}
              onPointerEnter={() => setHi(i)} onPointerLeave={() => setHi(-1)} onClick={() => onPick(p.slug)} />;
            acc += s;
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center leading-tight">
          <div>
            <p className="num text-[16px] font-semibold">{hi >= 0 ? `${Math.round((parts[hi].v / total) * 100)}%` : fmt(total)}</p>
            <p className="text-[10px] text-fg-3">{hi >= 0 ? "of tickets" : "tickets"}</p>
          </div>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {parts.map((p, i) => (
          <button type="button" key={p.label} onClick={() => onPick(p.slug)} onPointerEnter={() => setHi(i)} onPointerLeave={() => setHi(-1)}
            className={clsx("flex items-center gap-2 rounded-[7px] px-1 text-left text-[12px]", hi === i && "bg-white/[0.06]")}>
            <span className="h-2 w-2 shrink-0 rounded-[3px]" style={{ background: SLICE[i % SLICE.length] }} />
            <span className="min-w-0 flex-1 truncate text-fg-2">{p.label}</span>
            <span className="num">{Math.round((p.v / total) * 100)}%</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Heatmap({ heat }: { heat: { cols: { v: number; daysAgo: number }[][]; max: number } }) {
  const [hi, setHi] = React.useState<{ v: number; daysAgo: number } | null>(null);
  const flat = heat.cols.flat().filter((c) => c.v >= 0).sort((a, b) => a.daysAgo - b.daysAgo);
  const total = flat.reduce((t, c) => t + c.v, 0);
  let streak = 0;
  for (const c of flat) { if (c.v > 0) streak++; else break; }
  const best = flat.reduce((m, c) => (c.v > m.v ? c : m), { v: 0, daysAgo: 0 });
  const wd = [0, 0, 0, 0, 0, 0, 0];
  flat.forEach((c) => (wd[new Date(Date.now() - c.daysAgo * DAY).getDay()] += c.v));
  const peak = total ? ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"][wd.indexOf(Math.max(...wd))] : "—";
  const shade = (k: number) => `color-mix(in srgb, ${C.lilac} ${Math.round(18 + k * 82)}%, transparent)`;
  return (
    <div className="px-5 pb-5 pt-1">
      <div className="flex gap-[3px]">
        {heat.cols.map((col, w) => (
          <div key={w} className="flex flex-1 flex-col gap-[3px]">
            {col.map((c, d) => {
              const k = c.v < 0 ? -1 : Math.pow(c.v / heat.max, 0.6);
              return <div key={d} onPointerEnter={() => c.v >= 0 && setHi(c)} onPointerLeave={() => setHi(null)} className="aspect-square w-full rounded-[3px] transition-transform hover:scale-125"
                style={{ background: k < 0 ? "transparent" : k < 0.04 ? "rgba(255,255,255,.05)" : shade(k) }} />;
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-[11.5px] text-fg-3">
        <span>{hi ? <><span className="num font-semibold text-white">{hi.v}</span> tickets · {dayLabel(hi.daysAgo, true)}</> : <><span className="num font-semibold text-white">{fmt(total)}</span> tickets in 6 months</>}</span>
        <span className="flex items-center gap-1">Less{[0.05, 0.3, 0.55, 0.8, 1].map((k) => <span key={k} className="h-2.5 w-2.5 rounded-[2px]" style={{ background: shade(k) }} />)}More</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[["Streak", `${streak}d`, "days in a row with a sale"], ["Best day", String(best.v), best.v ? dayLabel(best.daysAgo) : "—"], ["Busiest", peak, "day of the week"]].map(([l, v, s]) => (
          <div key={l} className="rounded-[12px] bg-white/[0.05] p-2.5">
            <p className="text-[10px] uppercase tracking-[0.08em] text-fg-3">{l}</p>
            <p className="num mt-0.5 truncate text-[14px] font-semibold">{v}</p>
            <p className="truncate text-[10.5px] text-fg-3">{s}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Month({ months, paidByCard, orders, nextShow, seesMoney }: { months: { label: string; money: number; tickets: number }[]; paidByCard: number; orders: number; nextShow?: EventItem; seesMoney: boolean }) {
  const now = months[months.length - 1], last = months[months.length - 2];
  const v = useTween(seesMoney ? now.money : now.tickets);
  const p = last && (seesMoney ? last.money : last.tickets) ? Math.min(1, (seesMoney ? now.money / last.money : now.tickets / last.tickets)) : now.money || now.tickets ? 1 : 0;
  const mx = Math.max(1, ...months.map((m) => (seesMoney ? m.money : m.tickets)));
  const days = nextShow ? Math.round((startOfDay(+new Date(nextShow.startsAt)) - startOfDay(Date.now())) / DAY) : 0;
  return (
    <div className="card relative overflow-hidden rounded-[22px] p-5">
      <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full opacity-40 blur-2xl" style={{ background: "var(--aurora)" }} />
      <div className="relative">
        <div className="flex items-center justify-between">
          <p className="text-[14px] font-semibold">This month</p>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-semibold text-fg-2">{now.label}</span>
        </div>
        <p className="mt-3 text-[11.5px] text-fg-3">{seesMoney ? "Money taken" : "Tickets sold"}</p>
        <p className="num font-display text-[38px] leading-none tracking-[-0.02em]">{seesMoney ? pounds(v) : fmt(v)}</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.07]">
          <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${p * 100}%`, background: "var(--aurora)" }} />
        </div>
        <p className="mt-1.5 flex justify-between text-[11px] text-fg-3"><span>{p >= 1 ? "Ahead of last month" : "Compared with last month"}</span><span className="num">{last?.label} {seesMoney ? pounds(last?.money ?? 0) : fmt(last?.tickets ?? 0)}</span></p>
        <div className="mt-4 grid grid-cols-2 gap-2 text-[12px]">
          <div className="rounded-[12px] bg-white/[0.05] p-2.5">
            <p className="text-[10.5px] uppercase tracking-[0.08em] text-fg-3">Next show</p>
            <p className="mt-0.5 truncate font-medium">{nextShow ? nextShow.title : "None booked"}</p>
            {nextShow && <p className="num text-[11px] text-fg-3">{days === 0 ? "Today" : `In ${days} day${days === 1 ? "" : "s"}`}</p>}
          </div>
          <div className="rounded-[12px] bg-white/[0.05] p-2.5">
            <p className="text-[10.5px] uppercase tracking-[0.08em] text-fg-3">Card payments</p>
            <p className="num mt-0.5 font-medium">{paidByCard} of {orders}</p>
            <p className="text-[11px] text-fg-3">{paidByCard ? "orders paid by card" : "not switched on yet"}</p>
          </div>
        </div>
        <p className="mt-5 text-[10.5px] uppercase tracking-[0.08em] text-fg-3">Last 4 months</p>
        <div className="mt-1.5 flex flex-col">
          {[...months].reverse().map((m, i) => (
            <div key={m.label} className={clsx("flex items-center gap-3 py-2 text-[12px]", i && "border-t border-white/8")}>
              <span className="w-10 shrink-0 text-fg-2">{m.label}</span>
              <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="bx-grow h-full rounded-full" style={{ width: `${((seesMoney ? m.money : m.tickets) / mx) * 100}%`, animationDelay: `${i * 60}ms`, background: "var(--aurora)" }} />
              </div>
              <span className="num w-16 text-right">{seesMoney ? pounds(m.money) : fmt(m.tickets)}</span>
              <span className="num w-14 text-right text-[10.5px] text-fg-3">{m.tickets} tix</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

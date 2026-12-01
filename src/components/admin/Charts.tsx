"use client";

import { useEffect, useRef, useState } from "react";
import type { MonthPoint, ServiceShare } from "@/lib/server/reports";

// The charts of the admin's overview. Two series colours from the studio's palette, checked for colour blindness:
// teal for confirmed bookings, gold for the rest. Text never wears them; every chart has a hidden table for screen
// readers and a tooltip on hover.

export const TEAL = "#0b9298";
export const GOLD = "#cf8f10";
const GRID = "#06222b14";
const MUTE = "#4a646b";
const INK = "#06222b";

/** The width of the element, kept up to date */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Clean steps for an axis that reaches `max`: 0, 5, 10… */
function ticks(max: number, count = 4) {
  const raw = Math.max(1, max) / count;
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((s) => s >= raw) ?? Math.ceil(raw);
  const top = Math.max(step, Math.ceil(max / step) * step);
  return Array.from({ length: top / step + 1 }, (_, i) => i * step);
}

export function Legend({ items }: { items: [string, string][] }) {
  return (
    <ul className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-1 text-[0.8125rem] text-(--mute)">
      {items.map(([label, color]) => (
        <li key={label} className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: color }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

function Tip({ x, y, children, width }: { x: number; y: number; children: React.ReactNode; width: number }) {
  const left = Math.min(Math.max(x, 70), width - 70);
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-[0.6rem] bg-navy-deep px-3 py-2 text-[0.75rem] leading-snug text-white shadow-lg"
      style={{ left, top: y - 10 }}
    >
      {children}
    </div>
  );
}

const Swatch = ({ color }: { color: string }) => <span aria-hidden className="mr-1.5 inline-block size-2 rounded-[2px] align-middle" style={{ background: color }} />;

// ── bookings by service: share confirmed, as stacked bars of 100% ────────────

export function ServiceBars({ rows }: { rows: ServiceShare[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const shown = rows.slice(0, 6);
  if (!shown.length) return <Empty />;
  const label = Math.min(150, Math.max(90, width * 0.28));
  const plot = Math.max(0, width - label - 8);
  const ROW = 34;
  const BAR = 20;
  const height = shown.length * ROW + 26;
  const pct = (s: ServiceShare) => (s.total ? Math.round((s.confirmed / s.total) * 100) : 0);

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Share of bookings confirmed, by service" onMouseLeave={() => setHover(null)}>
          {[0, 20, 40, 60, 80, 100].map((t) => {
            const x = label + (plot * t) / 100;
            return (
              <g key={t}>
                <line x1={x} x2={x} y1={0} y2={shown.length * ROW} stroke={GRID} />
                <text x={x} y={height - 6} textAnchor={t === 100 ? "end" : "middle"} fontSize={11} fill={MUTE}>
                  {t}%
                </text>
              </g>
            );
          })}
          {shown.map((s, i) => {
            const y = i * ROW + (ROW - BAR) / 2;
            const p = pct(s);
            const a = (plot * p) / 100;
            const gap = p > 0 && p < 100 ? 2 : 0;
            return (
              <g key={s.service} onMouseEnter={() => setHover(i)} opacity={hover === null || hover === i ? 1 : 0.55}>
                <rect x={0} y={i * ROW} width={width} height={ROW} fill="transparent" />
                <text x={0} y={y + BAR / 2 + 4} fontSize={12} fill={INK}>
                  {s.service.length > 18 ? `${s.service.slice(0, 17)}…` : s.service}
                </text>
                {p > 0 && <rect x={label} y={y} width={Math.max(0, a - gap / 2)} height={BAR} rx={4} fill={TEAL} />}
                {p < 100 && <rect x={label + a + gap / 2} y={y} width={Math.max(0, plot - a - gap / 2)} height={BAR} rx={4} fill={GOLD} />}
                {/* inside the bar only where the text fits */}
                {a > 38 && (
                  <text x={label + 8} y={y + BAR / 2 + 4} fontSize={11} fontWeight={600} fill="#fff">
                    {p}%
                  </text>
                )}
                {plot - a > 38 && (
                  <text x={label + plot - 8} y={y + BAR / 2 + 4} fontSize={11} fontWeight={600} fill={INK} textAnchor="end">
                    {100 - p}%
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {hover !== null && width > 0 && (
        <Tip x={label + plot / 2} y={hover * ROW + 4} width={width}>
          <strong className="block">{shown[hover].service}</strong>
          <Swatch color={TEAL} />
          {shown[hover].confirmed} confirmed or done
          <br />
          <Swatch color={GOLD} />
          {shown[hover].total - shown[hover].confirmed} new or cancelled
        </Tip>
      )}
      <Legend items={[["Confirmed or done", TEAL], ["New or cancelled", GOLD]]} />
      <table className="sr-only">
        <caption>Bookings by service</caption>
        <thead>
          <tr>
            <th>Service</th>
            <th>Confirmed or done</th>
            <th>All bookings</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((s) => (
            <tr key={s.service}>
              <td>{s.service}</td>
              <td>{s.confirmed}</td>
              <td>{s.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── bookings over time: received and confirmed, two lines on one axis ───────

export function TrendChart({ points }: { points: MonthPoint[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [months, setMonths] = useState(12);
  const [hover, setHover] = useState<number | null>(null);
  const shown = points.slice(-months);
  const max = Math.max(...shown.map((p) => p.received), 0);
  const steps = ticks(max);
  const top = steps.at(-1)!;
  const H = 220;
  const pad = { l: 34, r: 12, t: 12, b: 26 };
  const w = Math.max(0, width - pad.l - pad.r);
  const h = H - pad.t - pad.b;
  const x = (i: number) => pad.l + (shown.length > 1 ? (w * i) / (shown.length - 1) : w / 2);
  const y = (v: number) => pad.t + h - (h * v) / top;
  const path = (key: "received" | "confirmed") => shown.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p[key])}`).join(" ");

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = Math.round(((e.clientX - box.left - pad.l) / Math.max(1, w)) * (shown.length - 1));
    setHover(Math.min(shown.length - 1, Math.max(0, at)));
  };

  return (
    <>
      <div className="absolute right-5 top-4">
        <select aria-label="Period" value={months} onChange={(e) => setMonths(Number(e.target.value))} className="rounded-[0.5rem] border border-(--rule) bg-white px-2.5 py-1 text-[0.8125rem]">
          <option value={12}>Last 12 months</option>
          <option value={6}>Last 6 months</option>
        </select>
      </div>
      <div ref={ref} className="relative">
        {width > 0 && (
          <svg width={width} height={H} role="img" aria-label="Bookings received and confirmed each month" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
            {steps.map((t) => (
              <g key={t}>
                <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} />
                <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill={MUTE}>
                  {t}
                </text>
              </g>
            ))}
            {shown.map((p, i) =>
              shown.length <= 6 || i % 2 === shown.length % 2 ? (
                <text key={p.key} x={x(i)} y={H - 6} textAnchor="middle" fontSize={11} fill={MUTE}>
                  {p.label}
                </text>
              ) : null,
            )}
            <path d={`${path("received")} L${x(shown.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={TEAL} opacity={0.08} />
            <path d={path("received")} fill="none" stroke={TEAL} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            <path d={path("confirmed")} fill="none" stroke={GOLD} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {hover !== null && (
              <g>
                <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + h} stroke={MUTE} strokeDasharray="0" strokeOpacity={0.4} />
                <circle cx={x(hover)} cy={y(shown[hover].received)} r={4.5} fill={TEAL} stroke="#fff" strokeWidth={2} />
                <circle cx={x(hover)} cy={y(shown[hover].confirmed)} r={4.5} fill={GOLD} stroke="#fff" strokeWidth={2} />
              </g>
            )}
            {/* the latest value, at the end of the line */}
            <circle cx={x(shown.length - 1)} cy={y(shown.at(-1)!.received)} r={4} fill={TEAL} stroke="#fff" strokeWidth={2} />
          </svg>
        )}
        {hover !== null && width > 0 && (
          <Tip x={x(hover)} y={y(shown[hover].received)} width={width}>
            <strong className="block">{shown[hover].long}</strong>
            <Swatch color={TEAL} />
            {shown[hover].received} received
            <br />
            <Swatch color={GOLD} />
            {shown[hover].confirmed} confirmed
          </Tip>
        )}
      </div>
      <Legend items={[["Received", TEAL], ["Confirmed or done", GOLD]]} />
      <table className="sr-only">
        <caption>Bookings each month</caption>
        <thead>
          <tr>
            <th>Month</th>
            <th>Received</th>
            <th>Confirmed or done</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p.key}>
              <td>{p.long}</td>
              <td>{p.received}</td>
              <td>{p.confirmed}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

// ── bookings by month this year: one column each ────────────────────────────

export function MonthColumns({ months }: { months: { key: string; label: string; long: string; count: number }[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...months.map((m) => m.count), 0);
  const steps = ticks(max);
  const top = steps.at(-1)!;
  const H = 240;
  const pad = { l: 30, r: 4, t: 12, b: 26 };
  const band = Math.max(0, (width - pad.l - pad.r) / months.length);
  const bar = Math.min(20, band * 0.5);
  const h = H - pad.t - pad.b;
  const y = (v: number) => pad.t + h - (h * v) / top;
  const peak = months.findIndex((m) => m.count === max && max > 0);

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg width={width} height={H} role="img" aria-label="Bookings received each month this year" onMouseLeave={() => setHover(null)}>
          {steps.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} />
              <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill={MUTE}>
                {t}
              </text>
            </g>
          ))}
          {months.map((m, i) => {
            const cx = pad.l + band * i + band / 2;
            const top = y(m.count);
            const tall = pad.t + h - top;
            return (
              <g key={m.key} onMouseEnter={() => setHover(i)} opacity={hover === null || hover === i ? 1 : 0.55}>
                <rect x={pad.l + band * i} y={pad.t} width={band} height={h} fill="transparent" />
                {/* the track: the room the column could fill */}
                <rect x={cx - bar / 2} y={pad.t} width={bar} height={h} rx={4} fill="#06222b0a" />
                {m.count > 0 && <path d={`M${cx - bar / 2},${pad.t + h} V${top + 4} q0,-4 4,-4 h${bar - 8} q4,0 4,4 V${pad.t + h} Z`} fill={TEAL} />}
                {i === peak && tall > 0 && (
                  <text x={cx} y={top - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill={INK}>
                    {m.count}
                  </text>
                )}
                <text x={cx} y={H - 6} textAnchor="middle" fontSize={11} fill={MUTE}>
                  {m.label}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      {hover !== null && width > 0 && (
        <Tip x={pad.l + band * hover + band / 2} y={y(months[hover].count)} width={width}>
          <strong>{months[hover].long}</strong>: {months[hover].count} booking{months[hover].count === 1 ? "" : "s"}
        </Tip>
      )}
      <table className="sr-only">
        <caption>Bookings each month this year</caption>
        <tbody>
          {months.map((m) => (
            <tr key={m.key}>
              <td>{m.long}</td>
              <td>{m.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Empty() {
  return <p className="grid h-40 place-items-center text-[0.9375rem] text-(--mute)">No bookings yet.</p>;
}

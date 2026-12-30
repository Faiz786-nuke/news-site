"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Series } from "@/lib/stocks";
import { money, moment, signed } from "./format";

/** The right margin holds the price labels, clear of the line. */
const PAD = { top: 16, right: 64, bottom: 28 };
const ROWS = 24;

/** Round numbers that span the prices. */
function ticks(min: number, max: number, count = 4): number[] {
  const raw = (max - min || Math.abs(max) || 1) / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max; v += step) out.push(v);
  return out;
}

export function StockChart({ series, since }: { series: Series; since: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 960, h: 380 });
  const [at, setAt] = useState<number | null>(null);
  const help = useId();
  const { points, base, currency, range } = series;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => setAt(null), [series]);

  if (points.length < 2) return <p className="empty">There are no prices for this period yet.</p>;

  const values = points.map((p) => p[1]);
  const low = Math.min(...values, base);
  const high = Math.max(...values, base);
  const room = (high - low || high * 0.01) * 0.08;
  const [min, max] = [low - room, high + room];
  const x = (i: number) => (i / (points.length - 1)) * (size.w - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - min) / (max - min)) * (size.h - PAD.top - PAD.bottom);
  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join(" ");

  const last = points.length - 1;
  const move = values[last] - base;
  const way = move >= 0 ? "rise" : "fall";
  const digits = high >= 1000 ? 0 : 2;
  const fine = range === "today" ? "time" : range === "week" ? "day-time" : "day";
  const coarse = range === "today" ? "time" : range === "week" ? "day" : "month";
  const labels = size.w < 520 ? 3 : 6;
  const marks = Array.from({ length: labels }, (_, i) => Math.round(((i + 0.5) / labels) * last));

  const say = (i: number) => {
    const v = values[i];
    return `${moment(points[i][0], fine)}: ${money(v, currency)}, ${signed(((v - base) / base) * 100)}`;
  };
  const point = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(last, Math.round(((e.clientX - r.left) / (r.width - PAD.right)) * last))));
  };
  const key = (e: KeyboardEvent) => {
    const jump = e.shiftKey ? Math.max(1, Math.round(last / 20)) : 1;
    const from = at ?? last;
    const to = { ArrowLeft: from - jump, ArrowRight: from + jump, Home: 0, End: last, Escape: -1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setAt(e.key === "Escape" ? null : Math.max(0, Math.min(last, to)));
  };

  const every = Math.max(1, Math.ceil(points.length / ROWS));
  const table = points.filter((_, i) => i % every === 0 || i === last).reverse();

  return (
    <figure className="chart-figure">
      <div ref={box} className={`chart ${way}`} role="slider" tabIndex={0}
        aria-label={`${series.name} price ${since}. Low ${money(Math.min(...values), currency)}, high ${money(Math.max(...values), currency)}`}
        aria-describedby={help} aria-valuemin={0} aria-valuemax={last} aria-valuenow={at ?? last} aria-valuetext={say(at ?? last)}
        onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}>
        <svg width={size.w} height={size.h} aria-hidden="true">
          {ticks(min, max).map((v) => (
            <g key={v} className="tick-line">
              <line x1={0} x2={size.w - PAD.right} y1={y(v)} y2={y(v)} />
              <text x={size.w} y={y(v) + 4} textAnchor="end">{money(v, currency, digits)}</text>
            </g>
          ))}
          {marks.map((i) => <text key={i} className="time" x={x(i)} y={size.h - 6} textAnchor="middle">{moment(points[i][0], coarse)}</text>)}
          <polygon className="area" points={`${x(0)},${size.h - PAD.bottom} ${line} ${x(last)},${size.h - PAD.bottom}`} />
          <line className="base" x1={0} x2={size.w - PAD.right} y1={y(base)} y2={y(base)} />
          <polyline className="line" points={line} />
          {at !== null && (
            <g className="cross">
              <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={size.h - PAD.bottom} />
              <circle cx={x(at)} cy={y(values[at])} r={6} />
            </g>
          )}
        </svg>
        {at !== null && (
          <div className="tip" style={{ left: `clamp(84px, ${x(at)}px, calc(100% - 84px))` }}>
            <strong>{money(values[at], currency)}</strong>
            <span className={values[at] >= base ? "rise" : "fall"}>{signed(((values[at] - base) / base) * 100)}</span>
            <span>{moment(points[at][0], fine)}</span>
          </div>
        )}
      </div>
      <p id={help} className="chart-help">
        The dashed line is {range === "today" ? "the last close" : "the price at the start"}. Touch or point at the graph, or use the arrow keys, to read a price.
      </p>
      <details className="chart-table">
        <summary>Show prices as a table</summary>
        <table>
          <thead><tr><th scope="col">When</th><th scope="col">Price</th><th scope="col">Change</th></tr></thead>
          <tbody>
            {table.map(([t, v]) => (
              <tr key={t}><th scope="row">{moment(t, fine)}</th><td>{money(v, currency)}</td><td className={v >= base ? "rise" : "fall"}>{signed(((v - base) / base) * 100)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

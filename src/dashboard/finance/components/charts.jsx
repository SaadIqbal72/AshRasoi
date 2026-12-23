'use client';
/**
 * Charts for the finance screens, drawn as plain SVG and HTML (no chart library).
 * Every chart shows exact numbers on hover or keyboard focus, and has a text label for screen readers.
 */
import { useEffect, useId, useRef, useState } from 'react';

const sub = '#5f5f66', grid = '#e6e6e9';
/** An id that is safe inside url(#...), for clip paths and masks. */
const useSvgId = () => 'c' + useId().replace(/[^a-zA-Z0-9_-]/g, '');

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const o = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, w];
}

function Tip({ x, y, children, flip }) {
  return (
    <div role="status" className="pointer-events-none absolute z-20 min-w-36 rounded-[8px] bg-[#1f1f1f] px-3 py-2 text-xs text-white shadow-lg"
      style={{ left: x, top: y, transform: `translate(${flip ? 'calc(-100% - 12px)' : '12px'}, -50%)` }}>{children}</div>
  );
}

/** Monotone curve through points, so the line never swings below zero between weeks. */
function curve(pts) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : '';
  const n = pts.length, dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i][0] + h},${pts[i][1] + h * t[i]} ${pts[i + 1][0] - h},${pts[i + 1][1] - h * t[i + 1]} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

/**
 * Lines over time. series: [{ key, label, color, values, area, dashed, upTo }]; upTo stops a line early (today, so far). labels: one per point. tick: which labels to print under the chart.
 */
export function LineChart({ series, labels, tipLabels, format, height = 300, tick = () => true, label }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const clip = useSvgId();
  // a new set of numbers draws the lines in again
  const run = series.map((s) => s.values.join(',')).join('|');
  const n = labels.length;
  const max = Math.max(1, ...series.flatMap((s) => s.values)) * 1.15;
  const pad = 8, top = 16, bottom = 28, H = height - bottom;
  const x = (i) => pad + (n <= 1 ? 0 : (i * (w - pad * 2)) / (n - 1));
  const y = (v) => top + (1 - v / max) * (H - top);
  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - pad) / (w - pad * 2)) * (n - 1)))));
  };
  return (
    <div ref={ref} className="relative" style={{ height }} role="img" aria-label={label}>
      {w ? (
        <svg width={w} height={height} className="block overflow-visible" onMouseMove={pick} onMouseLeave={() => setHover(null)}>
          <defs><clipPath id={clip}><rect key={run} className="chart-reveal" x={-12} y={0} width={w + 24} height={height} /></clipPath></defs>
          {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={0} x2={w} y1={top + f * (H - top)} y2={top + f * (H - top)} stroke={grid} strokeWidth={1} />)}
          <g clipPath={`url(#${clip})`}>
          {series.map((s) => {
            const pts = (s.upTo != null ? s.values.slice(0, s.upTo + 1) : s.values).map((v, i) => [x(i), y(v)]);
            const line = curve(pts), last = pts.length - 1;
            if (last < 0) return null;
            return (
              <g key={s.key}>
                {s.area ? <path key={`area-${run}`} className="chart-fade" d={`${line} L${x(last)},${H} L${x(0)},${H} Z`} fill={s.color} opacity={0.1} /> : null}
                <path d={line} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinecap="round" strokeDasharray={s.dashed ? '6 5' : undefined} />
                {s.dashed ? null : <circle key={`dot-${run}`} className="chart-pop" cx={x(last)} cy={pts[last][1]} r={7} fill={s.color} stroke="#fff" strokeWidth={2} />}
              </g>
            );
          })}
          </g>
          {hover != null ? (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={top} y2={H} stroke={sub} strokeWidth={1} strokeDasharray="3 3" />
              {series.map((s) => (s.upTo != null && hover > s.upTo ? null : <circle key={s.key} cx={x(hover)} cy={y(s.values[hover] ?? 0)} r={5} fill={s.color} stroke="#fff" strokeWidth={2} />))}
            </g>
          ) : null}
          {labels.map((l, i) => (tick(i) ? <text key={i} x={x(i)} y={height - 6} fontSize={12} fill={sub} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{l}</text> : null))}
        </svg>
      ) : null}
      {hover != null && w ? (
        <Tip x={x(hover)} y={height / 2} flip={x(hover) > w - 180}>
          <p className="font-semibold">{(tipLabels ?? labels)[hover]}</p>
          {series.map((s) => <p key={s.key} className="mt-1 flex items-center justify-between gap-4"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: s.color }} />{s.label}</span><span className="font-semibold">{s.upTo != null && hover > s.upTo ? 'Not yet' : format(s.values[hover])}</span></p>)}
        </Tip>
      ) : null}
    </div>
  );
}

/** Legend dots for a chart with two or more series. */
export function Legend({ items }) {
  return (
    <ul className="flex flex-wrap items-center gap-4 text-xs text-[#3a3a3e]">
      {items.map(([l, c]) => <li key={l} className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: c }} />{l}</li>)}
    </ul>
  );
}

/**
 * Tall rounded columns with the value on top, as in Figma. items: [{ key, label, value, top, strong, tip }].
 * Strong columns are red, the others pink; the grey track behind shows the full height.
 */
export function Columns({ items, height = 200, label }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  const [hover, setHover] = useState(null);
  return (
    <div role="list" aria-label={label} className="grid gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((it, i) => (
        <div key={it.key} role="listitem" tabIndex={0} aria-label={it.tip ?? `${it.label}: ${it.top}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
          className="relative flex flex-col items-center gap-2 rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-base)]">
          <span className={`text-xs ${it.strong ? 'font-bold text-[#d92b20]' : 'font-semibold text-[#3a3a3e]'}`}>{it.top}</span>
          <span className="relative flex w-full max-w-14 items-end overflow-hidden rounded-[10px] bg-[#f3f3f4]" style={{ height }}>
            <span className={`chart-y block w-full rounded-[10px] ${it.strong ? 'bg-[#d92b20]' : hover === i ? 'bg-[#f0a8a2]' : 'bg-[#f6cfcb]'}`} style={{ height: `${it.value > 0 ? Math.max(4, (it.value / max) * 100) : 0}%`, '--chart-delay': `${i * 45}ms` }} />
          </span>
          <span className={`text-xs ${it.strong ? 'font-bold text-[#1f1f1f]' : 'text-[#5f5f66]'}`}>{it.label}</span>
          {hover === i && it.tip ? <span className="pointer-events-none absolute -top-9 z-20 whitespace-nowrap rounded-[6px] bg-[#1f1f1f] px-2.5 py-1.5 text-xs text-white shadow-lg">{it.tip}</span> : null}
        </div>
      ))}
    </div>
  );
}

/**
 * Ring chart with a number in the middle and a legend with percentages beside it.
 * parts: [{ key, label, value, color }]. Slices have a 2px white gap, so neighbours never touch.
 */
export function Donut({ parts, center, caption, size = 150, label, empty = 'Nothing yet' }) {
  const [hover, setHover] = useState(null);
  const total = parts.reduce((s, p) => s + p.value, 0);
  const mask = useSvgId();
  const r = size / 2 - 14, c = 2 * Math.PI * r, gap = total && parts.filter((p) => p.value > 0).length > 1 ? 3 : 0;
  let acc = 0;
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
      <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${total ? Math.round((p.value / total) * 100) : 0}%`).join(', ')}`}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f3f3f4" strokeWidth={24} />
          {/* the slices sweep round once, like a clock hand */}
          <defs><mask id={mask}><circle key={parts.map((p) => p.value).join(',')} className="chart-sweep" cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#fff" strokeWidth={32} pathLength={1} /></mask></defs>
          <g mask={`url(#${mask})`}>
          {total ? parts.map((p, i) => {
            const len = (p.value / total) * c;
            const el = p.value > 0 ? (
              <circle key={p.key} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={hover === i ? 28 : 24}
                strokeDasharray={`${Math.max(0, len - gap)} ${c}`} strokeDashoffset={-acc} opacity={hover == null || hover === i ? 1 : 0.35}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className="chart-ring" />
            ) : null;
            acc += len;
            return el;
          }) : null}
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span className="text-2xl font-bold leading-none">{total ? center : '0'}</span>
          <span className="mt-1 text-xs text-[#5f5f66]">{caption}</span>
        </div>
      </div>
      <ul className="min-w-44 flex-1 space-y-3 text-sm">
        {parts.map((p, i) => (
          <li key={p.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className={`flex items-center gap-3 transition-opacity ${hover == null || hover === i ? '' : 'opacity-50'}`}>
            <span aria-hidden className="size-3 shrink-0 rounded-[3px]" style={{ background: p.color }} />
            <span className="flex-1">{p.label}</span>
            <span className="font-semibold">{total ? `${Math.round((p.value / total) * 100)}%` : '—'}</span>
          </li>
        ))}
        {!total ? <li className="text-xs text-[#8e8e95]">{empty}</li> : null}
      </ul>
    </div>
  );
}

/** Busy times: days across, parts of the day down. Lighter is quieter. */
const HEAT = ['#fbf3f2', '#f9dcd9', '#f5c2bd', '#f0803c', '#d92b20'];
export function HeatGrid({ cols, rows, value, format, label }) {
  const all = rows.flatMap((_, r) => cols.map((_, c) => value(r, c)));
  const max = Math.max(1, ...all);
  const step = (v) => (v <= 0 ? 0 : Math.min(4, 1 + Math.floor((v / max) * 3.999)));
  const [hover, setHover] = useState(null);
  return (
    <div className="relative" role="table" aria-label={label}>
      <div role="row" className="grid gap-1.5" style={{ gridTemplateColumns: `56px repeat(${cols.length}, minmax(0,1fr))` }}>
        <span role="columnheader" />
        {cols.map((c) => <span key={c} role="columnheader" className="pb-1 text-center text-xs text-[#5f5f66]">{c}</span>)}
      </div>
      {rows.map((r, ri) => (
        <div key={r} role="row" className="mt-1.5 grid gap-1.5" style={{ gridTemplateColumns: `56px repeat(${cols.length}, minmax(0,1fr))` }}>
          <span role="rowheader" className="self-center text-xs text-[#5f5f66]">{r}</span>
          {cols.map((c, ci) => {
            const v = value(ri, ci), on = hover?.[0] === ri && hover?.[1] === ci;
            return (
              <span key={c} role="cell" tabIndex={0} aria-label={`${c}, ${r}: ${format(v)}`} onMouseEnter={() => setHover([ri, ci])} onMouseLeave={() => setHover(null)} onFocus={() => setHover([ri, ci])} onBlur={() => setHover(null)}
                className={`chart-cell relative h-8 rounded-[6px] outline-none transition-[background-color] ${on ? 'ring-2 ring-[#1f1f1f]' : ''}`} style={{ background: HEAT[step(v)], '--chart-delay': `${(ri + ci) * 35}ms` }}>
                {on ? <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-[#1f1f1f] px-2.5 py-1.5 text-xs text-white shadow-lg">{c} {r}: {format(v)}</span> : null}
              </span>
            );
          })}
        </div>
      ))}
      <p className="mt-3 flex items-center justify-end gap-1.5 text-xs text-[#5f5f66]">Quieter{HEAT.slice(1).map((h) => <span key={h} aria-hidden className="h-3 w-5 rounded-[3px]" style={{ background: h }} />)}Busier</p>
    </div>
  );
}

/** A list with a thin red bar under or beside each row, longest first. rows: [{ key, label, right, value, lead }] */
export function BarList({ rows, max, inline, track = true }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-4">
      {rows.map((r, i) => (
        <li key={r.key} className={inline ? 'grid grid-cols-[minmax(0,140px)_minmax(0,1fr)_auto] items-center gap-4 text-sm' : 'flex items-start gap-3'}>
          {inline ? (
            <>
              <span className="truncate">{r.label}</span>
              <span className={`h-2 rounded-full ${track ? 'bg-[#f0f0f2]' : ''}`}><span className="chart-x block h-full rounded-full bg-[#d92b20]" style={{ width: `${r.value > 0 ? Math.max(2, (r.value / top) * 100) : 0}%`, '--chart-delay': `${i * 60}ms` }} /></span>
              <span className="text-right">{r.right}</span>
            </>
          ) : (
            <>
              {r.lead ?? null}
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3 text-sm"><span className="truncate">{r.label}</span><span className={r.lead ? 'font-semibold' : 'text-[#5f5f66]'}>{r.right}</span></span>
                <span className="mt-2 block h-1.5 rounded-full bg-[#f0f0f2]"><span className="chart-x block h-full rounded-full bg-[#d92b20]" style={{ width: `${r.value > 0 ? Math.max(2, (r.value / top) * 100) : 0}%`, '--chart-delay': `${i * 60}ms` }} /></span>
              </span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}


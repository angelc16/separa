"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { s } from "./cls";

export const EXAMPLE = { rate: 3.5, usd: 1000, months: 6, guarantee: 1500 };

const money = (n: number, d = 2) =>
  n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

export function payout(spot: number, rate = EXAMPLE.rate, usd = EXAMPLE.usd) {
  return (usd * (spot - rate)) / spot;
}

export function Reveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-lp]");
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.dataset.motion = "on";
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.setAttribute("data-in", "");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      delete root.dataset.motion;
    };
  }, []);
  return null;
}

export function Steps() {
  const t = useT().landing;
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
        }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className={s.stepsGrid}>
      <h2 className={`${s.h2} ${s.stepsHeading}`} data-reveal>
        {t.howTitle}
      </h2>
      <div className={s.stage}>
        <StepFragment step={active} />
      </div>
      <div className={s.stepsText}>
        <ol className={s.stepList}>
          {t.steps.map((st, i) => (
            <li key={st.title} data-reveal>
              <div
                ref={(el) => {
                  refs.current[i] = el;
                }}
                data-step={i}
                className={s.step}
                data-active={active === i}
              >
                <p className={s.stepTitle}>{st.title}</p>
                <p className={s.stepLine}>{st.line}</p>
                <div className={s.stepInline} aria-hidden>
                  <StepFragment step={i} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function StepFragment({ step }: { step: number }) {
  const a = useT().landing.app;
  return (
    <div className={s.app} data-ui aria-live="polite">
      <div className={s.appHead}>
        <span className={s.appTitle}>{a.title}</span>
        <span className={s.status} data-tone={step === 0 ? "wait" : "ok"}>
          {step === 0 ? a.waiting : step === 1 ? a.active : a.activeMonth}
        </span>
      </div>

      <div className={s.appRate}>
        <span className={s.appRateNum}>S/ 3.50</span>
        <span className={s.appMuted}>{a.perDollar}</span>
      </div>

      {step < 2 ? (
        <dl className={s.appRows}>
          <div>
            <dt>{a.me}</dt>
            <dd>{a.meV}</dd>
          </div>
          <div>
            <dt>{a.amount}</dt>
            <dd>{a.amountV}</dd>
          </div>
          <div>
            <dt>{a.term}</dt>
            <dd>{a.termV}</dd>
          </div>
          <div>
            <dt>{a.myG}</dt>
            <dd>{a.deposited}</dd>
          </div>
          <div>
            <dt>{a.theirG}</dt>
            <dd className={step === 1 ? s.appOk : s.appMuted}>{step === 1 ? a.deposited : a.pending}</dd>
          </div>
          <div>
            <dt>{a.protection}</dt>
            <dd>{a.protectionV}</dd>
          </div>
          <div>
            <dt>{a.fee}</dt>
            <dd>{a.feeV}</dd>
          </div>
        </dl>
      ) : (
        <table className={s.appTable}>
          <thead>
            <tr>
              <th>{a.date}</th>
              <th>{a.daySpot}</th>
              <th>{a.result}</th>
            </tr>
          </thead>
          <tbody>
            {a.rows.map((r) => (
              <tr key={r.d}>
                <td>{r.d}</td>
                <td>{r.s}</td>
                <td className={r.ok ? s.appOk : undefined}>{r.r}</td>
              </tr>
            ))}
            <tr>
              <td>{a.nextRow.d}</td>
              <td className={s.appMuted}>—</td>
              <td className={s.appMuted}>{a.nextRow.r}</td>
            </tr>
          </tbody>
        </table>
      )}

      <div className={s.appFoot}>
        {step === 0 && <span className={s.appBtn}>{a.publish}</span>}
        {step === 1 && <span className={s.appMuted}>{a.firstPay}</span>}
        {step === 2 && <span className={s.appMuted}>{a.auto}</span>}
      </div>
    </div>
  );
}

type Side = "pago" | "cobro";
const SIDES: { id: Side; anchor: string }[] = [
  { id: "pago", anchor: "si-pago" },
  { id: "cobro", anchor: "si-me-pagan" },
];

function PayRow({ spot, side, children }: { spot: number; side: Side; children?: React.ReactNode }) {
  const p = useT().landing.payDay;
  const raw = payout(spot) * (side === "pago" ? 1 : -1);
  const soles = raw * spot;
  const market = EXAMPLE.usd * spot;
  const none = Math.abs(raw) < 0.005;
  return (
    <div className={s.row} data-ui data-reveal>
      <div className={s.rowTop}>
        <span className={s.rowDate}>{p.date}</span>
        <span className={s.rowSpot}>
          {p.daySpot} <b>S/ {spot.toFixed(2)}</b>
        </span>
      </div>
      {children}
      <p className={s.rowResult} data-good={!none && raw > 0}>
        {none ? p.none : raw > 0 ? p.receive(money(Math.abs(raw))) : p.pay(money(Math.abs(raw)))}
      </p>
      <dl className={s.rowMath}>
        <div>
          <dt>{side === "pago" ? p.buyBank : p.sellBank}</dt>
          <dd>S/ {money(market)}</dd>
        </div>
        <div>
          <dt>{none ? p.separa : raw > 0 ? p.fromSepara : p.toSepara}</dt>
          <dd>{none ? "S/ 0.00" : `${(raw > 0) === (side === "pago") ? "−" : "+"} S/ ${money(Math.abs(soles))}`}</dd>
        </div>
        <div className={s.rowTotal}>
          <dt>{side === "pago" ? p.costs : p.become}</dt>
          <dd>S/ {money(EXAMPLE.usd * EXAMPLE.rate)}</dd>
        </div>
      </dl>
    </div>
  );
}

export function PayDay() {
  const p = useT().landing.payDay;
  const [side, setSide] = useState<Side>("pago");
  const [spot, setSpot] = useState(3.65);

  useEffect(() => {
    const read = () => {
      const h = location.hash.slice(1);
      const found = SIDES.find((x) => x.anchor === h);
      if (found) setSide(found.id);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);

  return (
    <>
      <div className={s.payHead}>
        <h2 className={s.h2} data-reveal>
          {p.title}
        </h2>
        <div className={s.switch} role="group" aria-label={p.yourCase} data-ui>
          {SIDES.map((x) => (
            <button key={x.id} type="button" aria-pressed={side === x.id} onClick={() => setSide(x.id)}>
              {p.sides[x.id]}
            </button>
          ))}
        </div>
      </div>

      <div className={s.rows}>
        <div className={s.presets} role="group" aria-label={p.daySpot} data-reveal>
          {p.presets.map((x) => (
            <button key={x.spot} type="button" aria-pressed={Math.abs(spot - x.spot) < 0.001} onClick={() => setSpot(x.spot)}>
              {x.label}
            </button>
          ))}
          <label htmlFor="spot" className={s.presetMove}>
            {p.move}
          </label>
        </div>
        <PayRow spot={spot} side={side}>
          <input
            id="spot"
            className={s.range}
            type="range"
            min={3.2}
            max={3.8}
            step={0.01}
            value={spot}
            onChange={(e) => setSpot(Number(e.target.value))}
            aria-valuetext={p.valueText(spot.toFixed(2))}
          />
        </PayRow>
      </div>

      <p className={s.payNote} data-reveal>
        {p.note}
      </p>
    </>
  );
}

export function Faq() {
  const t = useT().landing;
  const FAQ = t.faq;
  const [open, setOpen] = useState(0);
  return (
    <div className={s.faqGrid}>
      <div>
        <h2 id="faq-title" className={s.faqHeading}>
          {t.faqTitle}
        </h2>
        <ul className={s.faqList}>
          {FAQ.map((f, i) => (
            <li key={f.q} data-reveal style={{ "--i": i } as React.CSSProperties}>
              <button
                type="button"
                className={s.faqQ}
                aria-expanded={open === i}
                aria-controls={`faq-${i}`}
                data-active={open === i}
                onClick={() => setOpen(i)}
                onMouseEnter={() => setOpen(i)}
                onFocus={() => setOpen(i)}
              >
                {f.q}
              </button>
              <p id={`faq-${i}`} className={s.faqInline} hidden={open !== i}>
                {f.a}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <div className={s.faqPane} aria-hidden data-reveal>
        <p key={open} className={s.faqAnswer}>
          {FAQ[open].a}
        </p>
      </div>
    </div>
  );
}

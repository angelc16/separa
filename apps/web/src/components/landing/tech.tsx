"use client";

import { explorer, IDS } from "@/lib/config";
import { useT } from "@/lib/i18n";
import { s } from "./cls";

export function Tech() {
  const t = useT().landing.tech;
  return (
    <div className={s.techGrid}>
      <div className={s.techIntro}>
        <h2 id="tech-title" className={s.h2} data-reveal>
          {t.title}
        </h2>
        <p className={s.techLead} data-reveal style={{ "--i": 1 } as React.CSSProperties}>
          {t.lead}
        </p>
        {IDS.separa && (
          <p className={s.techLink} data-reveal style={{ "--i": 2 } as React.CSSProperties}>
            <a href={explorer("contract", IDS.separa)} target="_blank" rel="noreferrer">
              {t.contractLink} ↗
            </a>
          </p>
        )}
      </div>

      <ol className={s.techFlow} aria-label={t.flowAria} data-ui data-reveal>
        {t.calls.map((c) => (
          <li key={c.fn}>
            <code>{c.fn}</code>
            <span>{c.line}</span>
          </li>
        ))}
      </ol>

      <dl className={s.techFacts}>
        {t.facts.map((f, i) => (
          <div key={f.k} data-reveal style={{ "--i": i } as React.CSSProperties}>
            <dt>{f.k}</dt>
            <dd>{f.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

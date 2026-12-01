"use client";

import Link from "next/link";
import { LangToggle } from "@/components/lang-toggle";
import { LogoMark } from "@/components/logo";
import { useT } from "@/lib/i18n";
import { s } from "./cls";
import { Faq, PayDay, Reveal, Steps } from "./interactive";
import { Tech } from "./tech";

function Ticket({ side }: { side: string }) {
  const t = useT().landing.ticket;
  return (
    <div className={s.ticket} data-ui>
      <div className={s.ticketIn}>
        <span className={s.ticketTag}>{t.tag}</span>
        <span className={s.ticketRate}>S/ 3.50</span>
        <span className={s.ticketUnit}>{t.unit}</span>
        <dl className={s.ticketRows}>
          <div>
            <dt>{t.case}</dt>
            <dd>{side}</dd>
          </div>
          <div>
            <dt>{t.amount}</dt>
            <dd>{t.amountV}</dd>
          </div>
          <div>
            <dt>{t.term}</dt>
            <dd>{t.termV}</dd>
          </div>
          <div>
            <dt>{t.guarantee}</dt>
            <dd>US$ 1,500</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

export function LandingBody() {
  const t = useT().landing;
  return (
    <div data-lp className={s.page}>
      <Reveal />

      <section className={s.hero} aria-labelledby="titulo">
        <nav className={s.nav} aria-label="Principal">
          <Link href="/" className={s.wordmark}>
            <LogoMark tone="dark" size={30} />
            Separa
          </Link>
          <div className={s.navLinks}>
            <a href="#como-funciona" className={s.navHow}>
              {t.navHow}
            </a>
            <span className="hidden sm:inline-flex">
              <LangToggle />
            </span>
            <Link href="/app" className={s.btnLight}>
              {t.openApp}
            </Link>
          </div>
        </nav>

        <div className={s.heroText}>
          <h1 id="titulo" className={s.h1}>
            {t.h1a} <br className={s.brWide} />
            {t.h1b}
          </h1>
          <p className={s.lead}>{t.lead}</p>
          <Link href="/app" className={`${s.btn} ${s.heroCta}`}>
            {t.heroCta}
          </Link>
          <p className={s.mobileNote}>{t.mobileNote}</p>
        </div>

        <ul className={s.doors}>
          {t.doors.map((d) => (
            <li key={d.href}>
              <a href={d.href} className={s.door}>
                <Ticket side={d.side} />
                <span className={s.doorName}>{d.name}</span>
                <span className={s.doorLine}>{d.line}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section id="como-funciona" className={s.section} aria-label={t.stepsAria}>
        <Steps />
      </section>

      <section id="dia-de-pago" className={s.section} aria-label={t.payDayAria}>
        <span id="si-pago" className={s.anchor} />
        <span id="si-me-pagan" className={s.anchor} />
        <PayDay />
      </section>

      <section id="preguntas" className={s.section} aria-labelledby="faq-title">
        <Faq />
      </section>

      <section id="como-esta-hecho" className={s.section} aria-labelledby="tech-title">
        <Tech />
      </section>

      <section className={s.cta} aria-labelledby="cta">
        <h2 id="cta" className={s.ctaText} data-reveal>
          {t.cta}
        </h2>
        <Link href="/app" className={s.btn} data-reveal style={{ "--i": 1 } as React.CSSProperties}>
          {t.openApp}
        </Link>
      </section>

      <footer className={s.footer}>
        <span className={s.footMuted} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <LogoMark size={20} /> {t.footTagline}
        </span>
        <span className={s.footLinks}>
          <span className="sm:hidden">
            <LangToggle tone="light" />
          </span>
          <a href="#como-funciona">{t.navHow}</a>
          <a href="#dia-de-pago">{t.footPayDay}</a>
          <a href="#preguntas">{t.footFaq}</a>
          <a href="#como-esta-hecho">{t.footTech}</a>
          <Link href="/app">{t.footApp}</Link>
        </span>
        <span className={s.footMuted}>{t.footRight}</span>
      </footer>
    </div>
  );
}

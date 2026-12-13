"use client";

/* eslint-disable @next/next/no-img-element -- Local WebP assets are already responsive and avoid the unavailable preview image service. */
/* eslint-disable @next/next/no-html-link-for-pages -- Locale links replace the root document so its lang and metadata match the destination. */
import { type MouseEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Locale,
  contactPlatforms,
  content,
  instructors,
  japanLessonRates,
  lessons,
  siteConfig,
  testimonials,
} from "./content";

const contactPeople = ["lonny", "ann"] as const;

function WeChatContact({ id, href, name, locale }: { id: string; href: string; name: string; locale: Locale }) {
  const [status, setStatus] = useState<"copying" | "copied" | "failed" | null>(null);
  const t = content[locale].contact;
  const label = t.platforms.wechat;
  const detail = t.idPrefix + id;

  async function copyId() {
    setStatus("copying");
    try {
      await navigator.clipboard.writeText(id);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="wechat-contact">
      <a className="contact-button contact-desktop" href={href} target="_blank" rel="noreferrer" aria-label={`${name} — ${label} — ${t.viewQr}`}>
        <span className="contact-button-copy"><span>{label}</span><small>{detail}</small></span>
        <i aria-hidden="true">↗</i>
      </a>
      <div className="contact-mobile">
        <button className="contact-button wechat-copy" type="button" onClick={copyId} disabled={status === "copying"} aria-label={`${t.copyWeChatId} — ${name}`}>
          <span className="contact-button-copy">
            <span>{status === "copying" ? t.copyingTemplate : t.copyWeChatId}</span>
            <small>{detail}</small>
          </span>
        </button>
        <a className="wechat-qr-link" href={href} target="_blank" rel="noreferrer" aria-label={`${t.viewQr} — ${name} — ${label}`}>{t.viewQr}</a>
        <p className="wechat-feedback" role="status">
          {status === "copied" ? t.weChatCopied : status === "failed" ? t.weChatCopyFallback : ""}
        </p>
        {status === "failed" && (
          <input className="wechat-id" type="text" aria-label={`${name} — ${label} ID`} readOnly value={id} onFocus={(event) => event.currentTarget.select()} />
        )}
      </div>
    </div>
  );
}

function buildContactHref(
  person: (typeof contactPeople)[number],
  platform: (typeof contactPlatforms)[number]["key"],
  locale: Locale,
) {
  const value = siteConfig.contact[person][platform].href;
  const message = siteConfig.prefilledMessage[locale];

  if (!value) return null;

  if (platform === "whatsapp" && /^\+?[\d\s()-]+$/.test(value)) {
    return `https://wa.me/${value.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
  }

  return value;
}

type Region = "japan" | "australia";
export default function Home({ locale, initialBooking, initialPricing, initialSearch }: { locale: Locale; initialBooking: Region; initialPricing: Region; initialSearch: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookingRegion, setBookingRegion] = useState(initialBooking);
  const [pricingRegion, setPricingRegion] = useState(initialPricing);
  const [linkSuffix, setLinkSuffix] = useState(initialSearch);
  const [copyResult, setCopyResult] = useState<{ locale: Locale; status: "copying" | "copied" | "failed" } | null>(null);
  const copyStatus = copyResult?.locale === locale ? copyResult.status : null;
  const t = content[locale];
  const activeBooking = t.booking.regions[bookingRegion];

  useEffect(() => {
    const syncHash = () => {
      const { search, hash } = window.location;
      const target = document.getElementById(hash.slice(1));
      setLinkSuffix(search + (target ? hash : ""));
      return target;
    };
    const frame = requestAnimationFrame(() => {
      syncHash()?.scrollIntoView({ behavior: "instant" });
    });
    window.addEventListener("hashchange", syncHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", syncHash);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    return () => document.body.classList.remove("menu-open");
  }, [menuOpen]);

  const navigation = useMemo(
    () => [
      { href: "#about", label: t.nav.about },
      { href: "#lessons", label: t.nav.lessons },
      { href: "#instructors", label: t.nav.instructors },
      { href: "#booking", label: t.nav.booking },
      { href: "#pricing", label: t.nav.pricing },
      { href: "#faq", label: t.nav.faq },
      { href: "#contact", label: t.nav.contact },
    ],
    [t],
  );

  const setRegion = (key: "booking" | "pricing", region: Region) => {
    const url = new URL(window.location.href);
    if (region === "australia") url.searchParams.set(key, "australia");
    else url.searchParams.delete(key);
    window.history.replaceState(window.history.state, "", url);
    setLinkSuffix(url.search + url.hash);
    if (key === "booking") setBookingRegion(region);
    else setPricingRegion(region);
  };

  const changeLocale = (event: MouseEvent<HTMLAnchorElement>, nextLocale: Locale) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (locale === nextLocale) return;
    const current = new URL(window.location.href);
    const target = new URL(event.currentTarget.href);
    target.search = current.search;
    const section = document.getElementById("main-content");
    const currentAnchor = current.hash.slice(1);
    const active = Array.from(section?.querySelectorAll(":scope > section[id]") ?? [])
      .reverse().find((item) => item.getBoundingClientRect().top < 145);
    target.hash = document.getElementById(currentAnchor) ? current.hash : active?.id ?? "";
    window.location.assign(target.href);
  };

  const copyEnquiryTemplate = async () => {
    setCopyResult({ locale, status: "copying" });
    try {
      await navigator.clipboard.writeText(t.contact.enquiryTemplate);
      setCopyResult({ locale, status: "copied" });
    } catch {
      setCopyResult({ locale, status: "failed" });
    }
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        {t.nav.skipContent}
      </a>
      <header className="site-header">
        <div className="header-inner container">
          <a className="brand" href="#top" aria-label={t.nav.home}>
            <span className="brand-mark" aria-hidden="true">◇</span>
            <span>{siteConfig.brandName}</span>
          </a>

          <nav
            id="primary-navigation"
            className={menuOpen ? "primary-nav is-open" : "primary-nav"}
            aria-label={t.nav.aria}
          >
            <div className="nav-links">
              {navigation.map((item) => (
                <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
                  {item.label}
                </a>
              ))}
            </div>
          </nav>

          <div className="language-switcher" aria-label={t.nav.language}>
            <a
              href={`/${linkSuffix}`}
              hrefLang="zh-Hant"
              className={locale === "zh" ? "is-active" : ""}
              aria-current={locale === "zh" ? "page" : undefined}
              onClick={(event) => changeLocale(event, "zh")}
            >
              繁中
            </a>
            <a
              href={`/en/${linkSuffix}`}
              hrefLang="en"
              className={locale === "en" ? "is-active" : ""}
              aria-current={locale === "en" ? "page" : undefined}
              onClick={(event) => changeLocale(event, "en")}
            >
              EN
            </a>
          </div>

          <button
            className={menuOpen ? "menu-toggle is-open" : "menu-toggle"}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
            onClick={() => setMenuOpen((current) => !current)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>

      <main id="main-content">
        <section id="top" className="hero">
          <div className="hero-overlay" />
          <div className="hero-content container">
            <p className="eyebrow">{t.hero.eyebrow}</p>
            <h1>{t.hero.title}</h1>
            <p className="hero-copy">{t.hero.subtitle}</p>
            <p className="hero-credentials">{t.hero.credentials}</p>
            <div className="button-row">
              <a className="button button-primary" href="#contact">
                {t.common.askLesson}
              </a>
              <a className="button button-ghost" href="#booking">
                {t.hero.secondaryCta}
              </a>
            </div>
          </div>
          <p className="photo-label">Ann&Lonny</p>
        </section>

      <section id="about" className="section about-section">
        <div className="container split-layout">
          <div className="section-copy" data-reveal>
            <p className="eyebrow">{t.about.eyebrow}</p>
            <h2>{t.about.title}</h2>
            <p className="section-lead">{t.about.intro}</p>
            <div className="about-list">
              {t.about.points.map((point) => (
                <div className="about-point" key={point.title}>
                  <span aria-hidden="true">↗</span>
                  <div>
                    <h3>{point.title}</h3>
                    <p>{point.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="portrait-photo" data-reveal>
            <Image
              src="/assets/images/ann-lonny-about-2026.jpg"
              alt={locale === "zh" ? "Lonny 與 Ann 穿著藍色 APSI 號碼背心、手持雙板在雪場的合照" : "Lonny and Ann in blue APSI bibs, holding skis together at the ski area"}
              unoptimized
              loading="lazy"
              width={1108}
              height={1477}
            />
          </div>
        </div>
      </section>

      <section id="lessons" className="section section-tinted">
        <div className="container">
          <div className="section-heading" data-reveal>
            <div>
              <p className="eyebrow">{t.lessons.eyebrow}</p>
              <h2>{t.lessons.title}</h2>
            </div>
            <p>{t.lessons.intro}</p>
          </div>
          <div className="lesson-grid">
            {lessons.map((lesson, index) => (
              <article className="lesson-card" key={lesson.id} data-reveal>
                <div className="card-image">
                  <img
                    src={lesson.image}
                    alt={lesson.alt[locale]}
                    loading="lazy"
                    width={720}
                    height={480}
                    style={{ objectPosition: lesson.objectPosition ?? "center" }}
                  />
                </div>
                <div className="card-content">
                  <p className="card-number">{String(index + 1).padStart(2, "0")}</p>
                  <h3>{lesson.title[locale]}</h3>
                  <p>{lesson.description[locale]}</p>
                </div>
              </article>
            ))}
          </div>
          <p className="policy-note"><a className="pricing-jump" href="#pricing">{t.lessons.pricingLink} <span aria-hidden="true">↓</span></a></p>
        </div>
      </section>

      <section id="instructors" className="section">
        <div className="container">
          <div className="section-heading" data-reveal>
            <div>
              <p className="eyebrow">{t.instructors.eyebrow}</p>
              <h2>{t.instructors.title}</h2>
            </div>
            <p>{t.instructors.intro}</p>
          </div>
          <div className="instructor-grid">
            {instructors.map((instructor) => (
              <article className="instructor-card" key={instructor.id} data-reveal>
                <div className="instructor-photo">
                  <img
                    src={instructor.image}
                    alt={instructor.imageAlt[locale]}
                    loading="lazy"
                    width={960}
                    height={1200}
                    style={{ objectPosition: instructor.imagePosition ?? "center" }}
                  />
                </div>
                <div className="instructor-info">
                  <p className="eyebrow">{instructor.discipline[locale]}</p>
                  <h3>{instructor.name}</h3>
                  <dl>
                    <div>
                      <dt>{t.instructors.languages}</dt>
                      <dd>{instructor.languages[locale]}</dd>
                    </div>
                    <div>
                      <dt>{t.instructors.qualifications}</dt>
                      <dd>{instructor.qualifications[locale]}</dd>
                    </div>
                  </dl>
                  <p>{instructor.bio[locale]}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="why" className="section why-section">
        <div className="container">
          <div className="section-heading compact" data-reveal>
            <div>
              <p className="eyebrow">{t.why.eyebrow}</p>
              <h2>{t.why.title}</h2>
            </div>
          </div>
          <div className="why-grid">
            {t.why.items.map((item, index) => (
              <article key={item.title} data-reveal>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {siteConfig.features.testimonials && (
        <section id="testimonials" className="section testimonials-section">
          <div className="container">
            <div className="section-heading compact" data-reveal>
              <div>
                <p className="eyebrow">{t.testimonials.eyebrow}</p>
                <h2>{t.testimonials.title}</h2>
              </div>
            </div>
            <div className="testimonial-grid">
              {testimonials.map((testimonial) => (
                <blockquote key={testimonial.id} data-reveal>
                  <p>“{testimonial.quote}”</p>
                  <footer>
                    <strong>{testimonial.name}</strong>
                    <span>
                      {testimonial.lesson[locale]} · {testimonial.region[locale]}
                    </span>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="booking" className="section booking-section">
        <div className="container">
          <div className="section-heading" data-reveal>
            <div>
              <p className="eyebrow">{t.booking.eyebrow}</p>
              <h2>{t.booking.title}</h2>
            </div>
            <p>{t.booking.intro}</p>
          </div>
          <div
            className="booking-region-switcher"
            role="group"
            aria-label={t.booking.chooseRegion}
          >
            {(["japan", "australia"] as const).map((region) => (
              <button
                key={region}
                type="button"
                className={bookingRegion === region ? "is-active" : ""}
                aria-pressed={bookingRegion === region}
                onClick={() => setRegion("booking", region)}
              >
                {t.booking.regions[region].label}
              </button>
            ))}
          </div>
          <div
            id={`booking-${bookingRegion}`}
            className="booking-region-panel"
            aria-live="polite"
          >
            <ol className="booking-steps">
              {activeBooking.steps.map((step, index) => (
                <li key={`${bookingRegion}-${step.title}`}>
                  <span className="step-number">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <aside className="booking-alert">
              <span aria-hidden="true">!</span>
              <p>{activeBooking.alert}</p>
            </aside>
          </div>
        </div>
      </section>

      <section id="pricing" className="section pricing-section" aria-labelledby="pricing-title">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{t.pricing.eyebrow}</p>
              <h2 id="pricing-title">{t.pricing.title}</h2>
            </div>
            <p>{t.pricing.intro}</p>
          </div>
          <div className="booking-region-switcher pricing-region-switcher" role="group" aria-label={t.pricing.chooseRegion}>
            {(["japan", "australia"] as const).map((region) => (
              <button
                key={region}
                type="button"
                className={pricingRegion === region ? "is-active" : ""}
                aria-pressed={pricingRegion === region}
                aria-controls="pricing-region-panel"
                onClick={() => setRegion("pricing", region)}
              >
                {t.pricing.regions[region]}
              </button>
            ))}
          </div>
          <div id="pricing-region-panel" aria-live="polite">
            {pricingRegion === "japan" ? (
                <div className="pricing-panel">
                  <div className="pricing-overview">
                  <div>
                  <table className="pricing-table" aria-describedby="pricing-group-note">
                    <caption>{t.pricing.caption}</caption>
                    <thead>
                      <tr>
                        <th scope="col">{t.pricing.locationHeading}</th>
                        <th scope="col">{t.pricing.priceHeading}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {japanLessonRates.map((rate) => (
                        <tr key={rate.id}>
                          <th scope="row">{rate.location[locale]}</th>
                          <td><strong>{rate.amount}</strong> <span>{t.pricing.currency}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="pricing-group-note" id="pricing-group-note">{t.pricing.groupNote}</p>
                  </div>
                  <aside className="pricing-value" aria-labelledby="pricing-value-title">
                    <h3 id="pricing-value-title">{t.pricing.value.title}</h3>
                    <p>{t.pricing.value.training}</p>
                    <p>{t.pricing.value.background}</p>
                  </aside>
                  </div>
                  <dl className="pricing-details">
                    {t.pricing.details.map((detail) => (
                      <div key={detail.label}>
                        <dt>{detail.label}</dt>
                        <dd>{detail.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="pricing-notes">
                    <h3>{t.pricing.exclusionsTitle}</h3>
                    <p>{t.pricing.exclusions}</p>
                    <p>{t.pricing.fullDayNote}</p>
                    <p>{t.pricing.childrenNote}</p>
                  </div>
                  <div className="pricing-action">
                    <a className="button button-primary" href="#contact">{t.pricing.cta}</a>
                    <p>{t.pricing.bookingNote}</p>
                  </div>
                </div>
            ) : (
              <div className="pricing-panel">
                <div className="pricing-notes">
                  <h3>{t.pricing.australia.title}</h3>
                  <p>{t.pricing.australia.description}</p>
                </div>
                <div className="pricing-action">
                  <a className="button button-primary" href={siteConfig.perisherPrivateLessonInfoUrl} target="_blank" rel="noreferrer">
                    {t.pricing.australia.link} <span aria-hidden="true">↗</span>
                  </a>
                  <a className="pricing-jump" href="#contact">{t.pricing.australia.contact}</a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="faq" className="section faq-section">
        <div className="container faq-layout">
          <div className="faq-intro" data-reveal>
            <p className="eyebrow">{t.faq.eyebrow}</p>
            <h2>{t.faq.title}</h2>
            <p>{t.faq.intro}</p>
          </div>
          <div className="faq-list" data-reveal>
            {t.faq.items.map((item, index) => (
              <details key={item.question} open={index === 0}>
                <summary>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {item.question}
                  <i aria-hidden="true">+</i>
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="section contact-section">
        <div className="container contact-panel" data-reveal>
          <div>
            <p className="eyebrow">{t.contact.eyebrow}</p>
            <h2>{t.contact.title}</h2>
            <p>{t.contact.intro}</p>
            <div className="enquiry-template">
              <button className="template-copy-button" type="button" onClick={copyEnquiryTemplate} disabled={copyStatus === "copying"}>
                {copyStatus === "copying" ? t.contact.copyingTemplate : t.contact.copyTemplate}
              </button>
              <p className="template-feedback" role="status" aria-live="polite">
                {copyStatus === "copied" ? t.contact.templateCopied : copyStatus === "failed" ? t.contact.templateFallback : ""}
              </p>
              {copyStatus === "failed" && (
                <textarea aria-label={t.contact.templateLabel} readOnly value={t.contact.enquiryTemplate} rows={9} onFocus={(event) => event.currentTarget.select()} />
              )}
            </div>
          </div>
          <div className="contact-people">
            {contactPeople.map((person) => (
              <section className="contact-person" key={person} aria-labelledby={`contact-${person}`}>
                <div className="contact-person-heading">
                  <h3 id={`contact-${person}`}>{t.contact.people[person].name}</h3>
                  <p>{t.contact.people[person].note}</p>
                </div>
                <div className="contact-actions">
                  {contactPlatforms.map((platform) => {
                    const href = buildContactHref(person, platform.key, locale);
                    const label = t.contact.platforms[platform.key];
                    const name = t.contact.people[person].name;

                    if (platform.key === "line") {
                      const line = siteConfig.contact[person].line;
                      return (
                        <div className="line-contact" key={platform.key}>
                          <a className="contact-button contact-mobile" href={line.href} aria-label={`${t.contact.lineAdd} — ${name}`}>
                            <span className="contact-button-copy"><span>{t.contact.lineAdd}</span><small>{line.detail[locale]}</small></span>
                            <i aria-hidden="true">↗</i>
                          </a>
                          <a className="contact-button contact-desktop" href={line.qrHref} target="_blank" rel="noreferrer" aria-label={`${name} — ${label} — ${t.contact.viewQr}`}>
                            <span className="contact-button-copy"><span>{label}</span><small>{line.detail[locale]}</small></span>
                            <i aria-hidden="true">↗</i>
                          </a>
                        </div>
                      );
                    }

                    if (platform.key === "wechat") {
                      const wechat = siteConfig.contact[person].wechat;
                      return wechat.id ? (
                        <WeChatContact key={`${platform.key}-${locale}`} id={wechat.id} href={wechat.href} name={name} locale={locale} />
                      ) : (
                        <a key={platform.key} className="contact-button" href={wechat.href} target="_blank" rel="noreferrer" aria-label={`${name} — ${label} — ${t.contact.viewQr}`}>
                          <span className="contact-button-copy"><span>{label}</span><small>{t.contact.viewQr}</small></span>
                          <i aria-hidden="true">↗</i>
                        </a>
                      );
                    }

                    const detail = siteConfig.contact[person][platform.key].detail[locale];

                    return href ? (
                      <a
                        key={platform.key}
                        className="contact-button"
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={detail ? `${label} — ${detail}` : label}
                      >
                        <span className="contact-button-copy">
                          <span>{label}</span>
                          {detail && <small>{detail}</small>}
                        </span>
                        <i aria-hidden="true">↗</i>
                      </a>
                    ) : (
                      <span
                        key={platform.key}
                        className="contact-button is-disabled"
                        aria-disabled="true"
                        title={t.contact.linkPlaceholder}
                      >
                        <span>{label}</span>
                        <small>{t.common.addLink}</small>
                      </span>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>
      <section id="instagram" className="section section-tinted" aria-labelledby="instagram-title">
        <div className="container social-panel">
          <p className="eyebrow">{t.social.eyebrow}</p>
          <h2 id="instagram-title">{t.social.title}</h2>
          <p className="section-lead">{t.social.description}</p>
          <p className="social-handle">@alcouplelife</p>
          <a className="button button-primary" href={siteConfig.sharedInstagramUrl} target="_blank" rel="noopener noreferrer">
            {t.social.cta} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <a className="brand footer-brand" href="#top">
                <span className="brand-mark" aria-hidden="true">◇</span>
                <span>{siteConfig.brandName}</span>
              </a>
              <p>{t.footer.tagline}</p>
            </div>
            <div className="footer-meta">
              <p>© {new Date().getFullYear()} {siteConfig.brandName}. {t.footer.rights}</p>
              {contactPeople.some((person) => buildContactHref(person, "instagram", locale)) && (
                <div className="footer-links">
                  {contactPeople.map((person) => {
                    const href = buildContactHref(person, "instagram", locale);
                    return href ? (
                      <a key={person} href={href} target="_blank" rel="noreferrer">
                        {t.contact.people[person].name} Instagram
                      </a>
                    ) : null;
                  })}
                </div>
              )}
            </div>
          </div>
          <details className="privacy-notice" id="privacy-notice">
            <summary>
              <span>{t.footer.privacy.title}</span>
              <i aria-hidden="true">+</i>
            </summary>
            <div className="privacy-content">
              <div className="privacy-intro">
                <p>{t.footer.privacy.updated}</p>
                <p>{t.footer.privacy.intro}</p>
              </div>
              <div className="privacy-sections">
                {t.footer.privacy.sections.map((section) => (
                  <section key={section.title}>
                    <h3>{section.title}</h3>
                    <p>{section.body}</p>
                  </section>
                ))}
              </div>
            </div>
          </details>
        </div>
      </footer>
    </>
  );
}

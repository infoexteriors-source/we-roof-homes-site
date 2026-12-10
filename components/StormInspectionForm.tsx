"use client";
/**
 * Two-step storm-damage inspection request for /insurance-claims.
 * Ported from Eric's storm-inspection preview (form.js): same questions, same
 * validation messages, now posting to /api/inspection-requests. A request is
 * never an appointment; the copy says so before and after submitting.
 */
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { track } from "./Analytics";
import { CLAIM, CONCERNS, STORM_CONSENT_TEXT, TIMINGS } from "@/lib/storm-options";

type Errors = Partial<Record<string, string>>;
const source = "/insurance-claims";

export function StormInspectionForm() {
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState("");
  const [done, setDone] = useState(false);
  const [token, setToken] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const started = useRef(false);
  const id = useId();

  // One id per visit, so a retried submit is deduped rather than filed twice.
  useEffect(() => {
    const input = form.current?.elements.namedItem("submissionId") as HTMLInputElement | null;
    if (input) input.value = crypto.randomUUID();
  }, []);
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!key) return;
    let stopped = false;
    const mount = () => {
      if (!stopped && widget.current && window.turnstile && widgetId.current === null)
        widgetId.current = window.turnstile.render(widget.current, {
          sitekey: key,
          appearance: "interaction-only",
          callback: (t: string) => setToken(t),
          "expired-callback": () => setToken(""),
          "error-callback": () => setToken(""),
        });
    };
    if (window.turnstile) mount();
    else {
      let script = document.querySelector<HTMLScriptElement>("script[data-turnstile]");
      if (!script) {
        script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.dataset.turnstile = "true";
        script.async = true;
        document.head.append(script);
      }
      script.addEventListener("load", mount);
    }
    return () => {
      stopped = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
    };
  }, []);

  function validate(which: number): Errors {
    const f = form.current!;
    const data = new FormData(f);
    const val = (k: string) => String(data.get(k) || "").trim();
    const e: Errors = {};
    if (which === 1) {
      if (!data.getAll("concerns").length) e.concerns = "Choose at least one roof concern.";
      if (!val("timing")) e.timing = "Choose an approximate time, or select “I’m not sure.”";
      if (!val("claim")) e.claim = "Choose your claim status.";
    } else {
      if (!val("name")) e.name = "Enter your name.";
      if (!/^(?:1)?\d{10}$/.test(val("phone").replace(/\D/g, ""))) e.phone = "Enter a valid phone number with 10 digits.";
      const email = f.elements.namedItem("email") as HTMLInputElement;
      if (!email.validity.valid) e.email = "Enter a valid email address or leave this blank.";
      if (val("address").length < 3) e.address = "Enter the property street address.";
      if (!val("city")) e.city = "Enter the city.";
      if (val("state").length < 2) e.state = "Enter the state.";
      if (!/^\d{5}(?:-\d{4})?$/.test(val("zip"))) e.zip = "Enter a valid ZIP code.";
      if (!data.get("consent")) e.consent = "Please agree so we can contact you about your request.";
    }
    setErrors(e);
    if (Object.keys(e).length) setTimeout(() => summary.current?.focus(), 0);
    return e;
  }

  function next() {
    if (Object.keys(validate(1)).length) return;
    setStep(2);
    track("form_step_complete", { step: 1, source });
    setTimeout(() => form.current?.querySelector<HTMLElement>("#storm-step2-title")?.focus(), 0);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step === 1) return next();
    if (Object.keys(validate(2)).length) return;
    const f = e.currentTarget;
    const data = new FormData(f);
    const p = new URLSearchParams(location.search);
    setBusy(true);
    setSendError("");
    try {
      const res = await fetch("/api/inspection-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          concerns: data.getAll("concerns"),
          timing: data.get("timing"),
          claim: data.get("claim"),
          name: data.get("name"),
          phone: data.get("phone"),
          email: data.get("email"),
          address: data.get("address"),
          city: data.get("city"),
          state: data.get("state"),
          zip: data.get("zip"),
          consent: data.get("consent") === "on",
          website: data.get("website") || "",
          turnstileToken: token,
          submissionId: (f.elements.namedItem("submissionId") as HTMLInputElement).value || crypto.randomUUID(),
          ...Object.fromEntries(["utm_source", "utm_medium", "utm_campaign", "gclid"].filter((k) => p.get(k)).map((k) => [k, p.get(k)!.slice(0, 300)])),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Your request could not be delivered. Please try again.");
      track("generate_lead", { source });
      f.reset();
      setDone(true);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Please try again or call us.");
      if (widgetId.current) window.turnstile?.reset(widgetId.current);
      setToken("");
    } finally {
      setBusy(false);
    }
  }

  const count = Object.keys(errors).length;
  const err = (k: string) => errors[k] && <span className="storm-field-error" id={`${id}-${k}-error`}>{errors[k]}</span>;
  const aria = (k: string) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `${id}-${k}-error` } : {});

  if (done)
    return (
      <div className="lead-card storm-card" role="status" tabIndex={-1}>
        <div className="form-heading">
          <span className="form-kicker">REQUEST RECEIVED</span>
          <h2>Thank you. We’ve got your request.</h2>
          <p>We’ll call you to talk through what you’ve noticed and find a time for the inspection. Nothing is booked until we confirm a time with you.</p>
        </div>
        <p className="form-legal">Need us sooner? Call <a href="tel:+12406675275">(240) 667-5275</a>.</p>
      </div>
    );

  return (
    <div className="lead-card storm-card">
      <div className="form-heading">
        <span className="form-kicker">LET’S START WITH YOUR ROOF</span>
        <h2>Schedule my roof inspection</h2>
        <p>Tell us a little. We’ll help with the next step.</p>
      </div>
      <form ref={form} onSubmit={submit} noValidate onFocus={() => { if (!started.current) { track("form_start", { source }); started.current = true; } }}>
        <div className="step-line"><span>{step === 1 ? "YOUR ROOF" : "YOUR DETAILS"}</span><span>STEP {step} OF 2</span></div>
        <div className="form-progress" aria-hidden="true"><span /><span className={step === 2 ? "complete" : ""} /></div>
        <p ref={summary} tabIndex={-1} role="alert" className="form-error">
          {count ? `Please check ${count === 1 ? "the highlighted answer" : `the ${count} highlighted answers`} below.` : ""}
        </p>

        <div hidden={step !== 1}>
          <fieldset className="service-choices" {...aria("concerns")}>
            <legend>What have you noticed? <small>Select all that apply.</small></legend>
            <div className="service-choice-extra">
              {CONCERNS.map((c) => <label key={c}><input type="checkbox" name="concerns" value={c} /><span>{c}</span></label>)}
            </div>
            {err("concerns")}
          </fieldset>
          <label htmlFor={`${id}-timing`}>
            About when did the storm happen?
            <select id={`${id}-timing`} name="timing" defaultValue="" {...aria("timing")}>
              <option value="" disabled>Select an approximate time</option>
              {TIMINGS.map((t) => <option key={t}>{t}</option>)}
            </select>
            {err("timing")}
          </label>
          <fieldset className="service-choices" {...aria("claim")}>
            <legend>Have you already filed an insurance claim?</legend>
            <div className="service-choice-row">
              {CLAIM.map((c) => <label key={c}><input type="radio" name="claim" value={c} /><span>{c}</span></label>)}
            </div>
            {err("claim")}
          </fieldset>
          <p className="form-legal">No policy number or insurance documents needed.</p>
        </div>

        <div hidden={step !== 2}>
          <h3 id="storm-step2-title" tabIndex={-1} className="storm-step-title">Where can we reach you?</h3>
          <label htmlFor={`${id}-name`}>Full name<input id={`${id}-name`} name="name" autoComplete="name" maxLength={120} {...aria("name")} />{err("name")}</label>
          <label htmlFor={`${id}-phone`}>Phone number<input id={`${id}-phone`} name="phone" type="tel" autoComplete="tel" maxLength={40} {...aria("phone")} />{err("phone")}</label>
          <label htmlFor={`${id}-email`}>Email (optional)<input id={`${id}-email`} name="email" type="email" autoComplete="email" maxLength={254} {...aria("email")} />{err("email")}</label>
          <label htmlFor={`${id}-address`}>Property street address<input id={`${id}-address`} name="address" autoComplete="street-address" maxLength={200} {...aria("address")} />{err("address")}</label>
          <div className="storm-city-row">
            <label htmlFor={`${id}-city`}>City<input id={`${id}-city`} name="city" autoComplete="address-level2" maxLength={80} {...aria("city")} />{err("city")}</label>
            <label htmlFor={`${id}-state`}>State<input id={`${id}-state`} name="state" autoComplete="address-level1" defaultValue="MD" maxLength={30} {...aria("state")} />{err("state")}</label>
            <label htmlFor={`${id}-zip`}>ZIP code<input id={`${id}-zip`} name="zip" inputMode="numeric" autoComplete="postal-code" maxLength={10} {...aria("zip")} />{err("zip")}</label>
          </div>
          <label className="check"><input type="checkbox" name="consent" {...aria("consent")} /> <span>{STORM_CONSENT_TEXT}</span></label>
          {err("consent")}
          <p className="form-legal">Read our <Link href="/privacy-policy">Privacy Policy</Link> and <Link href="/terms">Terms</Link>.</p>
          <div ref={widget} />
        </div>

        <div className="honeypot" aria-hidden="true"><label>Leave this blank<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <input type="hidden" name="submissionId" defaultValue="" />
        <p role="alert" className="form-error">{sendError}</p>
        <button className="button form-submit" type="submit" disabled={busy}>
          {busy ? "Sending your request…" : step === 1 ? "Continue to your details" : "Request my inspection"}
        </button>
        {step === 2 && <button type="button" className="form-back" onClick={() => { setStep(1); setErrors({}); }}>Back to your roof</button>}
        <p className="secure-note">We’ll confirm a time with you. This does not book an appointment automatically.</p>
        <noscript><p>This form needs JavaScript. Please call (240) 667-5275 to request your inspection.</p></noscript>
      </form>
    </div>
  );
}

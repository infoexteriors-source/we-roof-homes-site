import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { StormInspectionForm } from "@/components/StormInspectionForm";
import { GoogleReviews } from "@/components/GoogleReviews";
import { FAQs, JsonLd, faqSchema } from "@/components/Shared";
import { business, pagePhotos, siteUrl } from "@/lib/content";

/**
 * Storm damage & insurance claims (Eric, 2026-10-28). Copy from Eric's ChatGPT
 * draft; the two-step form from his storm-inspection build. Our role is to
 * inspect, document, estimate and repair. Never promise coverage, negotiate a
 * settlement or act as a public adjuster; never say an inspection is booked.
 */
const path = "/insurance-claims";

export const metadata: Metadata = {
  title: { absolute: "Roof Insurance Claim Help in Silver Spring | We Roof Homes" },
  description: "Get an honest roof inspection after a storm before you decide on a claim. We document visible damage and explain repair options. Your insurer decides coverage.",
  alternates: { canonical: path },
};

const steps = [
  { title: "Schedule your roof inspection", text: "We examine your roof for signs of wind, hail and other damage. We document what we find and explain whether it looks consistent with storm damage or normal wear and tear." },
  { title: "Review your findings and options", text: "We walk you through the photos and explain the roofing work, if any, that may be needed. You decide whether to contact your insurance company and open a claim." },
  { title: "File your claim with your insurer", text: "If you choose to file, you contact your insurance company. We can provide our inspection documentation to help you describe the damage accurately. Your insurer determines coverage." },
  { title: "Insurance adjuster inspection", text: "Your insurer may send an adjuster to inspect the property. When appropriate, we can be there to point out the roofing findings we documented." },
  { title: "Review the repair scope and estimate", text: "If the claim is approved, we compare the insurer’s roofing scope with the work needed. If something appears missing, we can provide more photos, measurements and a contractor’s estimate for their consideration." },
  { title: "Restore your roof", text: "Once the work is authorized and you’ve chosen WeRoof, we review materials, pricing and schedule with you, complete the agreed work and provide the closeout documentation." },
];

const signs = [
  { title: "Wind damage", text: "Lifted, creased, torn or missing shingles." },
  { title: "Hail damage", text: "Impact marks, bruising and loose granules." },
  { title: "Roof leaks", text: "Water getting in, with a cause that needs to be traced." },
  { title: "Gutter & exterior damage", text: "Dents and damage to gutters, siding or flashing." },
];

const faqs = [
  { question: "Should I call WeRoof before filing an insurance claim?", answer: "You can. We’ll inspect the roof and explain what we find, so you have more information before you speak with your insurance company. If there is active leaking or urgent damage, notify your insurer promptly and take reasonable steps to prevent further damage." },
  { question: "Will filing a roof insurance claim increase my premium?", answer: "It depends on your insurer, your policy, your claims history and state rules. Ask your insurance agent about possible effects before you file." },
  { question: "What if my insurance company denies my claim?", answer: "A denial doesn’t necessarily mean the roof needs no repairs. We can review the roofing findings with you, provide more contractor documentation when it’s warranted and talk through repair options. Coverage disputes belong with your insurer or an appropriately licensed professional." },
  { question: "Do I have to pay my deductible?", answer: "Yes. If your policy has a deductible, it is generally your responsibility. We do not promise to waive, absorb or disguise insurance deductibles." },
  { question: "Can I choose my own roofing contractor?", answer: "Generally, yes, subject to your policy and any program requirements. You don’t automatically have to use a contractor your insurance company recommends." },
  { question: "What if my roof is old?", answer: "Age alone doesn’t decide whether damage is covered. Policies may treat sudden storm damage differently from ordinary wear, deterioration or maintenance issues. We’ll help you understand the physical condition of your roof." },
  { question: "What if I don’t know when the storm happened?", answer: "Choose “I’m not sure” on the form. You don’t need an exact storm date to request an inspection." },
];

export default function Page() {
  const photo = pagePhotos["insurance-assistance"];
  return (
    <main id="main" className="svc-page storm-page">
      <section className="page-hero page-hero-visual page-hero-about" data-tone="sand">
        <div className="wrap page-hero-grid">
          <div className="page-hero-copy">
            <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/services">Services</Link> / <span aria-current="page">Storm damage &amp; insurance claims</span></nav>
            <h1><span className="eyebrow page-kicker">STORM DAMAGE &amp; INSURANCE CLAIMS IN SILVER SPRING, MD</span>{" "}A storm passed. Let’s see how your roof held up.</h1>
            <p className="intro">You don’t have to figure it all out alone. Start with an honest roof inspection and a clear conversation about what comes next.</p>
            <ul className="storm-promises">
              <li><strong>Honest findings. No pressure.</strong> If we don’t find visible storm damage, we’ll tell you.</li>
              <li><strong>You stay in control.</strong> Requesting an inspection doesn’t file a claim or commit you to repairs.</li>
              <li><strong>Already filed a claim?</strong> You can still request an inspection.</li>
            </ul>
            <ul className="svc-trust">
              <li>Free, no-obligation inspections</li>
              <li>Locally owned in {business.city}</li>
              <li>{business.license}</li>
            </ul>
          </div>
          <aside className="page-hero-form" id="request-inspection"><StormInspectionForm /></aside>
        </div>
      </section>

      <section className="wrap section storm-honest">
        <div>
          <p className="eyebrow">AN HONEST SECOND OPINION FIRST</p>
          <h2>Your roof. Your home. An honest answer.</h2>
        </div>
        <div>
          <p>Insurance claims can be confusing. Between inspections, adjusters, deductibles and paperwork, it’s hard to know whom to trust.</p>
          <p>We think homeowners deserve clear answers, not sales pressure. Our job is to document the condition of your roof, explain the repairs it may need and help you understand the roofing side of the insurance process.</p>
          <p className="storm-pledge">We won’t recommend filing a claim just to sell you a roof.</p>
        </div>
      </section>

      <section className="svc-process">
        <div className="wrap">
          <p className="eyebrow">HOW THE INSURANCE CLAIM PROCESS WORKS</p>
          <h2>Six steps. Clear communication. No unnecessary surprises.</h2>
          <div className="estimate-details storm-steps">{steps.map((s, i) => <div key={s.title}><span>0{i + 1}</span><h3>{s.title}</h3><p>{s.text}</p></div>)}</div>
          <p className="storm-note"><strong>Not every roof needs an insurance claim.</strong> Sometimes a straightforward repair is the better option. We’ll explain what we find so you can make an informed decision.</p>
        </div>
      </section>

      <section className="wrap section svc-signs storm-signs">
        <div>
          <p className="eyebrow">WHAT TO LOOK FOR</p>
          <h2>What does storm damage look like?</h2>
          {photo && <figure className="storm-photo"><Image src={photo.src} alt={photo.alt} width={1168} height={880} sizes="(max-width: 700px) 100vw, 40vw" />{photo.caption && <figcaption>{photo.caption}</figcaption>}</figure>}
        </div>
        <div>
          <ul className="storm-sign-list">{signs.map((s) => <li key={s.title}><strong>{s.title}</strong> {s.text}</li>)}</ul>
          <p className="calc-table-note">Visible signs don’t automatically establish insurance coverage. Damage has to be evaluated in context and under your specific policy.</p>
        </div>
      </section>

      <section className="wrap section storm-role">
        <p className="eyebrow">OUR ROLE, CLEARLY</p>
        <h2>What we do, and what we don’t.</h2>
        <div className="storm-role-grid">
          <div><h3>We do</h3><ul><li>Inspect your roof and document visible damage</li><li>Explain repair options in plain language</li><li>Provide photos, measurements and a written estimate</li><li>Complete the roofing work you approve</li></ul></div>
          <div><h3>We don’t</h3><ul><li>Guarantee claim approval or coverage</li><li>Negotiate your settlement or act as a public adjuster</li><li>Waive or absorb your deductible</li><li>Pressure you into filing a claim</li></ul></div>
        </div>
      </section>

      <section className="wrap section">
        <GoogleReviews compact />
      </section>

      <section className="wrap section faq-section">
        <div><p className="eyebrow">INSURANCE QUESTIONS</p><h2>Good questions.<br />Straight answers.</h2></div>
        <FAQs items={faqs} />
      </section>

      <section className="svc-calc-band">
        <div className="wrap">
          <div><h2>Before you file a claim, know what you’re dealing with.</h2><p>An inspection takes the guesswork out of storm damage: clear findings, photos and practical next steps.</p></div>
          <a className="button" href="#request-inspection">Schedule my roof inspection</a>
        </div>
      </section>

      <JsonLd data={faqSchema(faqs)} />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Services", item: `${siteUrl}/services` },
          { "@type": "ListItem", position: 3, name: "Storm damage & insurance claims", item: `${siteUrl}${path}` },
        ],
      }} />
    </main>
  );
}

import Image from "next/image";
import Link from "next/link";
import { getContent } from "@/lib/cms";
import { photos, pagePhotos, business } from "@/lib/content";
import { LeadForm } from "@/components/LeadForm";
import { RoofSystem } from "@/components/RoofSystem";
import { HeroRoofBuild } from "@/components/HeroRoofBuild";
import { ManufacturerLogos } from "@/components/ManufacturerLogos";
import { GoogleReviews } from "@/components/GoogleReviews";
import { ReviewsCarousel } from "@/components/ReviewsCarousel";
import { HeroRating } from "@/components/HeroRating";
import { ArrowLink, FAQs, JsonLd, faqSchema } from "@/components/Shared";

export const revalidate = 3600;
export const metadata = {
  // Category first, then the city: the Foundation homepage title check (L5).
  title: { absolute: "Roofing Contractor Silver Spring MD | We Roof Homes" },
  alternates: { canonical: "/" },
  openGraph: {
    title: "Roofing Contractor Silver Spring MD | We Roof Homes",
    description: "Free roof inspections and written estimates from a locally owned Silver Spring roofer. New roofs from $2,999 for qualifying projects; $0 down financing for qualified homeowners.",
    url: "/",
  },
};
const mainServices = [
  { title: "Roofing", href: "/services/roof-replacement", description: "Replacement, repair and storm damage", photo: photos.homeServices },
  { title: "Siding", href: "/services/siding", description: "New siding and trim", photo: pagePhotos["siding"] },
  { title: "Gutters", href: "/services/gutters", description: "Seamless gutters and drainage", photo: pagePhotos.gutters },
];
export default async function Home() {
  const c = await getContent();
  return (
    <main id="main" className="brand-home">
      <section className="wr-hero" aria-labelledby="home-title">
        <Image src={pagePhotos.services.src} alt={pagePhotos.services.alt} fill loading="eager" fetchPriority="high" sizes="100vw" quality={80} />
        <div className="wrap wr-hero-inner">
          <p className="wr-location">Silver Spring, Maryland</p>
          <h1 id="home-title">Does your roof need repair or replacement?</h1>
          <p className="wr-intro">We’ll show you what we find in photos, explain your options and put the estimate in writing.</p>
          <div className="wr-actions">
            <a href="#inspection" className="button">Get my free inspection <span aria-hidden="true">→</span></a>
            <a href={`tel:${business.tel}`}>Call {business.phone}</a>
          </div>
          <div className="wr-rating"><HeroRating /><Link href="/reviews">Read homeowner reviews →</Link></div>
        </div>
      </section>
      <nav className="wrap wr-proof" aria-label="About We Roof Homes">
        {[
          ["M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6z M8 12l3 3 5-6", business.license, "Look up our Maryland license", "https://labor.maryland.gov/cgi-bin/ElectronicLicensing/OP_search/OP_search.cgi?calling_app=HIC%3A%3AHIC_qselect"],
          ["M3 11 12 3l9 8 M5 10v11h14V10 M10 21v-7h4v7", "Locally owned", "Silver Spring, MD", "/about"],
          ["M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l4 2", "58+ years", "Combined roofing experience", "/about"],
          ["M3 6h5l2-3h4l2 3h5v14H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0", "See our work", "Browse the project gallery", "/projects"],
        ].map(([path, title, detail, href]) => <a key={title} href={href}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={path}/></svg>
          <span><strong>{title}</strong>{detail}</span>
        </a>)}
      </nav>
      <section className="wr-visit" id="how-it-works">
        <div className="wrap wr-visit-grid">
          <div>
            <p className="eyebrow">Your free inspection</p>
            <h2>What happens at your inspection?</h2>
            <ol>{[
              ["Tell us what you’ve noticed.", "A water stain, a missing shingle or an overflowing gutter can tell us where to start."],
              ["See the photos with us.", "We’ll point out what we found and explain which issues need attention first."],
              ["Compare your options.", "We’ll walk you through the work and the price in writing. You decide whether to move forward."],
            ].map(([title, body]) => <li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ol>
          </div>
          <div id="inspection"><LeadForm /></div>
        </div>
      </section>
      <ReviewsCarousel />
      {c.projects.length > 0 && <section className="wrap section"><p className="eyebrow">OUR WORK</p><h2>A home you’re proud of.</h2><div className="project-grid">{c.projects.slice(0, 3).map(p => <article key={p.title}><Image src={p.image} alt={p.alt || p.title} width={900} height={600} /><p className="eyebrow">{p.city} · {p.service}</p><h3>{p.title}</h3><p>{p.description}</p></article>)}</div><ArrowLink href="/projects">More of our work</ArrowLink></section>}
      <section className="landing-services wrap section" aria-labelledby="services-title">
        <div className="section-head">
          <div><p className="eyebrow">Our services</p><h2 id="services-title">One team for your home’s exterior.</h2></div>
          <ArrowLink href="/services">Explore all services</ArrowLink>
        </div>
        <div className="landing-service-grid">
          {mainServices.map(service => <Link className="landing-service" href={service.href} key={service.title}>
            <Image src={service.photo.src} alt={service.photo.alt} width={720} height={480} sizes="(max-width: 760px) 95vw, 30vw" />
            <div><h3>{service.title}</h3><p>{service.description}</p></div><span aria-hidden="true">→</span>
          </Link>)}
        </div>
        <details className="wr-more"><summary>Explore individual services</summary>
          <div>{[...c.services, ...c.commercialServices].map(service => <Link key={service.slug} href={service.slug === "insurance-assistance" ? "/insurance-claims" : `/${c.commercialServices.includes(service) ? "commercial-roofing" : "services"}/${service.slug}`}>{service.title}</Link>)}</div>
        </details>
        <p className="landing-photo-note">Illustrative photography.</p>
      </section>
      <ManufacturerLogos />
      <HeroRoofBuild />
      <RoofSystem parts={c.roofParts} />
      <div className="diagram-cta wrap"><p>Not sure what your roof needs? That’s what we’re here for.</p><a href="#inspection" className="button">Get my free inspection &amp; estimate</a></div>
      <section className="landing-assurance wrap section">
        <div className="landing-reviews"><p className="eyebrow">REVIEWS</p><h2>What homeowners say.</h2>
          {c.testimonials.length ? c.testimonials.slice(0, 2).map(t => <blockquote key={t.name}><p>“{t.quote}”</p><cite>{t.name} · <a href={t.sourceUrl} rel="noopener noreferrer">{t.source}</a></cite></blockquote>) : <GoogleReviews compact />}
          <ArrowLink href="/reviews">Explore homeowner reviews</ArrowLink>
        </div>
        <div><p className="eyebrow">QUESTIONS</p><h2>Straight answers.</h2><FAQs items={c.faqs} /><JsonLd data={faqSchema(c.faqs)} /></div>
      </section>
      <section className="landing-finance" id="offer-details"><div className="wrap section">
        <div><p className="eyebrow">Roof replacement financing</p><h2>What will a new roof cost?</h2><p>Roof size, pitch, materials and decking repairs affect your price. We’ll explain each item in your estimate. Financing is available through Pure Finance for qualified homeowners.</p><ArrowLink href="/financing">Explore financing options</ArrowLink></div>
        <div className="landing-finance-detail"><span>NEW ROOFS STARTING AT</span><strong>$2,999<sup>*</sup></strong><p>$0 down financing available for qualified homeowners.</p><p className="offer-terms">{c.offer.terms}</p><p className="offer-terms">*$1,000 off applies to retail (non-insurance) roofing projects.</p></div>
      </div></section>
      <section className="areas-section wrap section">
        <div><p className="eyebrow">Service areas</p><h2>Do we serve your neighborhood?</h2><p>Based in Silver Spring. Serving Maryland communities within approximately a one-hour drive of downtown Bethesda.</p><ArrowLink href="/service-areas">Find your service area</ArrowLink></div>
        <div className="area-list">{c.locations.map(l => <Link href={`/service-areas/${l.slug}`} key={l.slug}>{l.title.replace("Roofing & Exterior Services in ", "").replace(", MD", "")}</Link>)}</div>
      </section>
      {/* The business by name and address, so the page and the Google profile point at each other (LOCAL-27).
          A fixed aspect ratio (landing-map in brand-kit.css) reserves the space, so the lazy iframe causes no layout shift. */}
      <section className="wrap section" aria-label="We Roof Homes on Google Maps">
        <iframe className="landing-map" title="We Roof Homes, 14837 Fireside Dr, Silver Spring, MD, on Google Maps" src="https://maps.google.com/maps?q=We+Roof+Homes,+14837+Fireside+Dr,+Silver+Spring,+MD&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      </section>
      <section className="landing-closing"><div className="wrap section"><p className="eyebrow">We Roof Homes · Silver Spring, MD</p><h2>What’s going on with your roof?</h2><p>Tell us what you’re seeing. We’ll take a closer look.</p><div className="landing-actions"><a className="button landing-call" href="#inspection">Get my free inspection <span aria-hidden="true">→</span></a><a className="landing-closing-phone" href={`tel:${business.tel}`}>{business.phone}</a></div></div></section>
    </main>
  );
}

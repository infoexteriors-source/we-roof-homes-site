import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer, JsonLd } from "@/components/Shared";
import { Analytics } from "@/components/Analytics";
import { MobileActions } from "@/components/MobileActions";
import { business, commercialServices, services, siteUrl } from "@/lib/content";
import "./globals.css";
import "./typography.css";
import "./hero-motion.css";
import "./ui-refinements.css";
import "./service-areas.css";
import "./seo-conversion.css";
import "./calculator.css";
import "./header.css";
import "./reviews.css";
import "./brand-kit.css";
export const metadata: Metadata = {
  other: { "business-profile-verification": "eiSEUG5x33gDCr-ScOtyPhv86D-EVlJzSHQjXf9fkWI" },
  metadataBase: new URL(siteUrl),
  title: {
    default: "Silver Spring Roofing Contractor | We Roof Homes",
    template: "%s | We Roof Homes",
  },
  description:
    "Locally owned Silver Spring roofer (MHIC #164924). Roof replacement, repair, siding and gutters across Maryland. Free inspection and written estimate.",
  robots: { index: process.env.SITE_LAUNCH_READY === "true", follow: true },
  applicationName: "We Roof Homes",
  formatDetection: { telephone: true },
  openGraph: {
    siteName: "We Roof Homes",
    type: "website",
    locale: "en_US",
    images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/assets/weroof-logo.png", apple: "/assets/weroof-logo.png" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Header />
        {children}
        <Footer />
        <Analytics />
        <MobileActions />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "RoofingContractor",
                "@id": `${siteUrl}/#business`,
                name: business.name,
                alternateName: business.shortName,
                legalName: business.legalName,
                // The Google Business Profile (CID 15457695933644111948).
                hasMap: "https://www.google.com/maps?cid=15457695933644111948",
                sameAs: ["https://www.google.com/maps?cid=15457695933644111948"],
                url: siteUrl,
                telephone: business.tel,
                email: business.email,
                logo: `${siteUrl}/assets/weroof-logo.png`,
                image: `${siteUrl}/opengraph-image`,
                priceRange: "$$",
                address: {
                  "@type": "PostalAddress",
                  streetAddress: business.address,
                  addressLocality: business.city,
                  addressRegion: "MD",
                  postalCode: business.zip,
                  addressCountry: "US",
                },
                areaServed: [
                  { "@type": "State", name: "Maryland" },
                  { "@type": "Place", name: "Maryland communities within approximately a one-hour drive of downtown Bethesda", description: "Service eligibility is confirmed for the exact property address before scheduling." },
                ],
                hasCredential: {
                  "@type": "EducationalOccupationalCredential",
                  credentialCategory: "license",
                  name: `Maryland Home Improvement Commission license ${business.license.replace("MHIC ", "")}`,
                  recognizedBy: { "@type": "GovernmentOrganization", name: "Maryland Home Improvement Commission" },
                },
                knowsAbout: ["Roof replacement", "Roof repair", "Roof inspection", "Storm damage roofing", "Siding", "Gutters", "Commercial roofing"],
                hasOfferCatalog: {
                  "@type": "OfferCatalog",
                  name: "Roofing and exterior services",
                  itemListElement: [...services, ...commercialServices].map((s) => ({
                    "@type": "Offer",
                    itemOffered: { "@type": "Service", name: s.title, url: `${siteUrl}/${commercialServices.includes(s) ? "commercial-roofing" : "services"}/${s.slug}` },
                  })),
                },
              },
              {
                "@type": "WebSite",
                "@id": `${siteUrl}/#website`,
                name: "We Roof Homes",
                url: siteUrl,
                publisher: { "@id": `${siteUrl}/#business` },
                inLanguage: "en-US",
              },
            ],
          }}
        />
      </body>
    </html>
  );
}

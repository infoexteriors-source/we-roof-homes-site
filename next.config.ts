import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  // Tegora: always render title/description/canonical inside <head>. By default
  // metadata is streamed into <body> for everyone except a short bot list that
  // excludes Googlebot and every AI crawler; Google ignores a canonical outside
  // <head>, and crawlers that don't run JavaScript never see it hoisted.
  htmlLimitedBots: /.*/,
  allowedDevOrigins: ["127.0.0.1"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "static.wixstatic.com" },
      { protocol: "https", hostname: "cdn.sanity.io" },
    ],
  },
  outputFileTracingIncludes: { "/api/calculator-leads": ["./public/assets/weroof-logo.png"] },
  async redirects() {
    return [
      { source: "/about-us", destination: "/about", permanent: true },
      { source: "/our-services", destination: "/services", permanent: true },
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/copy-of-contact-us", destination: "/terms", permanent: true },
      // Eric's dedicated insurance page replaces the thinner service page (2026-10-28).
      { source: "/services/insurance-assistance", destination: "/insurance-claims", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
export default config;

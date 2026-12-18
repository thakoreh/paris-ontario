import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // The dev badge overlaps the mobile tab bar in e2e (dev server only).
  devIndicators: false,
  // Keep descriptions in <head> for HTML-only SEO checks, including Lighthouse.
  htmlLimitedBots: /.*/,
  outputFileTracingRoot: process.cwd(),
  async redirects() {
    // Explicit 301s meet the legacy URL contract (permanent: true uses 308).
    return [
      { source: "/today", destination: "/", statusCode: 301 },
      { source: "/app", destination: "/", statusCode: 301 },
      { source: "/map", destination: "/explore", statusCode: 301 },
      { source: "/app/feed", destination: "/explore", statusCode: 301 },
      // Visitor aliases: Search Console reported 27 not-found URLs (Dec 2026);
      // these send the plausible legacy and guessed paths a visitor or an old
      // link would use to the page that answers them now.
      { source: "/home", destination: "/", statusCode: 301 },
      { source: "/notices", destination: "/", statusCode: 301 },
      { source: "/news", destination: "/", statusCode: 301 },
      { source: "/updates", destination: "/", statusCode: 301 },
      { source: "/visit", destination: "/explore/visiting", statusCode: 301 },
      { source: "/visiting", destination: "/explore/visiting", statusCode: 301 },
      { source: "/things-to-do", destination: "/explore/visiting", statusCode: 301 },
      { source: "/tourism", destination: "/explore", statusCode: 301 },
      { source: "/downtown", destination: "/explore", statusCode: 301 },
      { source: "/dining", destination: "/explore/places", statusCode: 301 },
      { source: "/eat", destination: "/explore/places", statusCode: 301 },
      { source: "/explore/food", destination: "/explore/places", statusCode: 301 },
      { source: "/explore/dining", destination: "/explore/places", statusCode: 301 },
      { source: "/paris", destination: "/paris-ontario", statusCode: 301 },
      { source: "/guide", destination: "/paris-ontario", statusCode: 301 },
      { source: "/events/weekend", destination: "/events?when=weekend", statusCode: 301 },
      { source: "/skating", destination: "/events", statusCode: 301 },
      { source: "/winter", destination: "/events", statusCode: 301 },
    ];
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default config;

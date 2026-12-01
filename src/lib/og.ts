/** Shared OpenGraph fields. A page's own `openGraph` replaces the root one wholesale, so spread this into each. */
export const OG_BASE: { siteName: string; type: "website"; locale: string; images: string[] } = {
  siteName: "The Full Record",
  type: "website",
  locale: "en_US",
  // Root app/opengraph-image.tsx is served at this path (no hash suffix at the app root).
  images: ["/opengraph-image"],
};

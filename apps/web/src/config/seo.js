const DEFAULT_PRODUCTION_URL = "https://ai-support-rose.vercel.app";

export function getSiteUrl() {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (!raw || raw.includes("localhost") || raw.includes("127.0.0.1")) {
    return DEFAULT_PRODUCTION_URL;
  }
  return raw.replace(/\/+$/, "");
}

export const SITE_CONFIG = {
  name: "Risho",
  titleDefault:
    "Risho — Automated AI Customer Support for Travel, Salons & E-commerce",
  description:
    "Automated AI customer support SaaS for travel agencies, salons, e-commerce stores, and service teams. Upload documents for RAG Q&A, embed a website chat widget, and hand off to live human agents.",
  keywords: [
    "AI customer support",
    "automated customer support system",
    "AI chatbot for travel agency",
    "AI customer support for salon",
    "e-commerce AI support widget",
    "embeddable AI chat widget",
    "knowledge base RAG chatbot",
    "live agent handoff",
    "support ticket automation",
    "Risho",
  ],
  locale: "en_US",
  ogImagePath: "/og-image.png",
  ogImageWidth: 1200,
  ogImageHeight: 630,
};

export function normalizePath(path = "/") {
  if (!path || path === "/") return "/";
  const clean = path.startsWith("/") ? path : `/${path}`;
  return clean.replace(/\/+$/, "") || "/";
}

export function getAbsoluteUrl(path = "/") {
  const base = getSiteUrl();
  const normalized = normalizePath(path);
  return normalized === "/" ? base : `${base}${normalized}`;
}

export function buildRootMetadata() {
  const siteUrl = getSiteUrl();
  const ogImageUrl = getAbsoluteUrl(SITE_CONFIG.ogImagePath);

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: SITE_CONFIG.titleDefault,
      template: "%s | Risho",
    },
    description: SITE_CONFIG.description,
    applicationName: SITE_CONFIG.name,
    keywords: SITE_CONFIG.keywords,
    authors: [{ name: SITE_CONFIG.name }],
    creator: SITE_CONFIG.name,
    publisher: SITE_CONFIG.name,
    alternates: {
      canonical: "/",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icon.png", type: "image/png", sizes: "32x32" },
      ],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    },
    openGraph: {
      type: "website",
      locale: SITE_CONFIG.locale,
      url: siteUrl,
      siteName: SITE_CONFIG.name,
      title: SITE_CONFIG.titleDefault,
      description: SITE_CONFIG.description,
      images: [
        {
          url: ogImageUrl,
          width: SITE_CONFIG.ogImageWidth,
          height: SITE_CONFIG.ogImageHeight,
          alt: "Risho — AI Customer Support Platform",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: SITE_CONFIG.titleDefault,
      description: SITE_CONFIG.description,
      images: [ogImageUrl],
    },
  };
}

export function buildPageMetadata({
  title,
  description = SITE_CONFIG.description,
  path = "/",
  noIndex = false,
  keywords,
} = {}) {
  const canonicalPath = normalizePath(path);
  const pageUrl = getAbsoluteUrl(canonicalPath);
  const ogImageUrl = getAbsoluteUrl(SITE_CONFIG.ogImagePath);
  const fullTitle = title ? `${title} | Risho` : SITE_CONFIG.titleDefault;

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: noIndex ? undefined : { canonical: canonicalPath },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
          },
        }
      : {
          index: true,
          follow: true,
        },
    openGraph: noIndex
      ? undefined
      : {
          type: "website",
          locale: SITE_CONFIG.locale,
          url: pageUrl,
          siteName: SITE_CONFIG.name,
          title: fullTitle,
          description,
          images: [
            {
              url: ogImageUrl,
              width: SITE_CONFIG.ogImageWidth,
              height: SITE_CONFIG.ogImageHeight,
              alt: "Risho — AI Customer Support Platform",
            },
          ],
        },
    twitter: noIndex
      ? undefined
      : {
          card: "summary_large_image",
          title: fullTitle,
          description,
          images: [ogImageUrl],
        },
  };
}

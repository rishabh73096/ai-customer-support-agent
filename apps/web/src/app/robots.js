import { getAbsoluteUrl } from "@/config/seo";

const PUBLIC_ALLOW = ["/", "/about", "/privacy", "/terms", "/llms.txt"];
const PRIVATE_DISALLOW = [
  "/admin",
  "/admin/",
  "/login",
  "/register",
  "/knowledge",
  "/settings",
  "/api/",
];

export default function robots() {
  return {
    rules: [
      // Traditional search engines & AI search/retrieval bots: allow public pages, block private routes
      {
        userAgent: [
          "*",
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "PerplexityBot",
          "ChatGPT-User",
        ],
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
      // AI model training crawlers: opt out of training ingestion
      {
        userAgent: ["GPTBot", "CCBot", "Google-Extended", "Bytespider"],
        disallow: "/",
      },
    ],
    sitemap: getAbsoluteUrl("/sitemap.xml"),
  };
}

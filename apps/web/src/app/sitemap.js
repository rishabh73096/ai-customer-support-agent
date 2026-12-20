import { getAbsoluteUrl } from "@/config/seo";

export default function sitemap() {
  const lastModified = new Date("2026-12-20T00:00:00.000Z");

  return [
    {
      url: getAbsoluteUrl("/"),
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: getAbsoluteUrl("/about"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: getAbsoluteUrl("/privacy"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: getAbsoluteUrl("/terms"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];
}

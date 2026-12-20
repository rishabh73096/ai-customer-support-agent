import { getAbsoluteUrl, getSiteUrl, SITE_CONFIG } from "@/config/seo";

export async function GET() {
  const siteUrl = getSiteUrl();
  const body = `# ${SITE_CONFIG.name}

> ${SITE_CONFIG.description}

## Overview
- Product: ${SITE_CONFIG.titleDefault}
- Website: ${siteUrl}
- Primary Capabilities:
  - Real-time streaming AI customer support conversations
  - Knowledge Base search (RAG) over uploaded PDF, TXT, and Markdown documents
  - Order shipping status and tracking lookups
  - Return and refund policy inquiries
  - Automated support ticket creation and escalation

## Public Pages
- [Home](${getAbsoluteUrl("/")}): Customer support entry and workspace
- [About](${getAbsoluteUrl("/about")}): Product overview, capabilities, and frequently asked questions
- [Privacy Policy](${getAbsoluteUrl("/privacy")}): Data collection, storage, and security practices
- [Terms of Service](${getAbsoluteUrl("/terms")}): Terms governing service usage

## Authentication & Access Boundaries
- Customer chat, document knowledge base management, support tickets, and administrative operations require authenticated user accounts.
- Private application routes and backend APIs are not publicly accessible to anonymous crawlers or agents.
`;

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

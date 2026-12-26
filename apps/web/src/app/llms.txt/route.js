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
  - Embeddable website chat widget (<script>) per workspace
  - Live human agent handoff and inbox takeover
  - Automated support ticket creation, prioritization, and tracking
  - Multi-tier SaaS plans (Free, Starter, Pro) with team seat management

## Industry Use Cases
- Travel Agencies: Tour itineraries, visa checklists, and cancellation policy Q&A.
- Salons & Wellness Studios: Service menus, pricing, branch hours, and care guides.
- E-commerce & SaaS Teams: Shipping, returns, product guides, and support ticket escalation.

## Frequently Asked Questions
- Q: Who is Risho built for?
  A: Travel agencies, salons, e-commerce stores, and SaaS teams that want automated 24/7 customer support grounded in their own documents with human agent handoff.
- Q: How do businesses add Risho to their website?
  A: Every registered user gets a unique widget public key and copy-paste <script> tag in Workspace Settings.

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

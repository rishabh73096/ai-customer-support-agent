import { getAbsoluteUrl, getSiteUrl, SITE_CONFIG } from "@/config/seo";

function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default function StructuredData() {
  const siteUrl = getSiteUrl();
  const logoUrl = getAbsoluteUrl("/apple-icon.png");

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: SITE_CONFIG.name,
        url: siteUrl,
        logo: logoUrl,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: SITE_CONFIG.name,
        url: siteUrl,
        description: SITE_CONFIG.description,
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${siteUrl}/#software`,
        name: SITE_CONFIG.name,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: siteUrl,
        description: SITE_CONFIG.description,
        featureList: [
          "Document-grounded Knowledge Base Q&A (PDF, TXT, Markdown RAG)",
          "Embeddable website chat widget script",
          "Live human agent handoff and inbox",
          "Support ticket creation and tracking",
          "Team seat management and workspace plans",
        ],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR",
        },
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${siteUrl}/#faq`,
        mainEntity: [
          {
            "@type": "Question",
            name: "What is Risho?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Risho is an automated AI customer support SaaS platform with document-grounded Knowledge Base Q&A (RAG), an embeddable website chat widget, support ticket creation, and live human agent handoff.",
            },
          },
          {
            "@type": "Question",
            name: "Can travel agencies, salons, and e-commerce stores use Risho?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. Any service or commerce business can upload its own PDF, TXT, or Markdown policies, menus, or itineraries, embed the Risho chat widget on its website, and answer customer questions 24/7.",
            },
          },
          {
            "@type": "Question",
            name: "Does Risho support live human agent handoff?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. Customers and widget visitors can click Talk to human to escalate a conversation so a human support agent can reply live from the dashboard.",
            },
          },
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(graph) }}
    />
  );
}

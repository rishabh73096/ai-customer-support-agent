import Link from "next/link";
import { RishoMarkIcon, ArrowRightIcon } from "@/components/ui/Icons";
import { buildPageMetadata, getAbsoluteUrl } from "@/config/seo";

export const metadata = buildPageMetadata({
  title: "About Risho — AI Customer Support Platform",
  description:
    "Learn what Risho is, how it automates customer support with streaming AI, grounded knowledge base retrieval, order status tools, and support ticket management.",
  path: "/about",
});

const CAPABILITIES = [
  {
    title: "Real-Time Conversational AI",
    detail:
      "Streams context-aware customer support responses over Server-Sent Events (SSE) while preserving conversation history per authenticated user.",
  },
  {
    title: "Knowledge Base Search (RAG)",
    detail:
      "Extracts and chunks uploaded PDF, TXT, and Markdown documents into vector embeddings for grounded, source-cited answers.",
  },
  {
    title: "Order Status & Policy Tools",
    detail:
      "Executes schema-validated backend tools to look up order shipping statuses, tracking numbers, and return/refund policy details.",
  },
  {
    title: "Support Ticket Creation",
    detail:
      "Logs and escalates customer issues into structured support tickets with status tracking, priority levels, and idempotent tool execution.",
  },
  {
    title: "Operations & Admin Console",
    detail:
      "Role-based workspace for admins and support agents to manage users, conversations, tickets, orders, knowledge documents, and AI usage.",
  },
];

const FAQS = [
  {
    question: "What is Risho?",
    answer:
      "Risho is an AI Customer Support Platform designed to help teams automate customer inquiries, look up order statuses, answer questions from uploaded documents, and create support tickets in one workspace.",
  },
  {
    question: "How is Risho different from a basic scripted chatbot?",
    answer:
      "Unlike static rule-based chatbots, Risho combines streaming language model responses with backend-validated function calling (for order lookups, refund policies, and ticket creation) and retrieval-augmented generation (RAG) grounded in your uploaded documents.",
  },
  {
    question: "What file formats does the Risho Knowledge Base support?",
    answer:
      "Authenticated users can upload PDF, plain text (.txt), and Markdown (.md) documents up to 5 MB for chunking, embedding, and document-scoped Q&A.",
  },
  {
    question: "Does Risho require an account to start a support conversation?",
    answer:
      "Yes. Customer conversations, uploaded knowledge documents, and support tickets are isolated per authenticated account using JWT access tokens and httpOnly refresh cookies.",
  },
  {
    question: "How does Risho handle questions outside customer support?",
    answer:
      "Risho is scoped to customer support inquiries and uploaded knowledge base documents. Out-of-scope requests receive a structured refusal outlining supported customer support actions.",
  },
];

function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: getAbsoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "About",
            item: getAbsoluteUrl("/about"),
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-dvh bg-[#F6F7FB] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <header className="flex h-12 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 dark:border-[#1E293B] dark:bg-[#0F1422] sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
            <RishoMarkIcon className="h-3.5 w-3.5" />
          </span>
          <span className="text-[13px] font-semibold">Risho</span>
        </Link>
        <nav aria-label="Header navigation" className="flex items-center gap-4 text-xs">
          <Link
            href="/"
            className="text-[#4B5563] hover:text-[#111827] dark:text-[#94A3B8] dark:hover:text-white"
          >
            Home
          </Link>
          <Link
            href="/login"
            className="font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
          >
            Sign in
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-[#111827] dark:text-white">About</span>
        </nav>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#111827] dark:text-white sm:text-3xl">
          About Risho — AI Customer Support Platform
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#374151] dark:text-[#CBD5E1]">
          Risho is an AI-powered customer support platform built to automate
          routine support conversations, answer questions directly from company
          documents, check order shipping statuses, and escalate unresolved
          issues into tracked support tickets.
        </p>

        <section className="mt-8">
          <h2 className="text-base font-semibold text-[#111827] dark:text-white">
            Who Risho Is Built For
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-[#374151] dark:text-[#CBD5E1]">
            Risho is designed for customer support teams, online businesses, and
            operations staff who want fast, consistent first-line support
            responses paired with structured human escalation and administrative
            oversight.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-base font-semibold text-[#111827] dark:text-white">
            Core Capabilities
          </h2>
          <div className="mt-3 divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] bg-white dark:divide-[#1E293B] dark:border-[#1E293B] dark:bg-[#0F1422]">
            {CAPABILITIES.map((cap) => (
              <div key={cap.title} className="p-4">
                <h3 className="text-[13px] font-semibold text-[#111827] dark:text-white">
                  {cap.title}
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
                  {cap.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-base font-semibold text-[#111827] dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="mt-3 space-y-4">
            {FAQS.map((faq) => (
              <article
                key={faq.question}
                className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#0F1422]"
              >
                <h3 className="text-[13px] font-semibold text-[#111827] dark:text-white">
                  {faq.question}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
                  {faq.answer}
                </p>
              </article>
            ))}
          </div>
        </section>

        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-6 dark:border-[#1E293B]">
          <Link
            href="/register"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#2563EB] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8]"
          >
            <span>Create Support Account</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/privacy"
            className="text-xs font-medium text-[#4B5563] hover:underline dark:text-[#94A3B8]"
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            className="text-xs font-medium text-[#4B5563] hover:underline dark:text-[#94A3B8]"
          >
            Terms of Service
          </Link>
        </div>
      </main>
    </div>
  );
}

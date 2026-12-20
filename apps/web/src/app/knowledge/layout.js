import { buildPageMetadata } from "@/config/seo";

export const metadata = buildPageMetadata({
  title: "Knowledge Base",
  description: "Manage uploaded knowledge base documents for Risho AI support.",
  path: "/knowledge",
  noIndex: true,
});

export default function KnowledgeLayout({ children }) {
  return children;
}

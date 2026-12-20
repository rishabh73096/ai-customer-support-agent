import ChatLayout from "@/components/layout/ChatLayout";
import { buildPageMetadata, SITE_CONFIG } from "@/config/seo";

export const metadata = buildPageMetadata({
  title: "AI Customer Support Platform",
  description: SITE_CONFIG.description,
  path: "/",
});

export default function Home() {
  return <ChatLayout />;
}

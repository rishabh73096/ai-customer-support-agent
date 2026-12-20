import { buildPageMetadata } from "@/config/seo";

export const metadata = buildPageMetadata({
  title: "Admin Dashboard",
  description: "Risho internal support operations and administration console.",
  path: "/admin",
  noIndex: true,
});

export default function AdminLayout({ children }) {
  return children;
}

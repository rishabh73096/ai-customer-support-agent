import { buildPageMetadata } from "@/config/seo";

export const metadata = buildPageMetadata({
  title: "Create Account",
  description: "Create a Risho customer support workspace account.",
  path: "/register",
  noIndex: true,
});

export default function RegisterLayout({ children }) {
  return children;
}

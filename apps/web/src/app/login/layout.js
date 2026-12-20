import { buildPageMetadata } from "@/config/seo";

export const metadata = buildPageMetadata({
  title: "Sign In",
  description: "Sign in to your Risho AI customer support workspace.",
  path: "/login",
  noIndex: true,
});

export default function LoginLayout({ children }) {
  return children;
}

import { buildPageMetadata } from "@/config/seo";

export const metadata = buildPageMetadata({
  title: "Settings",
  description: "Manage your Risho account and workspace preferences.",
  path: "/settings",
  noIndex: true,
});

export default function SettingsLayout({ children }) {
  return children;
}

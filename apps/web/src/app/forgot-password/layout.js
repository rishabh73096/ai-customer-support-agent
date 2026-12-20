import { buildPageMetadata } from "@/config/seo";

export const metadata = buildPageMetadata({
  title: "Reset Password",
  description: "Reset your Risho account password using your verification OTP.",
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordLayout({ children }) {
  return children;
}

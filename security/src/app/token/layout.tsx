import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple Token Generator - Security Toolkit",
  description: "Token Generator - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="token">
    <body>{children}</body>
  </html>;
}

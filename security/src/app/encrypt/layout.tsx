import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple Encrypt & Decrypt - Security Toolkit",
  description: "Encrypt & Decrypt - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="encrypt">
    <body>{children}</body>
  </html>;
}

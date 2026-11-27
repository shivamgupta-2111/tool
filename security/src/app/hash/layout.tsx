import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple Hash Text - Security Toolkit",
  description: "Hash Text - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="hash" >
    <body>{children}</body>
  </html>;
}

import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple UUID Generator - Security Toolkit",
  description: "UUID Generator - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="uuid" >
    <body>{children}</body>
  </html>;
}

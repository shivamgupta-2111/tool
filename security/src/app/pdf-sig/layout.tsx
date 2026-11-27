import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple PDF Signature Checker - Security Toolkit",
  description: "PDF Signature Checker - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="pdf-sig" >
    <body>{children}</body>
  </html>;
}

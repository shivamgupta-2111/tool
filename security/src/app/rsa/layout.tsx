import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple RSA Key Pair - Security Toolkit",
  description: "RSA Key Pair - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="rsa" >
    <body>{children}</body>
  </html>;
}

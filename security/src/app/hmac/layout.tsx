import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple HMAC Generator - Security Toolkit",
  description: "HMAC Generator - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="hmac" >
    <body>{children}</body>
  </html>;
}

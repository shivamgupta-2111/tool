import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Apple Add Watermark - Security Toolkit",
  description: "Add Watermark - part of the Apple Security Toolkit.",
};
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-tool="watermark" >
    <body>{children}</body>
  </html>;
}

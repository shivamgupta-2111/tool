// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pulls from Docker Compose environment declaration
  basePath: process.env.BASE_PATH || '',
  // Expose the base path to browser code so links and API calls follow it
  env: { NEXT_PUBLIC_BASE_PATH: process.env.BASE_PATH || '' },
  output: 'standalone', // Essential for Stage 3 runner optimization
  reactCompiler: true,

  serverExternalPackages: ['tesseract.js', 'pdf2json', 'mammoth', 'pdfkit', 'pdf-parse'],
  outputFileTracingIncludes: {
    '/api/**/*': ['./node_modules/**/*.wasm', './node_modules/**/*.proto']
  }
};

export default nextConfig;
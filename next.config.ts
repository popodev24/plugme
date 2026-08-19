import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['@google/genai', 'pdf-parse', '@napi-rs/canvas'],
  outputFileTracingIncludes: {
    '/api/cv/upload': [
      './node_modules/pdf-parse/**/*',
      './node_modules/pdfjs-dist/**/*',
      './node_modules/@napi-rs/canvas/**/*',
      './node_modules/@napi-rs/canvas-linux-x64-gnu/**/*',
    ],
  },
  devIndicators: false,
};

export default nextConfig;
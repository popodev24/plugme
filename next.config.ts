import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */

  serverExternalPackages: ['@google/genai', 'pdf-parse'],
  devIndicators: false,
};

export default nextConfig;
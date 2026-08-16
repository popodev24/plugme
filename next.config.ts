import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */

  serverExternalPackages: ['@google/genai', 'pdf-parse'],
};

export default nextConfig;
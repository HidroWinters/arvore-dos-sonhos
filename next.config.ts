import type { NextConfig } from 'next';
const config: NextConfig = {
  distDir: process.env.VERCEL || process.env.NETLIFY ? '.next' : process.env.ARVORE_BUILD_DIR || '.next',
  poweredByHeader: false,
  devIndicators: false,
  experimental: { cpus: 1, workerThreads: true },
};
export default config;


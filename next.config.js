/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: { unoptimized: true },
  experimental: {
    cpus: 1,
    workerThreads: false,
    webpackBuildWorker: false,
    forceSwcTransforms: false,
  },
};

module.exports = nextConfig;

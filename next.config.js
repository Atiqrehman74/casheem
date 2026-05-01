/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Required so wagmi/RainbowKit dependencies don't choke the build
  webpack: (config) => {
    config.externals.push('pino-pretty', 'lokijs', 'encoding');
    return config;
  },
  // Skip Prisma binary engines when tracing for serverless deployment
  outputFileTracingIncludes: {
    '/api/**/*': ['./node_modules/.prisma/client/**/*'],
  },
};

module.exports = nextConfig;

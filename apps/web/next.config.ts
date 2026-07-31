import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /**
   * Workspace packages are consumed as TypeScript source ("just-in-time" packages),
   * so there is no build step, no `dist/`, and no stale artifact to debug — Next
   * compiles them alongside the app.
   */
  transpilePackages: ['@calator/ui', '@calator/sdk', '@calator/schemas'],

  images: {
    /* Seed data points at picsum for stay photography; a local gradient component
       covers the offline case. No Booking.com assets, ever. */
    remotePatterns: [{ protocol: 'https', hostname: 'picsum.photos' }],
  },

  typedRoutes: true,
};

export default nextConfig;

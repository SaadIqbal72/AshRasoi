import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Lets a phone on the same Wi-Fi open the dev site (for testing table QR codes).
  allowedDevOrigins: ['192.168.*.*'],
  images: {
    // Supabase Storage images will be allowed here once the project is connected.
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co' }],
  },
};

export default nextConfig;

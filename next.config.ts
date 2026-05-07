import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Add the 'images' configuration block here
  images: {
    // 'remotePatterns' is the modern, secure way to define trusted image sources.
    remotePatterns: [
      {
        protocol: 'https', // The protocol of the URL (https)
        hostname: 'firebasestorage.googleapis.com', // The exact hostname you want to allow
        port: '', // The port (usually empty for standard https)
        pathname: '/**', // This allows any image path on this hostname
      },
    ],
  },
};

export default nextConfig;
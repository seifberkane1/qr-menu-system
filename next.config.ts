import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    domains: ['res.cloudinary.com'], // Allow Cloudinary images
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '3mb', // Limit body size for file uploads
    },
  },
};

export default nextConfig;

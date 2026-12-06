import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ['next-mdx-remote'],
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  async redirects() {
    return [
      {
        source: '/bloq/before-you-buy-a-kvm-check-the-monitors',
        destination: '/bloq/monitors-as-kvm',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

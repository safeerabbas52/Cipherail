/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
    optimizePackageImports: ["lucide-react", "@xyflow/react"],
  },
  // Hides the floating Next.js dev badge in the bottom-left corner.
  devIndicators: false,
};

export default nextConfig;

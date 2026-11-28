import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse"],
  outputFileTracingIncludes: { "/api/analyze": ["./public/samples/**"] },
};

export default nextConfig;

import type { NextConfig } from "next";
const config: NextConfig = {
  basePath: "/VISTARAX-2K26-",
  output: "export",
  trailingSlash: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  experimental: { cpus: 2 }
};
export default config;

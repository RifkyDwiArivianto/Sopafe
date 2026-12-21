import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

const nextConfig = (phase) => ({
  reactStrictMode: true,
  /* lencana "N" mode dev menutupi avatar di sidebar saat review desain; build produksi memang tidak menampilkannya */
  devIndicators: false,
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
});

export default nextConfig;

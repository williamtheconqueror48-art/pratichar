/** @type {import('next').NextConfig} */
// Fully static export: baked JSON + plain files, no database.
const nextConfig = { output: 'export', trailingSlash: true };
export default nextConfig;

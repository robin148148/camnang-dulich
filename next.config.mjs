/** @type {import('next').NextConfig} */
const isGithubPages = process.env.GITHUB_PAGES === 'true';

const nextConfig = {
  reactStrictMode: true,
  output: 'export',
  basePath: isGithubPages ? '/camnang-dulich' : '',
  assetPrefix: isGithubPages ? '/camnang-dulich/' : '',
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

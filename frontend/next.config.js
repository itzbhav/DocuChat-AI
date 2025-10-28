/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  async rewrites() {
    // Debug: Log backend URL during build
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://backend:8000'
    console.log('🔧 Backend URL configured:', backendUrl)

    return [
      {
        source: '/api/:path*',
        // Railway: Use NEXT_PUBLIC_BACKEND_URL environment variable
        // Docker: Use backend:8000
        // Local dev: Use localhost:8000
        destination: process.env.NEXT_PUBLIC_BACKEND_URL
          ? `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/:path*`
          : process.env.NEXT_PUBLIC_API_URL || 'http://backend:8000/api/:path*',
      },
    ]
  },
  // Configure output for Railway
  output: 'standalone',
}

module.exports = nextConfig

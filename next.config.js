/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // Old routes from v1 (dashboard, forced login) point to their new homes.
    return [
      { source: "/dashboard", destination: "/", permanent: true },
      { source: "/workout-generator", destination: "/", permanent: true },
      { source: "/workout/active", destination: "/session", permanent: true },
      { source: "/history", destination: "/log", permanent: true },
      { source: "/favorites", destination: "/log", permanent: true },
      { source: "/profile", destination: "/me", permanent: true },
      { source: "/account", destination: "/me", permanent: true },
      { source: "/login", destination: "/me", permanent: true },
      { source: "/signup", destination: "/me", permanent: true },
    ];
  },
};

module.exports = nextConfig;

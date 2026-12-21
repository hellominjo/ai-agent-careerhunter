import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    reactStrictMode: false,
    async rewrites() {
       return [
          {
            source: "/blueprint",
            destination: "/blueprint.html",
          },
          {
            source: "/prototype",
            destination: "/prototype.html",
          },
          {
            source: "/login",
            destination: "/auth/login",
          },
          {
            source: "/signup",
            destination: "/auth/signup",
          },
          {
            source: "/forgot-password",
            destination: "/auth/forgot-password",
          },
          {
            source: "/mypage",
            destination: "/member/mypage",
          },
          {
            source: "/profile",
            destination: "/member/profile",
          },
          {
            source: "/saved-jobs",
            destination: "/member/saved-jobs",
          },
          {
            source: "/history",
            destination: "/member/history",
          },
    ];
  },
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

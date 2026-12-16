import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // เว็บนี้ไม่มี backend (ข้อสอบอ่านจาก JSON ตอน build, คะแนนเก็บใน localStorage)
  // จึง export เป็นไฟล์ static ในโฟลเดอร์ out/ เพื่อ deploy ฟรีบน Cloudflare
  // (static export ยังไม่รองรับ cacheComponents / partialPrefetching จึงไม่เปิดใช้)
  output: "export",
  // ได้ exam/index.html แทน exam.html — เปิดได้กับ static host ทุกแบบ
  trailingSlash: true,
  images: { unoptimized: true },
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

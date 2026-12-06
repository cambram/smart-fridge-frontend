import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        // SSE through the dev proxy: send headers right away, and end the response when the backend dies.
        configure: (proxy) => {
          // Backend down: drop the socket instead of answering 500, which would stop EventSource retrying.
          proxy.on("error", (_, req) => req.socket.destroy());
          proxy.on("proxyRes", (proxyRes, _, res) => {
            for (const [k, v] of Object.entries(proxyRes.headers)) if (v !== undefined) res.setHeader(k, v);
            res.flushHeaders();
            proxyRes.on("close", () => res.end()); // propagate a dead backend so EventSource sees the drop
          });
        },
      },
    },
  },
});

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        // Send SSE headers right away; otherwise the dev proxy holds them until the first event.
        configure: (proxy) =>
          proxy.on("proxyRes", (proxyRes, _, res) => {
            for (const [k, v] of Object.entries(proxyRes.headers)) if (v !== undefined) res.setHeader(k, v);
            res.flushHeaders();
          }),
      },
    },
  },
});

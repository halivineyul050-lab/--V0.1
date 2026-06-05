import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ mode }) => {
  return {
    base: "./",
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      host: "0.0.0.0",
      port: 5173,
      hmr: false,
      allowedHosts: ["studio.fun.tv"],
      watch: {
        ignored: [
          "**/.npm-cache/**",
          "**/.git/**",
          "**/dist/**",
        ],
      },
      proxy: {
        "/api": {
          target: "http://localhost:3001",
          changeOrigin: true,
        },
      },
    },
    preview: {
      allowedHosts: ["studio.fun.tv"],
    },
  };
});

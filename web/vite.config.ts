import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  server: {
    port: 3000,
    host: "0.0.0.0",
    fs: { allow: [".."] },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@design": path.resolve(__dirname, "../design"),
      "@models": path.resolve(__dirname, "../models"),
      // The runtime's wasm is not in the package exports; bundle it so scans work offline.
      "@ort-dist": path.resolve(__dirname, "node_modules/onnxruntime-web/dist"),
    },
  },
});

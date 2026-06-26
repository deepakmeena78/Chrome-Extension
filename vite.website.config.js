import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  base: "./",
  root: "website",
  publicDir: resolve(__dirname, "public"),
  build: {
    outDir: resolve(__dirname, "website-dist"),
    emptyOutDir: true,
  },
});

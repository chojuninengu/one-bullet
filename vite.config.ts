import { defineConfig } from "vite";

// Minimal Vite setup: the game shell is index.html at the repo root and the
// client entry is src/client/main.ts. Author / Decider: Ju-Nine.
export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    host: true,
  },
});

import { defineConfig } from "vite";

// Client build wires the game shell (index.html) and src/client into the
// Devvit webview directory that devvit.json points at (post.dir = dist/client).
// The server is bundled separately by esbuild into dist/server. Author: Ju-Nine.
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist/client",
    emptyOutDir: true,
  },
  server: {
    host: true,
    // In Devvit playtest the webview calls /api/*; locally those 404, and the
    // client degrades to offline scoring, so no proxy is required.
  },
});

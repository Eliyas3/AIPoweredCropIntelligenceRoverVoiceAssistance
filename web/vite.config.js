import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const out = resolve(import.meta.dirname, "../frontend");
const server = "http://localhost:8000";

// The Python server already serves frontend/ at "/" and "/static/".
// Building there means that backend/ and Dockerfile do not change.
const cleanUi = { name: "clean-ui", apply: "build", buildStart: () => rmSync(resolve(out, "ui"), { recursive: true, force: true }) };

export default defineConfig(({ command }) => ({
  base: command === "build" ? "/static/" : "/",
  plugins: [react(), cleanUi],
  build: { outDir: out, emptyOutDir: false, assetsDir: "ui" },
  server: {
    port: 3000,
    proxy: {
      ...Object.fromEntries(["/health", "/models", "/predict", "/latest", "/history", "/validate", "/samples"].map((p) => [p, server])),
      "/api": { target: server, ws: true },
    },
  },
}));

import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// The client build. Express serves it (src/server/main.ts): through Vite's middleware in dev, from dist/ in production.
export default defineConfig({
  plugins: [tailwindcss(), react()],
  build: { outDir: "dist" },
});

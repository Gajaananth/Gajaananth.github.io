import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 750,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "three-core",
              test: /node_modules[\\/]three[\\/](build|src)[\\/]/,
              priority: 25,
            },
            {
              name: "three-postfx",
              test: /node_modules[\\/](postprocessing|@react-three[\\/]postprocessing)/,
              priority: 22,
            },
            {
              name: "r3f-drei",
              test: /node_modules[\\/](@react-three|three-stdlib|three[\\/]examples)/,
              priority: 15,
            },
            {
              name: "motion-mail",
              test: /node_modules[\\/](gsap|@emailjs)/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});

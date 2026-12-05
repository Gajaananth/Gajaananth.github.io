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
              test: /node_modules[\\/]three/,
              priority: 20,
            },
            {
              name: "r3f-drei",
              test: /node_modules[\\/]@react-three/,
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

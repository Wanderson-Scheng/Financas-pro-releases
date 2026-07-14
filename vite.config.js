import { defineConfig } from "vite";
import obfuscateChunks from "vite-plugin-electron-obfuscator";

export default defineConfig({
  root: ".",

  build: {
    outDir: "www",
    sourcemap: false,
    minify: "terser",

    rollupOptions: {
      input: {
        main: "index.html",
      },
    },
  },

  plugins: [
    obfuscateChunks({
      compact: true,

      // Recomendado manter desativado para aplicações móveis
      selfDefending: false,
      controlFlowFlattening: false,
      deadCodeInjection: false,
      debugProtection: false,
      debugProtectionInterval: false,

      splitStrings: false,
      stringArray: true,
      stringArrayEncoding: ["rc4"],
    }),
  ],
});
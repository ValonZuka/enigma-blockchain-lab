import { copyFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "cert");
const destination = resolve(root, "public", "cert");
const files = [
  "enigma-generator.html",
  "WhatsApp_Image_2026-11-24_at_5.36.34_AM-removebg-preview-removebg-preview.png",
  "enigma-logo.png",
  "favicon.ico",
  "signature (1).png",
];

await mkdir(destination, { recursive: true });
await Promise.all(files.map((file) => copyFile(resolve(source, file), resolve(destination, file))));
await build({
  configFile: false,
  base: "./",
  publicDir: false,
  build: {
    lib: {
      entry: resolve(root, "scripts", "cert-qrcode-entry.js"),
      name: "EnigmaQRCode",
      formats: ["iife"],
      fileName: "qrcode",
    },
    outDir: destination,
    emptyOutDir: false,
  },
});

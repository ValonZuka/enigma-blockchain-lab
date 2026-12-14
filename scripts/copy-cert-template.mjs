import { copyFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "cert");
const destination = resolve(root, "public", "cert");
const brandAssets = resolve(root, "src", "components", "main");
const files = [
  "enigma-generator.html",
  "WhatsApp_Image_2026-11-24_at_5.36.34_AM-removebg-preview-removebg-preview.png",
  "enigma-logo.png",
  "favicon.ico",
  "signature (1).png",
];

await mkdir(destination, { recursive: true });
await Promise.all([
  ...files.map((file) => copyFile(resolve(source, file), resolve(destination, file))),
  copyFile(
    resolve(brandAssets, "png-crops", "aquilynx-app-icon.png"),
    resolve(destination, "aquilynx-app-icon.png"),
  ),
  copyFile(resolve(brandAssets, "svg", "favicon.svg"), resolve(root, "public", "favicon.svg")),
  copyFile(resolve(brandAssets, "svg", "favicon.ico"), resolve(root, "public", "favicon.ico")),
  copyFile(
    resolve(brandAssets, "svg", "favicon-180.png"),
    resolve(root, "public", "favicon-180.png"),
  ),
]);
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

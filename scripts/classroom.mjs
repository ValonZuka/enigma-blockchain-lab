#!/usr/bin/env node
// Nis aplikacionin për klasën: ndërton për server Node, vendos PIN-in dhe e hap në rrjetin lokal.
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { randomInt } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = join(root, ".output", "server", "index.mjs");
const dev = process.argv.includes("--dev");
const run = (cmd, args, env = {}) =>
  spawnSync(cmd, args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...env },
  });

if (!dev) {
  console.log("Po ndërtohet aplikacioni për server Node…");
  if (run("npx", ["vite", "build"], { NITRO_PRESET: "node-server" }).status !== 0) process.exit(1);
}
// Baza e brendshme (PGlite) ka nevojë për skedarët e saj pranë serverit të ndërtuar.
const src = join(root, "node_modules", "@electric-sql", "pglite", "dist");
const dst = join(root, ".output", "server", "_libs");
if (existsSync(src) && existsSync(dst)) {
  for (const f of readdirSync(src))
    if (/\.(wasm|data)$/.test(f)) copyFileSync(join(src, f), join(dst, f));
}

const port = process.env.PORT ?? (dev ? "5173" : "4173");
const pin = process.env.INSTRUCTOR_PIN ?? String(randomInt(1000, 10000));
const lan =
  Object.values(networkInterfaces())
    .flat()
    .find((n) => n && n.family === "IPv4" && !n.internal)?.address ?? "localhost";
console.log(
  `\n  Studentët hapin:   http://${lan}:${port}\n  Ligjëruesi (këtu): http://localhost:${port}/instructor\n  PIN-i i ligjëruesit: ${pin}\n`,
);

const args = dev
  ? [
      join(root, "node_modules", "vite", "bin", "vite.js"),
      "dev",
      "--host",
      "0.0.0.0",
      "--port",
      port,
      "--strictPort",
    ]
  : [out];
const server = spawn(process.execPath, args, {
  cwd: root,
  stdio: "inherit",
  env: {
    ...process.env,
    PORT: port,
    HOST: "0.0.0.0",
    INSTRUCTOR_PIN: pin,
    COOKIE_SECURE: process.env.COOKIE_SECURE ?? "false",
  },
});

server.on("error", (error) => {
  console.error("Nuk u nis serveri i classroom-it:", error);
  process.exitCode = 1;
});
server.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});

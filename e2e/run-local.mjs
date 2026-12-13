import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const temp = await mkdtemp(join(tmpdir(), "eventora-e2e-"));
const children = [];

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

function start(script, args, options = {}) {
  const child = spawn(process.execPath, [script, ...args], {
    cwd: options.cwd || root,
    env: options.env || process.env,
    stdio: "inherit",
  });
  children.push(child);
  return child;
}

function run(script, args, options = {}) {
  const child = start(script, args, options);
  return new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`${script} exited with ${code}`)),
    );
  });
}

async function waitFor(url) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

try {
  const apiPort = await freePort();
  let webPort = await freePort();
  while (webPort === apiPort) webPort = await freePort();
  const apiOrigin = `http://127.0.0.1:${apiPort}`;
  const webOrigin = `http://127.0.0.1:${webPort}`;
  const password = randomBytes(24).toString("base64url");
  const env = {
    ...process.env,
    DATABASE_PATH: join(temp, "eventora.sqlite"),
    JWT_SECRET: randomBytes(48).toString("hex"),
    CORS_ORIGIN: webOrigin,
    PORT: String(apiPort),
    VITE_API_URL: apiOrigin,
    E2E_ORIGIN: webOrigin,
    E2E_ADMIN_EMAIL: "e2e-admin@example.test",
    E2E_ADMIN_PASSWORD: password,
  };

  await run(join(root, "backend/scripts/seed.js"), [], { env });
  await run(join(root, "backend/scripts/create-admin.js"), [], {
    env: { ...env, ADMIN_EMAIL: env.E2E_ADMIN_EMAIL, ADMIN_PASSWORD: password },
  });
  start(join(root, "backend/src/index.js"), [], { env });
  start(
    join(root, "node_modules/vite/bin/vite.js"),
    ["--host", "127.0.0.1", "--port", String(webPort), "--strictPort"],
    { cwd: join(root, "frontend"), env },
  );
  await Promise.all([
    waitFor(`${apiOrigin}/api/health`),
    waitFor(`${webOrigin}/register`),
  ]);
  await run(join(root, "e2e/smoke.mjs"), [], { env });
} finally {
  await Promise.all(
    children.map(
      (child) =>
        new Promise((resolveExit) => {
          if (child.exitCode !== null) return resolveExit();
          child.once("exit", resolveExit);
          child.kill();
        }),
    ),
  );
  if (
    !resolve(temp).startsWith(resolve(tmpdir()) + sep) ||
    !basename(temp).startsWith("eventora-e2e-")
  )
    throw new Error(`Unsafe temporary path: ${temp}`);
  await rm(temp, { recursive: true, force: true });
}

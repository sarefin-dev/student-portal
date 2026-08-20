// output: 'standalone' doesn't automatically include public/ or the
// prerendered .next/static assets in .next/standalone -- Next's own docs
// require copying them as a build step. Node's fs.cpSync (not `cp -r`)
// keeps this portable across the three deploy targets (Amplify/Linux,
// Vercel, Azure) and local Windows dev without relying on a shell.
import { cpSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const standaloneDir = join(root, ".next", "standalone");

if (!existsSync(standaloneDir)) {
  console.error("copy-standalone-assets: .next/standalone not found -- run `next build` first.");
  process.exit(1);
}

cpSync(join(root, "public"), join(standaloneDir, "public"), { recursive: true });
cpSync(join(root, ".next", "static"), join(standaloneDir, ".next", "static"), { recursive: true });

// Real deployments (Amplify/Vercel/Azure) inject env vars directly into
// process.env, not via a .env file -- this copy is only so `npm start`
// works for LOCAL testing of the standalone build, where .env.local
// otherwise isn't visible from .next/standalone's own working directory.
const localEnvPath = join(root, ".env.local");
if (existsSync(localEnvPath)) {
  cpSync(localEnvPath, join(standaloneDir, ".env.local"));
}

console.log("copy-standalone-assets: copied public/, .next/static, and .env.local (if present) into .next/standalone");

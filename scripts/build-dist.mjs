import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteDir = path.join(root, 'site');
const siteDist = path.join(siteDir, 'dist');
const demoDir = path.join(root, 'demo');
const outDir = path.join(root, 'dist');
const outAdmin = path.join(outDir, 'admin');

const skipSiteBuild = process.argv.includes('--skip-site-build');

if (!skipSiteBuild) {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  execSync(`${npmCmd} run build`, { cwd: siteDir, stdio: 'inherit' });
}

if (!fs.existsSync(siteDist)) {
  throw new Error(`Missing built website output at ${siteDist}`);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outAdmin, { recursive: true });

// 1. Copy public website (step-in-sync-events Vite build) to root of dist/
fs.cpSync(siteDist, outDir, { recursive: true });

// 2. Copy platform apps (demo/*) into dist/admin/
for (const entry of fs.readdirSync(demoDir)) {
  const src = path.join(demoDir, entry);
  const destName = entry === 'index.html' ? 'legacy-demo.html' : entry;
  fs.cpSync(src, path.join(outAdmin, destName), { recursive: true });
}

// 3. Make /admin/ open the flagship Team & Choreographer Command App directly
fs.copyFileSync(path.join(demoDir, 'app.html'), path.join(outAdmin, 'index.html'));

console.log(`Built unified dist/: root site -> ${outDir}, admin suite -> ${outAdmin}`);

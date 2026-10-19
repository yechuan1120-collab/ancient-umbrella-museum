import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const destination = path.join(root, 'dist');
await fs.mkdir(destination, { recursive: true });

// Only browser-facing files enter the deployment directory.
const pages = ['index.html', 'experience.html', 'style.css', 'experience.css'];
const scripts = ['src/main.js', 'src/data.js', 'src/umbrella.js'];
const vendor = ['vendor/three.module.js', 'vendor/THREE-LICENSE.txt'];
const assets = (await fs.readdir(path.join(root, 'assets')))
  .filter(name => /\.(png|svg|webp|jpg|jpeg)$/i.test(name))
  .map(name => `assets/${name}`);
const files = [...pages, ...scripts, ...vendor, ...assets];
for (const file of files) {
  const target = path.join(destination, file);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.copyFile(path.join(root, file), target);
}
// Validate relative HTML, CSS and JavaScript asset references before upload.
for (const file of [...pages, ...scripts]) {
  const content = await fs.readFile(path.join(destination, file), 'utf8');
  const references = [...content.matchAll(/(?:src|href)=["']([^"']+)["']|url\(["']?([^)'"\s]+)|from\s+["']([^"']+)["']|import\(["']([^"']+)["']/g)];
  for (const match of references) {
    const ref = match.slice(1).find(Boolean);
    if (!ref || ref.includes('${') || /^(?:[a-z]+:|#|\/\/)/i.test(decodeURIComponent(ref))) continue;
    const relative = ref.split(/[?#]/)[0];
    if (!relative || relative === './') continue;
    const base = file.endsWith('.js') && match[1] ? '.' : path.dirname(file);
    const target = path.resolve(destination, base, relative);
    if (!target.startsWith(destination + path.sep)) throw new Error(`Invalid reference: ${ref}`);
    await fs.access(target);
  }
}
console.log(`Static site ready: ${files.length} files in dist; local references verified.`);

// Bundles the OAuth Setup Agent into extension/dist and zips it to public/oauth-setup-agent.zip.
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync, existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";
import { readdirSync, readFileSync, statSync } from "node:fs";

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, "dist");
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const common = { bundle: true, minify: true, sourcemap: false, target: "chrome120", logLevel: "warning", define: { "process.env.NODE_ENV": '"production"' } };
await build({ ...common, entryPoints: [path.join(here, "src/background/index.ts")], outfile: path.join(dist, "background.js"), format: "esm" });
await build({ ...common, entryPoints: [path.join(here, "src/content/index.ts")], outfile: path.join(dist, "content.js"), format: "iife" });
await build({ ...common, entryPoints: [path.join(here, "src/site/index.ts")], outfile: path.join(dist, "site.js"), format: "iife" });
await build({ ...common, entryPoints: [path.join(here, "src/panel/main.tsx")], outfile: path.join(dist, "panel.js"), format: "iife", jsx: "automatic" });
cpSync(path.join(here, "src/panel/panel.css"), path.join(dist, "panel.css"));
cpSync(path.join(here, "panel.html"), path.join(dist, "panel.html"));
cpSync(path.join(here, "manifest.json"), path.join(dist, "manifest.json"));
if (existsSync(path.join(here, "icon128.png"))) cpSync(path.join(here, "icon128.png"), path.join(dist, "icon128.png"));

// Minimal zip writer (stored + deflate), so the build needs no extra tool.
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
const files = [];
(function walk(dir, rel) {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    const r = rel ? `${rel}/${f}` : f;
    if (statSync(p).isDirectory()) walk(p, r);
    else files.push([r, readFileSync(p)]);
  }
})(dist, "oauth-setup-agent");
const parts = [], central = [];
let offset = 0;
for (const [name, data] of files) {
  const comp = deflateRawSync(data);
  const nameBuf = Buffer.from(name);
  const crc = crc32(data);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0, 6); local.writeUInt16LE(8, 8);
  local.writeUInt32LE(0, 10); local.writeUInt32LE(crc, 14); local.writeUInt32LE(comp.length, 18); local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
  parts.push(local, nameBuf, comp);
  const cen = Buffer.alloc(46);
  cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0, 8); cen.writeUInt16LE(8, 10);
  cen.writeUInt32LE(0, 12); cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(comp.length, 20); cen.writeUInt32LE(data.length, 24);
  cen.writeUInt16LE(nameBuf.length, 28); cen.writeUInt16LE(0, 30); cen.writeUInt16LE(0, 32); cen.writeUInt16LE(0, 34); cen.writeUInt16LE(0, 36);
  cen.writeUInt32LE(0, 38); cen.writeUInt32LE(offset, 42);
  central.push(cen, nameBuf);
  offset += 30 + nameBuf.length + comp.length;
}
const cenBuf = Buffer.concat(central);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(cenBuf.length, 12); end.writeUInt32LE(offset, 16);
mkdirSync(path.join(here, "..", "public"), { recursive: true });
writeFileSync(path.join(here, "..", "public", "oauth-setup-agent.zip"), Buffer.concat([...parts, cenBuf, end]));
console.log(`Built ${files.length} files → extension/dist and public/oauth-setup-agent.zip`);

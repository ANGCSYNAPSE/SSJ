#!/usr/bin/env node
/**
 * Makes the WebP copies of the website's own pictures, for the AWS bucket.
 *
 *   node scripts/convert-site-images.mjs
 *
 * Reads public/images and public/hero (PNG and JPG), writes media-upload/site/<same folders>/<name>.webp: at most
 * 2000 px wide (never enlarged), quality 80, transparency kept. The originals in public/ are not touched, so anything
 * that still points at them (emails, old links, the certificate and card downloads) keeps working.
 *
 * Then: AWS console -> S3 -> the bucket -> Upload -> Add folder -> pick media-upload/site -> Upload.
 * The website loads them from <NEXT_PUBLIC_MEDIA_URL>/site/... once that setting is set (see src/lib/siteImage.ts).
 */
import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCES = ["images", "hero"];
const OUT = path.join(ROOT, "media-upload", "site");
const MAX_WIDTH = 2000;

async function* pictures(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* pictures(full);
    else if (/\.(png|jpe?g)$/i.test(entry.name)) yield full;
  }
}

let count = 0, before = 0, after = 0;
for (const source of SOURCES) {
  const base = path.join(ROOT, "public", source);
  for await (const file of pictures(base)) {
    const relative = path.relative(path.join(ROOT, "public"), file).replace(/\.(png|jpe?g)$/i, ".webp");
    const target = path.join(OUT, relative);
    await mkdir(path.dirname(target), { recursive: true });
    const info = await sharp(file).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(target);
    count += 1;
    before += (await stat(file)).size;
    after += info.size;
  }
}
const mb = (n) => (n / 1e6).toFixed(1);
console.log(`${count} pictures: ${mb(before)} MB -> ${mb(after)} MB in media-upload/site`);

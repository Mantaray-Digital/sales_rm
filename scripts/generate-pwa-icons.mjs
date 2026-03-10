#!/usr/bin/env node

/**
 * Generate PNG PWA icons from existing SVG sources using sharp.
 * Run: node scripts/generate-pwa-icons.mjs
 */

import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const ICONS_DIR = resolve(ROOT, 'public/icons');

// Ensure output directory exists
mkdirSync(ICONS_DIR, { recursive: true });

const svgFiles = {
  icon192: resolve(ICONS_DIR, 'icon-192.svg'),
  icon512: resolve(ICONS_DIR, 'icon-512.svg'),
  maskable: resolve(ICONS_DIR, 'icon-maskable.svg'),
  appleTouchIcon: resolve(ICONS_DIR, 'apple-touch-icon.svg'),
};

const outputs = [
  // Standard PWA icons (from icon-512.svg for best quality, downscaled)
  { src: 'icon512', out: 'icon-192x192.png', size: 192 },
  { src: 'icon512', out: 'icon-512x512.png', size: 512 },
  // Maskable icon (from maskable SVG — no rounded corners, full bleed)
  { src: 'maskable', out: 'icon-maskable-512x512.png', size: 512 },
  { src: 'maskable', out: 'icon-maskable-192x192.png', size: 192 },
  // Apple touch icon (180x180 is standard for iOS)
  { src: 'appleTouchIcon', out: 'apple-touch-icon.png', size: 180 },
  // Favicons
  { src: 'icon192', out: 'favicon-32x32.png', size: 32 },
  { src: 'icon192', out: 'favicon-16x16.png', size: 16 },
];

async function generate() {
  console.log('Generating PWA icons...\n');

  for (const { src, out, size } of outputs) {
    const svgPath = svgFiles[src];
    const svgBuffer = readFileSync(svgPath);
    const outPath = resolve(ICONS_DIR, out);

    await sharp(svgBuffer)
      .resize(size, size)
      .png({ compressionLevel: 9, quality: 100 })
      .toFile(outPath);

    console.log(`  ✓ ${out} (${size}x${size})`);
  }

  // Also generate favicon.ico in public root (32x32 PNG renamed — browsers accept PNG favicons)
  const faviconSvg = readFileSync(svgFiles.icon192);
  await sharp(faviconSvg)
    .resize(32, 32)
    .png({ compressionLevel: 9 })
    .toFile(resolve(ROOT, 'public/favicon.png'));
  console.log('  ✓ favicon.png (32x32) → public/');

  console.log('\nDone! All PWA icons generated.');
}

generate().catch((err) => {
  console.error('Failed to generate icons:', err);
  process.exit(1);
});

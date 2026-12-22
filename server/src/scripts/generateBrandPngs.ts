import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const brandDir = path.resolve(__dirname, '../../../client/public/brand');

async function generate() {
  const conversions = [
    { src: 'logo-light.svg', dest: 'logo-light.png', width: 760, height: 176 },
    { src: 'logo-dark.svg', dest: 'logo-dark.png', width: 760, height: 176 },
    { src: 'emblem.svg', dest: 'emblem.png', width: 512, height: 512 },
    { src: 'favicon.svg', dest: 'favicon-32.png', width: 32, height: 32 },
    { src: 'favicon.svg', dest: 'apple-touch-icon.png', width: 180, height: 180 },
  ];

  for (const item of conversions) {
    await sharp(path.join(brandDir, item.src))
      .resize(item.width, item.height)
      .png({ compressionLevel: 9 })
      .toFile(path.join(brandDir, item.dest));
    console.log(`[brand] Generated ${item.dest}`);
  }
}

generate().catch((err) => {
  console.error('[brand] PNG generation failed:', err);
  process.exit(1);
});

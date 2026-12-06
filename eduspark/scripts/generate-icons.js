/* eslint-disable @typescript-eslint/no-require-imports */
const Jimp = require("jimp");
const fs = require("fs");
const path = require("path");

const outDir = path.join(__dirname, "..", "public", "icons");
fs.mkdirSync(outDir, { recursive: true });

const BG_COLOR = 0x10b981ff; // emerald

async function createIcon(size, outputName, maskable = false) {
  const img = new Jimp(size, size, BG_COLOR);

  // maskable: keep logo in safe zone (center 60%)
  const logoRatio = maskable ? 0.6 : 0.85;
  const fontSize = size < 128 ? 32 : size < 256 ? 64 : 128;
  const fontMap = { 32: Jimp.FONT_SANS_32_WHITE, 64: Jimp.FONT_SANS_64_WHITE, 128: Jimp.FONT_SANS_128_WHITE };
  const font = await Jimp.loadFont(fontMap[fontSize]);

  img.print(
    font,
    0,
    0,
    {
      text: "E",
      alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER,
      alignmentY: Jimp.VERTICAL_ALIGN_MIDDLE,
    },
    Math.floor(size * logoRatio),
    size
  );

  await img.writeAsync(path.join(outDir, outputName));
  console.log(`✅ ${outputName} (${size}x${size})`);
}

async function createFavicon() {
  const img = new Jimp(32, 32, BG_COLOR);
  const font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
  img.print(font, 0, 0, { text: "E", alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER, alignmentY: Jimp.VERTICAL_ALIGN_MIDDLE }, 32, 32);
  await img.writeAsync(path.join(__dirname, "..", "public", "favicon.ico"));
  console.log("✅ favicon.ico");
}

(async () => {
  try {
    for (const size of [96, 144, 192, 384, 512]) {
      await createIcon(size, `icon-${size}.png`);
    }
    for (const size of [192, 512]) {
      await createIcon(size, `maskable-${size}.png`, true);
    }
    await createIcon(180, "apple-touch-icon.png");
    await createFavicon();
    console.log("\n🎉 All icons generated!");
  } catch (err) {
    console.error("❌", err.message);
    process.exit(1);
  }
})();
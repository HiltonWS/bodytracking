import fs from "node:fs/promises";
import path from "node:path";

const outputDir = path.resolve("public/test-media");

const assets = [
  {
    kind: "image",
    name: "sample-person-standing.jpg",
    url: "https://images.pexels.com/photos/936075/pexels-photo-936075.jpeg?auto=compress&cs=tinysrgb&w=1280"
  },
  {
    kind: "image",
    name: "sample-workout-floor.jpg",
    url: "https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?auto=compress&cs=tinysrgb&w=1280"
  },
  {
    kind: "video",
    name: "sample-fitness-1.mp4",
    url: "https://samplelib.com/lib/preview/mp4/sample-5s.mp4"
  },
  {
    kind: "video",
    name: "sample-fitness-2.mp4",
    url: "https://samplelib.com/lib/preview/mp4/sample-10s.mp4"
  }
];

async function downloadFile(url, targetFile) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${url}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  await fs.writeFile(targetFile, buffer);
}

async function main() {
  await fs.mkdir(outputDir, { recursive: true });

  const index = {
    downloadedAt: new Date().toISOString(),
    source: "Pexels and Samplelib",
    assets: []
  };

  for (const asset of assets) {
    const filePath = path.join(outputDir, asset.name);
    process.stdout.write(`Downloading ${asset.name}...\n`);
    await downloadFile(asset.url, filePath);
    index.assets.push({
      kind: asset.kind,
      name: asset.name,
      url: asset.url,
      filePath: `public/test-media/${asset.name}`
    });
  }

  await fs.writeFile(
    path.join(outputDir, "index.json"),
    JSON.stringify(index, null, 2) + "\n"
  );

  process.stdout.write(`Saved ${assets.length} assets in ${outputDir}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
});

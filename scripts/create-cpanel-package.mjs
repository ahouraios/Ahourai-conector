import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ZipArchive } from 'archiver';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_ZIP = path.join(ROOT_DIR, 'ahourai-cpanel-update.zip');

const INCLUDE_FILES = [
  'app.js',
  'server.js',
  'package.json',
  'CPANEL_DEPLOY_GUIDE.md',
];

const INCLUDE_DIRS = ['dist', 'public'];

async function createPackage() {
  for (const dir of INCLUDE_DIRS) {
    const fullDir = path.join(ROOT_DIR, dir);
    if (!fs.existsSync(fullDir)) {
      throw new Error(`Required directory missing: ${dir}. Run "npm run build" first.`);
    }
  }

  if (!fs.existsSync(path.join(ROOT_DIR, 'dist', 'server.cjs'))) {
    throw new Error('dist/server.cjs is missing. Run "npm run build" first.');
  }

  if (fs.existsSync(OUTPUT_ZIP)) {
    fs.unlinkSync(OUTPUT_ZIP);
  }

  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(OUTPUT_ZIP);
    const archive = new ZipArchive({ zlib: { level: 9 } });

    output.on('close', () => {
      const sizeKb = (archive.pointer() / 1024).toFixed(1);
      console.log(`Created ${OUTPUT_ZIP} (${sizeKb} KB)`);
      resolve();
    });

    output.on('error', reject);
    archive.on('error', reject);

    archive.pipe(output);

    for (const relFile of INCLUDE_FILES) {
      const fullPath = path.join(ROOT_DIR, relFile);
      if (fs.existsSync(fullPath)) {
        archive.file(fullPath, { name: relFile });
      }
    }

    for (const relDir of INCLUDE_DIRS) {
      const fullDir = path.join(ROOT_DIR, relDir);
      archive.directory(fullDir, relDir);
    }

    archive.finalize();
  });
}

createPackage().catch((err) => {
  console.error('Failed to create cPanel package:', err);
  process.exit(1);
});

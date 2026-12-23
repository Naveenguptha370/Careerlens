import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const APP_DIRS = ['server/src', 'client/src', 'prisma'];
const TEST_DIRS = ['tests'];
const EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.prisma', '.css']);

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'generated') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (EXTS.has(path.extname(entry.name))) out.push(full);
  }
  return out;
}

function countMeaningfulLines(files) {
  let total = 0;
  for (const file of files) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('//') || line.startsWith('/*') || line.startsWith('*')) continue;
      total += 1;
    }
  }
  return total;
}

const appFiles = APP_DIRS.flatMap((d) => walkFiles(path.join(ROOT, d)));
const testFiles = TEST_DIRS.flatMap((d) => walkFiles(path.join(ROOT, d)));
const appLoc = countMeaningfulLines(appFiles);
const testLoc = countMeaningfulLines(testFiles);

console.log(`Application files: ${appFiles.length}, meaningful LOC: ${appLoc}`);
console.log(`Test files: ${testFiles.length}, meaningful LOC: ${testLoc}`);
console.log(`Combined meaningful LOC: ${appLoc + testLoc}`);

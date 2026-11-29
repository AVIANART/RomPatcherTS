import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(root, '../src/alttp/instrumentData.json');
const destDir = path.join(root, '../dist/alttp');
fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, path.join(destDir, 'instrumentData.json'));
console.log('copied instrumentData.json');

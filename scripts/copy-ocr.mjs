// Copies the OCR files (Tesseract, compiled to WebAssembly) into public/ocr so the app serves them itself.
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = dirname(require.resolve('tesseract.js/package.json'));
const core = dirname(require.resolve('tesseract.js-core/package.json'));
const lang = dirname(require.resolve('@tesseract.js-data/eng/package.json'));
const out = join(process.cwd(), 'public', 'ocr');
mkdirSync(join(out, 'core'), { recursive: true });
mkdirSync(join(out, 'lang'), { recursive: true });
for (const f of ['tesseract.min.js', 'worker.min.js']) cpSync(join(root, 'dist', f), join(out, f));
for (const f of ['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'])
  cpSync(join(core, f), join(out, 'core', f));
cpSync(join(lang, '4.0.0_best_int', 'eng.traineddata.gz'), join(out, 'lang', 'eng.traineddata.gz'));
console.log('OCR files copied to public/ocr');

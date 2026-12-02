// Build a Brotli-packed main.ts from a given engine source file.
// This packer built the repo's main.ts from the readable spreadsheet engine
// (orig-engine.mjs, the fixed engine verified 260/260 vs the kit reference).
// Usage: node build2.mjs <engine.mjs> <outdir>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { brotliCompressSync, constants as zc } from 'node:zlib';

const [srcFile, outDir] = process.argv.slice(2);
let src = readFileSync(srcFile, 'utf8');
// strip export statements and import lines (payload is eval'd in the stub's
// scope, which already imports fs; import/export are syntax errors in eval)
src = src.replace(/^export \{[^}]*\};?\s*$/m, '').replace(/^import .*;\s*$/m, '').replace(/\n$/, '');
const io = `
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
for(const id of fs.readdirSync(I).sort()){fs.mkdirSync(O+'/'+id,{recursive:true});fs.writeFileSync(O+'/'+id+'/values.txt',E(fs.readFileSync(I+'/'+id+'/workbook.txt','utf8')))}
`;
const payload = src + io;
const comp = brotliCompressSync(Buffer.from(payload, 'utf8'), {
  params: { [zc.BROTLI_PARAM_QUALITY]: 11 },
});
const b64 = comp.toString('base64');
const stub = `import fs from'node:fs';import{brotliDecompressSync as b}from'node:zlib';eval(b(Buffer.from('${b64}','base64'))+'')\n`;
mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + '/main.ts', stub);
writeFileSync(outDir + '/payload.js', payload);
console.log('src      :', srcFile);
console.log('payload  :', Buffer.byteLength(payload));
console.log('brotli   :', comp.length);
console.log('base64   :', b64.length);
console.log('stub     :', Buffer.byteLength(stub));
console.log('TOTAL    :', Buffer.byteLength(stub) + 7, '(main.ts + path)');

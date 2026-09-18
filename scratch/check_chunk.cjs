const fs = require('fs');
const orig = fs.readFileSync('scratch/original_from_map.ts', 'utf8').split('\n');

const chunk = orig.slice(867, 1072).join('\n');
console.log('Chunk line count:', 1072 - 867);
console.log('Chunk preview start:\n', chunk.slice(0, 300));
console.log('...\nChunk preview end:\n', chunk.slice(-300));

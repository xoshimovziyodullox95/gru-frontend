// dist/ → midnight-premium-backend/public/biznes (Render shu yerdan /biznes da beradi)
import fs from 'fs';
import path from 'path';
const src = path.resolve('dist');
const dst = path.resolve('../midnight-premium-backend/public/biznes');
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log('copied to', dst);

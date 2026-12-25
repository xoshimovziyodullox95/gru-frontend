// "Havodan yangilash" chiqarish: node scripts/ota-release.mjs
// Yig'adi, Hetzner'ga yuklaydi va faol qiladi. O'chirish: node scripts/ota-release.mjs off
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';

const HOST = 'root@5.222.159.117';
const KEY = `${os.homedir().replaceAll('\\', '/')}/.ssh/zumo_hetzner`;
const DIR = '/opt/zumo/uploads/ota';
const run = (cmd, opt = {}) => execSync(cmd, { stdio: 'inherit', ...opt });
const ssh = (cmd, opt) => run(`ssh -o BatchMode=yes -i "${KEY}" ${HOST} "${cmd}"`, opt);

if (process.argv[2] === 'off') {
  ssh(`rm -f ${DIR}/latest.json`);
  console.log("O'chirildi: ilovalar yangi yig'ma olmaydi");
  process.exit(0);
}
const nativeApi = Number(fs.readFileSync('src/components/utils/liveUpdate.js', 'utf8').match(/NATIVE_API = (\d+)/)[1]);
const build = String(Date.now());
run('npx vite build --mode production', { env: { ...process.env, ZUMO_BUILD_ID: build, VITE_IOS_PUSH: '1' } });
ssh(`mkdir -p ${DIR}/${build}`);
execSync(`tar -C dist -czf - . | ssh -o BatchMode=yes -i "${KEY}" ${HOST} "tar -C ${DIR}/${build} -xzf -"`, { stdio: 'inherit', shell: 'bash' });
ssh(`cat > ${DIR}/latest.json`, { input: JSON.stringify({ build: Number(build), nativeApi }), stdio: ['pipe', 'inherit', 'inherit'] });
// Oxirgi 3 tasidan boshqa eski yig'malar o'chiriladi
ssh(`cd ${DIR} && ls -d [0-9]*/ | sort -n | head -n -3 | xargs -r rm -rf`);
console.log(`Chiqdi: ${build}`);

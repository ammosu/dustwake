import fs from 'node:fs';
import path from 'node:path';

export async function renderJob(job) {
  const dir = path.join('.work', 'render');
  fs.mkdirSync(path.join(dir, 'req'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'res'), { recursive: true });
  const id = `${Date.now()}_${process.pid}.json`;
  fs.writeFileSync(path.join(dir, 'req', id + '.tmp'), JSON.stringify(job));
  fs.renameSync(path.join(dir, 'req', id + '.tmp'), path.join(dir, 'req', id));
  const resFile = path.join(dir, 'res', id);
  const deadline = Date.now() + (Number(job.timeoutMs) || 90000) + 30000;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  while (!fs.existsSync(resFile)) {
    if (Date.now() > deadline) { console.error('render host did not answer. Is it running? (see AGENTS.md)'); process.exit(3); }
    await sleep(100);
  }
  const res = JSON.parse(fs.readFileSync(resFile, 'utf8'));
  fs.unlinkSync(resFile);
  return res;
}

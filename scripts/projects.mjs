// Reads content/projects/<folder>/ and prepares everything the run needs.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'content/projects', OUT = 'public/assets/works', bad = [], list = [];
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const dir of fs.readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  const at = path.join(SRC, dir), file = path.join(at, 'info.txt'), slug = dir.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!fs.existsSync(file)) { bad.push(`${at}: there is no info.txt`); continue; }
  const p = {};
  for (const line of fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) { const m = line.match(/^\s*([a-z]+)\s*:\s*(.*?)\s*$/i); if (m) p[m[1].toLowerCase()] = m[2]; }
  for (const k of ['name', 'kind', 'text']) if (!p[k]) bad.push(`${file}: add a line that starts with "${k}:"`);
  const pics = fs.readdirSync(at).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).slice(0, 2), hang = !/^(no|false)$/i.test(p.hang || '');
  if (hang && !pics.length) bad.push(`${at}: add a screenshot, or write "hang: no" in info.txt`);
  let link = null;
  if (p.link) { const i = p.link.lastIndexOf('|'), url = p.link.slice(i + 1).trim(); if (/^https?:\/\/\S+$/.test(url)) link = { text: (i > 0 && p.link.slice(0, i).trim()) || 'Open it', url }; else bad.push(`${file}: the link should look like "Open it | https://..."`); }
  const img = [];
  for (const [i, f] of pics.entries()) { try { await sharp(path.join(at, f)).rotate().resize(1600, 1000, { fit: 'cover', position: 'top' }).webp({ quality: 85 }).toFile(path.join(OUT, `${slug}-${i + 1}.webp`)); img.push(`${slug}-${i + 1}`); } catch (e) { bad.push(`${path.join(at, f)}: this picture could not be read`); } }
  list.push({ slug, name: p.name, kind: p.kind, year: p.year || null, text: p.text, detail: p.detail || null, note: p.note || null, size: /^small$/i.test(p.size || '') ? 'small' : 'main', link, img, hang: hang && img.length > 0, scene: p.scene || null, order: Number(p.order) || 1e6 });
}
if (bad.length) { console.error('\nSome projects need fixing:\n' + bad.map((b) => '  - ' + b).join('\n') + '\n'); process.exit(1); }
list.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
fs.writeFileSync('content/projects.json', JSON.stringify(list, null, 1));
console.log(`projects: ${list.length} listed, ${list.filter((p) => p.hang && p.size === 'main').length} with their own stop, ${list.filter((p) => p.hang && p.size === 'small').length} small`);

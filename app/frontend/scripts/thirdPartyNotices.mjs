// Writes public/THIRD_PARTY_NOTICES.txt (Vite copies it into dist) from the installed production dependencies,
// so the shipped bundle carries the copyright and license text its MIT, ISC, BSD and Apache packages require.
// Run from app/frontend after `npm ci`: node scripts/thirdPartyNotices.mjs [folder holding node_modules]
import fs from 'node:fs';
import path from 'node:path';

export const NOTICES_FILE = 'THIRD_PARTY_NOTICES.txt';
const LICENSE_FILE = /^(licen[cs]e|copying|notice)/i;

export function productionPackages(lock) {
  return Object.entries(lock.packages)
    .filter(([key, entry]) => key && !entry.dev && !entry.optional)
    .map(([key, entry]) => ({ key, name: key.replace(/^.*node_modules\//, ''), version: entry.version, license: entry.license }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
}

export function noticeHeader(pkg) {
  return `== ${pkg.name}@${pkg.version} (${pkg.license || 'see text'}) ==`;
}

// The Noto Sans fonts the PDF writer embeds (src/lib/docgen/fonts, SIL OFL 1.1): the licence asks for the copyright and licence text with every copy.
export function fontNotice(ofl) {
  const names = ['', '-arabic', '-hebrew', '-jp', '-kr', '-sc', '-devanagari', '-tamil'].map((n) => `@fontsource/noto-sans${n}`).join(', ');
  return `== Noto Sans fonts: ${names} (OFL-1.1) ==\n\nCopyright The Noto Project Authors (https://github.com/notofonts) and Google Inc.\n\n${ofl.trim()}\n`;
}

const root = process.argv[2];
if (root) {
  const here = path.dirname(path.dirname(new URL(import.meta.url).pathname));
  const lock = JSON.parse(fs.readFileSync(path.join(here, 'package-lock.json'), 'utf8'));
  const sections = productionPackages(lock).map((pkg) => {
    const folder = path.join(root, pkg.key);
    const files = fs.readdirSync(folder).filter((name) => LICENSE_FILE.test(name)).sort();
    const text = files.map((name) => fs.readFileSync(path.join(folder, name), 'utf8').trim()).join('\n\n');
    return `${noticeHeader(pkg)}\n\n${text || `Licensed under ${pkg.license}; the package ships no license file.`}\n`;
  });
  const intro = 'Inspire AI web app: third-party software included in this bundle and its licenses.\n' +
    'Where a package offers a choice of licenses, Inspire uses the first permissive one listed (MIT, Apache-2.0).\n';
  sections.push(fontNotice(fs.readFileSync(path.join(here, 'src/lib/docgen/fonts/OFL.txt'), 'utf8')));
  fs.writeFileSync(path.join(here, 'public', NOTICES_FILE), [intro, ...sections].join('\n'));
}

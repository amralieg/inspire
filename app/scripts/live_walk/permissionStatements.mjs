import { readFileSync } from 'node:fs';
const TEMPLATES = JSON.parse(readFileSync(new URL('./permissionStatements.txt', import.meta.url), 'utf8'));
export const permissionStatement = (key, vars = {}) => TEMPLATES[key].replace(/\{(\w+)\}/g, (_, k) => vars[k]);

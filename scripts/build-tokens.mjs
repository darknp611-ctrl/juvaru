import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

const tokensPath = path.join(root, 'design', 'tokens.json');
const outPath = path.join(root, 'packages', 'ui', 'src', 'theme', 'tokens.ts');

const raw = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));

const banner = `// AUTO-GENERATED from design/tokens.json via \`npm run design:build\`.
// Do not edit manually; edit design/tokens.json and re-run \`npm run design:build\`.
`;

const content = `${banner}
export const tokens = ${JSON.stringify(raw, null, 2)} as const;

export type ThemeMode = 'light' | 'dark' | 'system';
export type ColorScheme = 'light' | 'dark';
export type ThemeColors = (typeof tokens.colors)['light'] | (typeof tokens.colors)['dark'];
export type DesignTokens = typeof tokens;
`;

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, content, 'utf8');
console.log(`Generated ${path.relative(root, outPath)}`);

#!/usr/bin/env node
// Usage: node scripts/new_deck.mjs <new-project-folder> [--force]
// Copies the self-built HTML -> editable PPTX + vector PDF engine and QA tools into a fresh folder.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(__dirname, '..');
const targetArg = process.argv[2];
if (!targetArg) { console.error('Usage: node scripts/new_deck.mjs <new-project-folder>'); process.exit(2); }
const target = path.resolve(targetArg);
if (fs.existsSync(target) && fs.readdirSync(target).length && !process.argv.includes('--force')) {
  console.error(`Target exists and is non-empty: ${target}\nPass --force only if you intend to overwrite matching starter files.`); process.exit(2);
}
fs.mkdirSync(target, { recursive: true });
fs.cpSync(path.join(skillRoot, 'assets', 'starter'), target, { recursive: true });
fs.mkdirSync(path.join(target, 'tools'), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'audit_layout.mjs'), path.join(target, 'tools', 'audit_layout.mjs'));
fs.copyFileSync(path.join(__dirname, 'audit_outputs.py'), path.join(target, 'tools', 'audit_outputs.py'));
fs.copyFileSync(path.join(__dirname, 'audit_design.mjs'), path.join(target, 'tools', 'audit_design.mjs'));
fs.copyFileSync(path.join(__dirname, 'audit_handoff.mjs'), path.join(target, 'tools', 'audit_handoff.mjs'));
fs.copyFileSync(path.join(__dirname, 'audit_interactive.mjs'), path.join(target, 'tools', 'audit_interactive.mjs'));
console.log(`Scaffolded academic deck project: ${target}`);
console.log('Next: cd there; npm install; replace src/slides.mjs + src/notes.mjs + assets; then npm run build && npm run render && npm run pdf && npm run pptx');

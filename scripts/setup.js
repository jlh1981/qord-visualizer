#!/usr/bin/env node

// Reads qord-log.md from project root and generates the data module.
// Run this once after adding your log: npm run setup

const { readFileSync, writeFileSync, existsSync } = require('fs');
const { join } = require('path');

const logPath = join(process.cwd(), 'qord-log.md');
const outPath = join(process.cwd(), 'src', 'data', 'qord-log.js');

if (!existsSync(logPath)) {
  console.error('\n  No qord-log.md found in project root.');
  console.error('  Add your qord log as qord-log.md and run this again.\n');
  console.error('  Need to generate a log? Use the prompts at https://theqord.com/protocol\n');
  process.exit(1);
}

const raw = readFileSync(logPath, 'utf-8');
const escaped = raw.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
const output = `// Auto-generated from qord-log.md by setup script\n// Do not edit directly. Edit qord-log.md and run: npm run setup\n\nexport const QORD_LOG = \`${escaped}\`;\n`;

writeFileSync(outPath, output, 'utf-8');
console.log(`\n  Done. Parsed qord-log.md and wrote to src/data/qord-log.js\n`);
console.log(`  Run "npm run dev" to see your visualizer.\n`);

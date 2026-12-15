#!/usr/bin/env node
import { readFileSync } from 'fs';
import { parseRsaXmi, toJson, toMarkdown, toMermaid, analyze } from './index';
const [file, , fmt = 'json'] = process.argv.slice(2);
if (!file) { console.error('usage: ftm-fsm <model.emx|.uml> --format json|mermaid|md|check'); process.exit(2); }
const f = process.argv.includes('--format') ? process.argv[process.argv.indexOf('--format') + 1] : fmt;
const model = parseRsaXmi(readFileSync(file, 'utf8'), file);
if (f === 'mermaid') console.log(model.machines.map(toMermaid).join('\n\n'));
else if (f === 'md') console.log(toMarkdown(model));
else if (f === 'check') { const r = analyze(model); r.forEach((x) => console.log(`${x.severity}: [${x.machine}] ${x.message}`)); process.exit(r.some((x) => x.severity === 'error') ? 1 : 0); }
else console.log(toJson(model));

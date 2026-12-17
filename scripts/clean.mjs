#!/usr/bin/env node
import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const root = resolve(process.argv[2] ?? projectRoot);
const targets = ['build', '.docusaurus', '.cache-loader', '.wrangler', 'node_modules/.cache'];

await Promise.all(
  targets.map((target) => rm(resolve(root, target), { recursive: true, force: true })),
);

console.log(`Cleaned ${targets.join(', ')} from ${root}`);

/**
 * Strips the `declare module 'payload'` augmentation block from the synced
 * payload-types.ts file. The 'payload' package is not installed in the
 * frontend — the augmentation is only needed on the CMS side.
 *
 * Run automatically after `pnpm sync-cms-types`.
 */

import { readFileSync, writeFileSync } from 'fs';

const FILE = 'src/lib/server/cms/payload-types.ts';

let content = readFileSync(FILE, 'utf8');

// Remove the declare module 'payload' block (may span multiple lines)
content = content.replace(/\ndeclare module 'payload'[\s\S]*?\n\}\n?$/, '\n');

writeFileSync(FILE, content);
console.log(`✓ Stripped 'declare module payload' from ${FILE}`);

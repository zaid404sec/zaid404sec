import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const original = await readFile(new URL('../../AI_HANDOVER/ORIGINAL_AI_MARKETING_DIRECTIVE.md', import.meta.url));
const verbatim = await readFile(new URL('../../AI_HANDOVER/ORIGINAL_AI_MARKETING_CRM_PROMPT_VERBATIM.md', import.meta.url));
assert.deepEqual(verbatim, original, 'the protected verbatim copy must remain byte-identical to the canonical owner prompt');
const sha256 = createHash('sha256').update(original).digest('hex');
assert.equal(original.length, 7598, 'protected prompt UTF-8 byte length changed');
assert.equal(sha256, 'a865f85e75f75f5189cac6d66ed3eb2f098496e4de8fa61be244f78806732c40', 'protected prompt SHA-256 changed');
console.log('PASS: original AI Marketing & CRM prompt preserved byte-for-byte; SHA-256=' + sha256);

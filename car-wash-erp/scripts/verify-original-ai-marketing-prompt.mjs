import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// Git for Windows may check out text files with CRLF even though both Git blobs
// are identical. Normalize checkout line endings before validating the canonical
// UTF-8 content hash so Linux and Windows enforce the same protected prompt.
const originalText = (await readFile(new URL('../../AI_HANDOVER/ORIGINAL_AI_MARKETING_DIRECTIVE.md', import.meta.url), 'utf8')).replace(/\r\n?/g, '\n');
const verbatimText = (await readFile(new URL('../../AI_HANDOVER/ORIGINAL_AI_MARKETING_CRM_PROMPT_VERBATIM.md', import.meta.url), 'utf8')).replace(/\r\n?/g, '\n');
const original = Buffer.from(originalText, 'utf8');
const verbatim = Buffer.from(verbatimText, 'utf8');
assert.deepEqual(verbatim, original, 'the protected verbatim copy must remain byte-identical to the canonical owner prompt after line-ending normalization');
const sha256 = createHash('sha256').update(original).digest('hex');
assert.equal(original.length, 7598, 'protected prompt UTF-8 byte length changed');
assert.equal(sha256, 'a865f85e75f75f5189cac6d66ed3eb2f098496e4de8fa61be244f78806732c40', 'protected prompt SHA-256 changed');
console.log('PASS: original AI Marketing & CRM prompt preserved byte-for-byte; SHA-256=' + sha256);

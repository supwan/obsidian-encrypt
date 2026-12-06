import { Buffer } from 'node:buffer';
import { describe, expect, it } from 'vitest';
import { CryptoHelperV3, decodeBase64, encodeBase64 } from '../../src/services/CryptoHelperV3.ts';

describe('Base64 encoding and v3 validation', () => {
	it.each([0, 1, 2, 3, 8191, 8192, 8193, 262145])('encodes %i bytes identically to an independent codec', length => {
		const bytes = Uint8Array.from({ length: length + 2 }, (_, index) => index % 256).subarray(1, length + 1);
		const expected = Buffer.from(bytes).toString('base64');
		expect(encodeBase64(bytes)).toBe(expected);
		expect(decodeBase64(expected)).toEqual(bytes);
	});

	it.each([' Zg==', 'Zg==\n', 'Zg', 'Zh==', 'Zg==!'])('keeps v3 strict about noncanonical input %j', value => {
		expect(() => decodeBase64(value)).toThrow();
	});

	it('round-trips a large Unicode payload without exceeding the argument limit', async () => {
		const helper = new CryptoHelperV3();
		const text = 'large café 🔐\n'.repeat(20000);
		const encoded = await helper.encryptToBase64(text, 'base64-password');
		expect(await helper.decryptFromBase64(encoded, 'base64-password')).toBe(text);
	});
});

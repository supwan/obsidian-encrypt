import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { CryptoHelperV3 } from '../../src/services/CryptoHelperV3.ts';
import { FileDataHelper, JsonFileEncoding } from '../../src/services/FileDataHelper.ts';

function offlineTool(): { decrypt(content: string, password: string): Promise<string | null> } {
	const context = createContext({ window: {}, crypto, TextEncoder, TextDecoder, Uint8Array, atob, btoa, console: { info() {}, debug() {}, error() {} } });
	runInContext(readFileSync(new URL('../../tools/offline-decrypt.js', import.meta.url), 'utf8'), context);
	return context.window.$;
}

describe('rebuilt offline decrypt tool', () => {
	it('should decrypt v3 raw, marked inline and whole-note representations', async () => {
		const tool = offlineTool();
		const password = 'offline-password';
		const raw = await new CryptoHelperV3().encryptToBase64('🔐 offline secret', password);
		const whole = JsonFileEncoding.encode(await FileDataHelper.encrypt(password, 'hint', '🔐 offline secret'));
		for (const content of [raw, `%%🔐γ 💡hint💡${raw} 🔐%%`, `🔐γ ${raw} 🔐`, whole]) {
			expect(await tool.decrypt(content, password)).toBe('🔐 offline secret');
		}
		expect(await tool.decrypt(whole, 'wrong password')).toBeNull();
	});

	it('should reject malformed marked/whole-note v3 without deriving keys', async () => {
		const tool = offlineTool();
		const derive = vi.spyOn(crypto.subtle, 'deriveKey');
		try {
			expect(await tool.decrypt('🔐γ !!!! 🔐', 'password')).toBeNull();
			expect(await tool.decrypt('{"version":"3.0","hint":"","encodedData":""}', 'password')).toBeNull();
			expect(derive).not.toHaveBeenCalled();
		} finally { derive.mockRestore(); }
	});

	// Released legacy ciphertexts; this fork intentionally cannot read them.
	const legacyPassword = 'base64-compat-password';
	const legacy = {
		obsolete: '22XrA/Aoyrzv5IuUyNCRVd4WMHSX3R/Ngy3es2gD/CJyfwEW6fftOVNkxiaqRA==',
		v1: '36kq1U99vPjB3jbpQFNSI7Sg7z+moH2KsmfFHgeWnUqiFEXh030Sfr/0xoiVFD9J6Q2hNZ7xyvCupFaghys=',
		v2: 'dbjSBLAWuxximMmiYQCibpxcWnWlw+urBNXtiRLZAMUieih6iQMgg9dzBmq9C32sPYTJQrHG9AHj9NxW5MLmlsYAG8dxS6Ot3hXbFmjF',
	};

	it.each([
		['whole-note 1.0', JSON.stringify({ version: '1.0', hint: '', encodedData: legacy.v1 })],
		['whole-note 2.0', JSON.stringify({ version: '2.0', hint: '', encodedData: legacy.v2 })],
		['inline obsolete', `🔐 ${legacy.obsolete} 🔐`],
		['inline alpha', `🔐α ${legacy.v1} 🔐`],
		['inline beta', `🔐β ${legacy.v2} 🔐`],
		['raw v1', legacy.v1],
		['raw v2', legacy.v2],
	])('should not decrypt legacy %s content', async (_name, content) => {
		expect(await offlineTool().decrypt(content, legacyPassword)).toBeNull();
	});
});

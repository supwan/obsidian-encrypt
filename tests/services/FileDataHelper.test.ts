import { describe, it, expect } from 'vitest';
import { FileData, FileDataHelper, JsonFileEncoding, UnsupportedFileVersionError } from '../../src/services/FileDataHelper.ts';

describe('FileData', () => {
	it('should construct with given values', () => {
		const data = new FileData('2.0', 'my hint', 'encrypted-data');
		expect(data.version).toBe('2.0');
		expect(data.hint).toBe('my hint');
		expect(data.encodedData).toBe('encrypted-data');
	});

	it('should construct with version 1.0', () => {
		const data = new FileData('1.0', '', '');
		expect(data.version).toBe('1.0');
	});
});

describe('FileDataHelper', () => {
	const password = 'file-test-password';

	describe('encrypt', () => {
		it('should return FileData with version 3.0', async () => {
			const data = await FileDataHelper.encrypt(password, 'hint', 'plaintext');
			expect(data.version).toBe(FileDataHelper.DEFAULT_VERSION);
			expect(data.hint).toBe('hint');
			expect(data.encodedData.length).toBeGreaterThan(0);
		});

		it('should encrypt empty content', async () => {
			const data = await FileDataHelper.encrypt(password, '', '');
			expect(data.encodedData.length).toBeGreaterThan(0);
		});
	});

	describe('decrypt', () => {
		it('should decrypt content encrypted with same password', async () => {
			const plaintext = 'secret content';
			const encrypted = await FileDataHelper.encrypt(password, '', plaintext);
			const decrypted = await FileDataHelper.decrypt(encrypted, password);
			expect(decrypted).toBe(plaintext);
		});

		it('should return null for wrong password', async () => {
			const encrypted = await FileDataHelper.encrypt(password, '', 'secret');
			const decrypted = await FileDataHelper.decrypt(encrypted, 'wrong-password');
			expect(decrypted).toBeNull();
		});

		it('should return empty string for a blank file', async () => {
			const decrypted = await FileDataHelper.decrypt(JsonFileEncoding.decode(''), password);
			expect(decrypted).toBe('');
		});

		it.each(['1.0', '2.0', '4.0'])('should not decrypt FileData with version %s', async version => {
			const data = new FileData(version, '', 'c29tZS1jaXBoZXI=');
			expect(await FileDataHelper.decrypt(data, password)).toBeNull();
		});
	});

	describe('round-trip with hint', () => {
		it('should preserve hint through encrypt/decrypt', async () => {
			const hint = 'favorite color';
			const data = await FileDataHelper.encrypt(password, hint, 'content');
			expect(data.hint).toBe(hint);
			const decrypted = await FileDataHelper.decrypt(data, password);
			expect(decrypted).toBe('content');
		});
	});
});

describe('JsonFileEncoding', () => {
	describe('encode', () => {
		it('should produce valid JSON', () => {
			const data = new FileData('3.0', 'hint', 'data');
			const encoded = JsonFileEncoding.encode(data);
			const parsed = JSON.parse(encoded);
			expect(parsed.version).toBe('3.0');
			expect(parsed.hint).toBe('hint');
			expect(parsed.encodedData).toBe('data');
		});

		it('should produce pretty-printed JSON', () => {
			const data = new FileData('3.0', 'hint', 'data');
			const encoded = JsonFileEncoding.encode(data);
			expect(encoded.includes('\n')).toBe(true);
		});
	});

	describe('decode', () => {
		it('should decode valid v3 JSON into FileData', async () => {
			const encrypted = await FileDataHelper.encrypt('pw', 'hint', 'secret');
			const data = JsonFileEncoding.decode(JSON.stringify(encrypted));
			expect(data.version).toBe('3.0');
			expect(data.hint).toBe('hint');
			expect(data.encodedData).toBe(encrypted.encodedData);
			expect(await FileDataHelper.decrypt(data, 'pw')).toBe('secret');
		});

		it.each(['1.0', '2.0', '4.0'])('should reject legacy or unknown version %s', version => {
			const json = JSON.stringify({ version, hint: 'hint', encodedData: 'c29tZS1jaXBoZXI=' });
			expect(() => JsonFileEncoding.decode(json)).toThrow(UnsupportedFileVersionError);
			expect(() => JsonFileEncoding.decode(json)).toThrow(`version ${version}`);
		});

		it('should return default FileData for empty string', () => {
			const data = JsonFileEncoding.decode('');
			expect(data.version).toBe(FileDataHelper.DEFAULT_VERSION);
			expect(data.hint).toBe('');
			expect(data.encodedData).toBe('');
		});

		it('should throw for malformed JSON', () => {
			expect(() => JsonFileEncoding.decode('{bad json}')).toThrow();
		});

		it('should throw for non-object JSON', () => {
			expect(() => JsonFileEncoding.decode('42')).toThrow();
		});

		it('should throw for JSON missing FileData fields', () => {
			expect(() => JsonFileEncoding.decode(JSON.stringify({ version: '3.0', hint: 'hint' }))).toThrow();
		});
	});

	describe('isEncoded', () => {
		it('should return true for valid JSON', () => {
			expect(JsonFileEncoding.isEncoded('{}')).toBe(true);
			expect(JsonFileEncoding.isEncoded('{"key":"value"}')).toBe(true);
		});

		it('should return false for non-JSON text', () => {
			expect(JsonFileEncoding.isEncoded('plain text')).toBe(false);
			expect(JsonFileEncoding.isEncoded('')).toBe(false);
		});

		it('should return true for encoded FileData JSON', () => {
			const data = new FileData('3.0', 'hint', 'data');
			const encoded = JsonFileEncoding.encode(data);
			expect(JsonFileEncoding.isEncoded(encoded)).toBe(true);
		});
	});

	describe('encode/decode round-trip', () => {
		it('should round-trip FileData through JSON', async () => {
			const original = await FileDataHelper.encrypt('pw', 'my hint', 'content');
			const encoded = JsonFileEncoding.encode(original);
			const decoded = JsonFileEncoding.decode(encoded);
			expect(decoded.version).toBe(original.version);
			expect(decoded.hint).toBe(original.hint);
			expect(decoded.encodedData).toBe(original.encodedData);
		});
	});
});

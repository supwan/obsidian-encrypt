import { FeatureInplaceTextAnalysis } from '../features/feature-inplace-encrypt/featureInplaceTextAnalysis.ts';
import { FileDataHelper, JsonFileEncoding } from '../services/FileDataHelper.ts';
import { CryptoHelperV3, decodeInlineV3 } from '../services/CryptoHelperV3.ts';

export class OfflineDecrypt {
	public async decrypt(content: string, password: string): Promise<string | null> {
		const analysis = new FeatureInplaceTextAnalysis(content);
		if (analysis.hasEncryptedPrefix) {
			if (!analysis.decryptable) return null;
			return await new CryptoHelperV3().decryptFromBase64(analysis.decryptable.base64CipherText, password);
		}

		if (content.trimStart().startsWith('{')) {
			try {
				return await FileDataHelper.decrypt(JsonFileEncoding.decode(content), password);
			} catch {
				return null;
			}
		}

		// Raw payloads have no marker: only a valid v3 inline envelope is accepted.
		try {
			return await new CryptoHelperV3().decryptEnvelope(decodeInlineV3(content), password);
		} catch {
			return null;
		}
	}
}

declare global {
	interface Window { $: OfflineDecrypt; }
}

window.$ = new OfflineDecrypt();

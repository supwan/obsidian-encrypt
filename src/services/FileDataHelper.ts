import { CryptoHelperV3, validateEnvelopeV3 } from './CryptoHelperV3.ts';
import type { CryptoEnvelopeV3 } from './CryptoHelperV3.ts';

const blankFile = Symbol('blank-file');

export class FileData {
	
	public version = '3.0';
	public hint: string;
	public encodedData:string;
	public kdf?: CryptoEnvelopeV3['kdf'];
	public cipher?: CryptoEnvelopeV3['cipher'];
	public [blankFile]?: boolean;

	constructor( version:string, hint:string, encodedData:string ){
		this.version = version;
		this.hint = hint;
		this.encodedData = encodedData;
	}
}

export class UnsupportedFileVersionError extends Error {
	public readonly fileVersion: string;

	constructor(fileVersion: string) {
		super(`Unsupported encrypted note format (version ${fileVersion}). Only format version 3.0 can be opened.`);
		this.name = 'UnsupportedFileVersionError';
		this.fileVersion = fileVersion;
	}
}

export class FileDataHelper{

	public static DEFAULT_VERSION = '3.0';

	public static async encrypt( pass: string, hint:string, text:string ) : Promise<FileData>{
		const envelope = await new CryptoHelperV3().encryptEnvelope(text, pass);
		return Object.assign(new FileData(envelope.version, hint, envelope.encodedData), { kdf: envelope.kdf, cipher: envelope.cipher });
	}

	public static async decrypt( data: FileData, pass:string ) : Promise<string|null>{
		if (data[blankFile]) return '';
		if (data.version !== FileDataHelper.DEFAULT_VERSION) return null;
		return await new CryptoHelperV3().decryptEnvelope(data, pass);
	}
}

export class JsonFileEncoding {

	public static encode( data: FileData ) : string{
		//console.debug( 'JsonFileEncoding.encode', {data} );
		return JSON.stringify(data, null, 2);
	}

	public static isEncoded( text: string ) : boolean {
		try {
			JSON.parse( text );
			return true;
		} catch ( error ) {
			console.error( error );
			return false;
		}
	}

	public static decode( encodedText:string ) : FileData {
		//console.debug('JsonFileEncoding.decode',{encodedText});
		if ( encodedText === '' ){
			return Object.assign(new FileData(FileDataHelper.DEFAULT_VERSION, '', ''), { [blankFile]: true });
		}
		const parsed: unknown = JSON.parse( encodedText );
		if ( parsed === null || typeof parsed !== 'object' || Array.isArray(parsed) ) {
			throw new Error('Invalid FileData JSON');
		}
		const data = parsed as Record<string, unknown>;
		if (
			typeof data.version !== 'string'
			|| typeof data.hint !== 'string'
			|| typeof data.encodedData !== 'string'
		) {
			throw new Error('Invalid FileData JSON');
		}
		if (data.version !== FileDataHelper.DEFAULT_VERSION) {
			throw new UnsupportedFileVersionError(data.version);
		}
		const envelope = validateEnvelopeV3(data);
		return Object.assign(new FileData(envelope.version, data.hint, envelope.encodedData), { kdf: envelope.kdf, cipher: envelope.cipher });
	}
}

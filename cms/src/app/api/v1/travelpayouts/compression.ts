// cms/src/app/api/v1/travelpayouts/compression.ts

import { NextResponse } from 'next/server';
import { brotliCompressSync } from 'zlib';

/**
 * Compress response with Brotli compression
 * Uses level 4 for balance between speed and compression ratio
 * 
 * @param data - Data to compress and send
 * @param options - Additional response options (headers, status)
 * @returns NextResponse with compressed data
 */
export function compressResponse(
	data: any,
	options?: {
		headers?: Record<string, string>;
		status?: number;
	}
): NextResponse {
	const jsonString = JSON.stringify(data);
	const compressed = brotliCompressSync(jsonString, {
		params: {
			// Level 4: balance between speed and compression ratio
			// 0 = fastest, 11 = best compression
			[require('zlib').constants.BROTLI_PARAM_QUALITY]: 4,
		},
	});

	const headers = new Headers(options?.headers || {});
	headers.set('Content-Encoding', 'br');
	headers.set('Content-Type', 'application/json');
	headers.set('Vary', headers.get('Vary') ? `${headers.get('Vary')}, Accept-Encoding` : 'Accept-Encoding');

	return new NextResponse(compressed, {
		status: options?.status || 200,
		headers,
	});
}

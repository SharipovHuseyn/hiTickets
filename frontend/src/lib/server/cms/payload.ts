import { PayloadSDK } from '@payloadcms/sdk';
import type { Config } from '@ramis/payload-types';

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';

console.log('[CMS_SDK][INIT] Initializing Payload SDK with baseURL:', PAYLOAD_API_URL);

const cms = new PayloadSDK<Config>({
	baseURL: PAYLOAD_API_URL
});

export default cms;

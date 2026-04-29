// cms/src/integrations/etg/scripts/test-connection.ts
// Manual sandbox verification script — not for CI
// Run: pnpm --filter cms tsx src/integrations/etg/scripts/test-connection.ts

import 'dotenv/config'; // MUST be first — loads cms/.env before etgConfig is evaluated

import { getEtgConfig } from '../config';
import { EtgHttpClient } from '../core/http-client';

async function testConnection(): Promise<void> {
  const etgConfig = getEtgConfig();

  console.log('[ETG] Testing connection to sandbox...');
  console.log(`[ETG] Base URL: ${etgConfig.baseUrl}`);

  const client = new EtgHttpClient(etgConfig);

  // Use /api/b2b/v3/hotel/info/dump/info/ — lightweight endpoint, no required body params.
  // 10s timeout — faster failure feedback than the 120s production default.
  const response = await client.request<unknown>('/api/b2b/v3/hotel/info/dump/info/', {
    body: {},
    timeout: 10_000,
  });

  console.log(`[ETG] Status: ${response.status} ${response.statusText}`);
  console.log(`[ETG] Response excerpt:`, JSON.stringify(response.data).slice(0, 300));

  if (response.status === 401 || response.status === 403) {
    console.error('[ETG] Auth failed — check ETG_KEY_ID and ETG_API_KEY in cms/.env');
    process.exit(1);
  }

  console.log('[ETG] Connection OK ✓');
  process.exit(0);
}

testConnection().catch((err: unknown) => {
  console.error('[ETG] Connection test failed:', err);
  process.exit(1);
});

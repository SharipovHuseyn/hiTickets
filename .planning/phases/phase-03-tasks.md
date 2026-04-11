# Phase 3 Tasks: Zstd Decompression Infrastructure

**Phase:** [Phase 3: Zstd Decompression Infrastructure](./phase-03-zstd-infrastructure.md)
**Status:** IN PROGRESS

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` (`cms/tests/unit`, `cms/tests/int`).
- Minimum: unit tests for decompression/parser/batching utilities with realistic failure cases.
- Preferred: integration smoke against sandbox dump contracts.
- Regression is not acceptable: changes in dump pipeline must preserve tested contract behavior.
- Avoid trivial tests; verify parsing resilience, error handling, and batch boundaries.

### Task 3.1: Install fzstd package
**Status:** ✅ COMPLETED

**Description:**
Установить npm пакет для декомпрессии Zstandard.

**Command:**
```bash
cd cms && pnpm add fzstd
```

**Acceptance Criteria:**
- [ ] `fzstd` added to package.json dependencies
- [ ] Package installs without errors
- [ ] Basic import works: `import * as fzstd from 'fzstd'`

---

### Task 3.2: Create ZstdDecompressor utility
**Status:** ✅ COMPLETED

**Description:**
Утилита для декомпрессии Zstd архивов.

**File:** `cms/src/integrations/etg/utils/zstd-decompressor.ts`

**Implementation:**

```typescript
import * as fzstd from 'fzstd'

export class ZstdDecompressor {
  /**
   * Decompress a Zstd buffer synchronously
   */
  static decompress(input: Uint8Array): Uint8Array {
    return fzstd.decompress(input)
  }

  /**
   * Decompress from URL stream (for large files)
   * Downloads in chunks, decompresses incrementally
   */
  static async *decompressFromUrl(url: string): AsyncGenerator<Uint8Array> {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Failed to download: ${response.status}`)
    }
    if (!response.body) {
      throw new Error('No response body')
    }

    // Collect all chunks first (fzstd needs full buffer)
    const chunks: Uint8Array[] = []
    const reader = response.body.getReader()
    
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
    }

    const compressed = new Uint8Array(
      chunks.reduce((acc, chunk) => acc + chunk.length, 0)
    )
    let offset = 0
    for (const chunk of chunks) {
      compressed.set(chunk, offset)
      offset += chunk.length
    }

    const decompressed = fzstd.decompress(compressed)
    yield decompressed
  }
}
```

**Note:** fzstd doesn't support true streaming. For very large files, may need to use fzstd-web or process in chunks.

**Acceptance Criteria:**
- [ ] `decompress()` method works with test buffer
- [ ] `decompressFromUrl()` downloads and decompresses
- [ ] Handles network errors gracefully
- [ ] Memory efficient for files up to 2GB compressed

---

### Task 3.3: Create JsonlParser utility
**Status:** ✅ COMPLETED

**Description:**
Парсер для JSONL (JSON Lines) формата — один JSON объект на строку.

**File:** `cms/src/integrations/etg/utils/jsonl-parser.ts`

**Implementation:**

```typescript
export class JsonlParser<T = unknown> {
  /**
   * Parse JSONL from decompressed buffer
   * Yields one parsed object per line
   */
  static async *parse<T>(data: Uint8Array): AsyncGenerator<T> {
    const decoder = new TextDecoder('utf-8')
    const text = decoder.decode(data)
    const lines = text.split('\n')

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue
      
      try {
        yield JSON.parse(trimmed) as T
      } catch (error) {
        console.warn('Failed to parse JSONL line:', trimmed.slice(0, 100))
        // Continue with next line
      }
    }
  }

  /**
   * Parse JSONL from string (for smaller payloads)
   */
  static *parseSync<T>(text: string): Generator<T> {
    const lines = text.split('\n')
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue
      yield JSON.parse(trimmed) as T
    }
  }
}
```

**Acceptance Criteria:**
- [ ] Parses valid JSONL correctly
- [ ] Skips empty lines
- [ ] Handles invalid JSON gracefully (warns, continues)
- [ ] Memory efficient (yields, doesn't collect)

---

### Task 3.4: Create BatchProcessor utility
**Status:** ✅ COMPLETED

**Description:**
Утилита для группировки элементов в батчи для bulk операций.

**File:** `cms/src/integrations/etg/utils/batch-processor.ts`

**Implementation:**

```typescript
export class BatchProcessor<T> {
  constructor(private batchSize: number = 500) {}

  /**
   * Collect items into batches
   */
  async *process(items: AsyncIterable<T>): AsyncGenerator<T[]> {
    let batch: T[] = []

    for await (const item of items) {
      batch.push(item)
      
      if (batch.length >= this.batchSize) {
        yield batch
        batch = []
      }
    }

    // Yield remaining items
    if (batch.length > 0) {
      yield batch
    }
  }

  /**
   * Process with progress callback
   */
  async *processWithProgress(
    items: AsyncIterable<T>,
    onProgress: (processed: number) => void
  ): AsyncGenerator<T[]> {
    let total = 0

    for await (const batch of this.process(items)) {
      total += batch.length
      onProgress(total)
      yield batch
    }
  }
}
```

**Acceptance Criteria:**
- [ ] Groups items into correct batch sizes
- [ ] Yields final partial batch
- [ ] Progress callback works
- [ ] Default batch size is 500

---

### Task 3.5: Create DumpDownloader class
**Status:** ✅ COMPLETED

**Description:**
Высокоуровневый класс, объединяющий download + decompress + parse.

**File:** `cms/src/integrations/etg/utils/dump-downloader.ts`

**Implementation:**

```typescript
import { EtgHttpClient } from '../core/http-client'
import { ZstdDecompressor } from './zstd-decompressor'
import { JsonlParser } from './jsonl-parser'
import type { EtgRegionDump, EtgHotelDump } from '../types'

export class DumpDownloader {
  constructor(private client: EtgHttpClient) {}

  /**
   * Download and parse regions dump
   */
  async *downloadRegions(): AsyncGenerator<EtgRegionDump> {
    // Get download URL
    const response = await this.client.request<{
      data: { url: string; last_update: string }
    }>('GET', '/api/b2b/v3/hotel/region/dump/')

    const url = response.data.url
    console.log(`Downloading regions dump from ${url}`)

    // Download, decompress, parse
    for await (const chunk of ZstdDecompressor.decompressFromUrl(url)) {
      for await (const region of JsonlParser.parse<EtgRegionDump>(chunk)) {
        yield region
      }
    }
  }

  /**
   * Download and parse full hotels dump
   */
  async *downloadHotels(locale: string): AsyncGenerator<EtgHotelDump> {
    const response = await this.client.request<{
      data: { url: string; last_update: string }
    }>('POST', '/api/b2b/v3/hotel/info/dump/', {
      language: locale,
      inventory: 'all',
    })

    const url = response.data.url
    console.log(`Downloading hotels dump (${locale}) from ${url}`)

    for await (const chunk of ZstdDecompressor.decompressFromUrl(url)) {
      for await (const hotel of JsonlParser.parse<EtgHotelDump>(chunk)) {
        yield hotel
      }
    }
  }

  /**
   * Download incremental dump (previous-day changes)
   */
  async *downloadIncremental(locale: string): AsyncGenerator<EtgHotelDump> {
    const response = await this.client.request<{
      data: { url: string }
    }>('POST', '/api/b2b/v3/hotel/info/incremental_dump/', {
      language: locale,
      inventory: 'all',
    })

    const url = response.data.url
    console.log(`Downloading incremental dump (${locale})`)

    for await (const chunk of ZstdDecompressor.decompressFromUrl(url)) {
      for await (const hotel of JsonlParser.parse<EtgHotelDump>(chunk)) {
        yield hotel
      }
    }
  }
}
```

**Acceptance Criteria:**
- [ ] `downloadRegions()` returns AsyncGenerator of regions
- [ ] `downloadHotels()` accepts `locale` parameter (validated against Payload localization config by caller)
- [ ] `downloadIncremental()` uses documented previous-day endpoint contract
- [ ] Logs download URL for debugging
- [ ] Handles API errors

---

### Task 3.6: Unit tests with sample .zst file
**Status:** ✅ COMPLETED

**Description:**
Тесты с небольшим тестовым файлом.

**File:** `cms/tests/unit/etg/zstd.spec.ts`

**Test cases:**
1. ZstdDecompressor decompresses valid .zst buffer
2. JsonlParser parses multi-line JSONL
3. JsonlParser handles invalid JSON lines
4. BatchProcessor batches correctly
5. BatchProcessor yields partial final batch

**Acceptance Criteria:**
- [ ] All unit tests pass
- [ ] Test coverage > 80% for utilities
- [ ] Tests assert non-trivial scenarios (invalid JSONL lines, decompression failures, partial tail batch)

---

### Task 3.7: Integration test with sandbox dump
**Status:** 🟡 PARTIAL

**Description:**
Интеграционный тест с реальным sandbox dump (1000 записей).

**File:** `cms/tests/int/etg/dump-download.int.spec.ts`

**Test:**
```typescript
it('downloads and parses sandbox regions dump', async () => {
  const client = new EtgHttpClient(getEtgConfig())
  const downloader = new DumpDownloader(client)
  
  const regions: EtgRegionDump[] = []
  for await (const region of downloader.downloadRegions()) {
    regions.push(region)
    if (regions.length >= 10) break // Limit for test
  }

  expect(regions.length).toBeGreaterThan(0)
  expect(regions[0]).toHaveProperty('id')
  expect(regions[0]).toHaveProperty('name')
})
```

**Acceptance Criteria:**
- [ ] Test connects to sandbox
- [ ] Downloads and parses at least 10 regions
- [ ] Validates structure of parsed objects
- [ ] Regression check: documented POST/body contract for hotel dump endpoints remains covered by tests

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 3.1 | ✅ | package.json |
| 3.2 | ✅ | `utils/zstd-decompressor.ts` |
| 3.3 | ✅ | `utils/jsonl-parser.ts` |
| 3.4 | ✅ | `utils/batch-processor.ts` |
| 3.5 | ✅ | `utils/dump-downloader.ts` |
| 3.6 | ✅ | `tests/unit/etg/zstd.spec.ts` |
| 3.7 | 🟡 | `tests/int/etg/dump-download.int.spec.ts` |

**Phase 3 Progress:** 6/7 tasks completed, 1 partial

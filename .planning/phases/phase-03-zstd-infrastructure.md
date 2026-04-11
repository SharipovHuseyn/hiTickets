# Phase 3: Zstd Decompression Infrastructure

**Status:** NOT STARTED
**Estimated:** 1 day
**Depends on:** Phase 1

---

## Goal

Reusable utilities for downloading, decompressing Zstd dumps, and streaming JSONL parsing.

---

## Context

ETG предоставляет дампы данных в формате JSONL, сжатых Zstandard (zstd). Полный дамп отелей ~2GB сжатый, ~20GB распакованный (~2M записей). Необходима потоковая обработка для избежания проблем с памятью.

### Technical Requirements

- **Zstd:** Node.js `zlib` не поддерживает zstd. Используем `fzstd` npm package.
- **Streaming:** Файл читается потоково, парсится построчно (JSONL).
- **Batching:** Записи группируются по 500 для bulkWrite операций.
- **Memory:** Потребление < 512MB во время импорта.

---

## Requirements

| ID | Description |
|----|-------------|
| INFRA-01 | Zstd decompression utility |
| INFRA-02 | JSONL streaming parser |
| TEST-01 | Utility tests for decompression/parsing/batching regressions |

---

## Success Criteria

1. `fzstd` package installed and working
2. `ZstdStreamDecompressor` class can decompress .zst files to readable stream
3. `JsonlStreamParser` class yields parsed JSON objects line-by-line
4. `BatchProcessor` class collects items into configurable batch sizes (default: 500)
5. Memory usage stays under 512MB during decompression of full dump
6. Unit tests verify decompression and parsing of sample .zst file
7. Tests focus on failure-prone scenarios (corrupted lines, partial batches, network failures), not trivial helpers
8. Regression policy enforced for dump contract and memory-related behavior

---

## API Design

### ZstdDecompressor

```typescript
class ZstdDecompressor {
  static decompress(input: Buffer): Buffer
  static decompressStream(input: ReadableStream): ReadableStream<Uint8Array>
}
```

### JsonlParser

```typescript
class JsonlParser<T> {
  constructor(stream: ReadableStream)
  async *parse(): AsyncGenerator<T>
}
```

### BatchProcessor

```typescript
class BatchProcessor<T> {
  constructor(batchSize: number = 500)
  async *process(items: AsyncIterable<T>): AsyncGenerator<T[]>
}
```

### DumpDownloader

```typescript
class DumpDownloader {
  constructor(httpClient: EtgHttpClient)
  async downloadRegionsDump(): AsyncGenerator<EtgRegion>
  async downloadHotelsDump(locale: string): AsyncGenerator<EtgHotel>
  async downloadIncrementalDump(locale: string, inventory?: 'all' | 'direct' | 'preferable' | 'direct_fast' | 'direct_fast_extended'): AsyncGenerator<EtgHotelUpdate>
}
```

### ETG request contract note

- `hotel/info/dump` и `hotel/info/incremental_dump` вызываются с JSON body (`language` required by ETG, mapped from validated CMS `locale`; `inventory` optional), а не через query string.

---

## Deliverables

| File | Description |
|------|-------------|
| `cms/src/integrations/etg/utils/zstd-decompressor.ts` | Zstd decompression utility |
| `cms/src/integrations/etg/utils/jsonl-parser.ts` | JSONL streaming parser |
| `cms/src/integrations/etg/utils/batch-processor.ts` | Batch collection utility |
| `cms/src/integrations/etg/utils/dump-downloader.ts` | Combined download + parse |
| `cms/tests/unit/etg/zstd.spec.ts` | Unit tests |

---

## Dependencies

- Phase 1: EtgHttpClient needed for DumpDownloader
- npm package: `fzstd`

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-03-zstd-infrastructure`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-03-zstd-infrastructure
# phase work
git add <files>
git commit -m "phase 03: zstd infrastructure"
git checkout development
git merge --no-ff phase-03-zstd-infrastructure
```

---

## Related

- [Tasks: Phase 3](./phase-03-tasks.md)
- [Phase 1: ETG Core Setup](./phase-01-etg-core-setup.md)

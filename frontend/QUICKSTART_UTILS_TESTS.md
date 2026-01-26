# 🚀 Quick Start — Тесты lib/utils.ts

## Одна команда для запуска

```bash
cd frontend && pnpm vitest run src/lib/utils.spec.ts
```

## Результат

```
✓ Test Files  1 passed (1)
✓ Tests       32 passed (32)
✓ Duration    56ms
```

## Файлы

| Файл                          | Назначение         |
| ----------------------------- | ------------------ |
| `src/lib/utils.spec.ts`       | 32 теста           |
| `TESTING_UTILS_GUIDE.md`      | Полная инструкция  |
| `TESTING_SUMMARY_UTILS.md`    | Отчёт и результаты |
| `CHECKLIST_UTILS_COVERAGE.md` | Чеклист выполнения |

## Что протестировано

✅ **cn()** (8 тестов)  
✅ **currencyData** (9 тестов)  
✅ **localStorageKeys** (6 тестов)  
✅ **initialCurrency** (6 тестов)  
✅ **Интеграция** (3 теста)

## Watch режим

```bash
pnpm vitest watch src/lib/utils.spec.ts
```

---

**Статус:** ✅ ГОТОВО | **Покрытие:** 32/32 тестов | **Успех:** 100%

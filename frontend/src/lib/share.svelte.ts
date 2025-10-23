import type { Currency } from './types';

// используется для хранения и оперирования показателем выбранной валюты
export const activeCurrency = $state<{ value: Currency | null }>({ value: null });

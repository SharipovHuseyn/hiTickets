export function reviewTitle(avg: number | null): string | null {
	if (avg === null || avg === undefined) return null
	if (avg >= 9) return 'Превосходно'
	if (avg >= 8) return 'Очень хорошо'
	if (avg >= 7) return 'Хорошо'
	if (avg >= 6) return 'Неплохо'
	return 'Удовлетворительно'
}

/**
 * Генерирует URL для логотипа авиалинии
 * @param iataCode - IATA код авиалинии (например, "UN", "SU")
 * @param width - Ширина изображения в пикселях (по умолчанию 200)
 * @param height - Высота изображения в пикселях (по умолчанию 200)
 * @returns URL логотипа авиалинии
 */
export function getAirlineLogoUrl(iataCode: string, width: number = 200, height: number = 200): string {
	return `https://img.wway.io/pics/root/${iataCode}@png?exar=1&rs=fit:${width}:${height}`;
}

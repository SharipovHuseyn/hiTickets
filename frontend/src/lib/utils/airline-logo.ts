/**
 * Генерирует URL для логотипа авиалинии
 * @param iataCode - IATA код авиалинии (например, "UN", "SU")
 * @param width - Ширина изображения в пикселях (по умолчанию 200)
 * @param height - Высота изображения в пикселях (по умолчанию 200)
 * @returns URL логотипа авиалинии
 */
export function getAirlineLogoUrl(iataCode: string, width: number = 72, height: number = 72): string {
	return `https://img.avs.io/pics/al_square/${iataCode}@avif?rs=fit:${width}:${height}`;
}


https://img.avs.io/pics/al_square/SU@avif?rs=fit:72:72
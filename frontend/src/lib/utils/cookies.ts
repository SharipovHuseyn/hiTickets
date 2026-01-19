// frontend/src/lib/utils/cookies.ts

/**
 * Получить значение cookie по имени (client-side)
 * 
 * @param name - Имя cookie
 * @returns Значение cookie или null
 */
export function getCookie(name: string): string | null {
	if (typeof document === 'undefined') {
		return null;
	}

	const value = `; ${document.cookie}`;
	const parts = value.split(`; ${name}=`);

	if (parts.length === 2) {
		const cookieValue = parts.pop()?.split(';').shift();
		return cookieValue || null;
	}

	return null;
}

/**
 * Получить IATA код пользователя из cookie
 * 
 * @returns IATA код или null
 */
export function getUserGeoFromCookie(): string | null {
	return getCookie('userGeo');
}

/**
 * Получить полную информацию о геолокации из cookie
 * 
 * @returns Объект с геоданными или null
 */
export function getUserGeoFullFromCookie(): {
	iataCode: string;
	city: string | null;
	country: string | null;
} | null {
	const value = getCookie('userGeoFull');
	if (!value) return null;

	try {
		return JSON.parse(value);
	} catch {
		return null;
	}
}

/**
 * Подсвечивает совпадающий текст в строке
 * @param text - полный текст
 * @param query - поисковый запрос
 * @returns массив частей текста с флагом highlighted
 */
export interface TextPart {
	text: string;
	highlighted: boolean;
}

export function highlightText(text: string, query: string): TextPart[] {
	if (!query || !text) {
		return [{ text, highlighted: false }];
	}

	const lowerText = text.toLowerCase();
	const lowerQuery = query.toLowerCase();
	const index = lowerText.indexOf(lowerQuery);

	if (index === -1) {
		return [{ text, highlighted: false }];
	}

	const parts: TextPart[] = [];

	// Часть до совпадения
	if (index > 0) {
		parts.push({
			text: text.substring(0, index),
			highlighted: false
		});
	}

	// Совпадающая часть
	parts.push({
		text: text.substring(index, index + query.length),
		highlighted: true
	});

	// Часть после совпадения
	if (index + query.length < text.length) {
		parts.push({
			text: text.substring(index + query.length),
			highlighted: false
		});
	}

	return parts;
}

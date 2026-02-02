/**
 * SEO Schema Validation Rules
 * Правила валидации JSON-LD схем для локальной проверки
 */

export interface SchemaRule {
	/** Тип схемы */
	type: string;
	/** Обязательные поля */
	required: string[];
	/** Описание схемы */
	description: string;
}

/**
 * Правила валидации для каждого типа схемы
 */
export const SCHEMA_RULES: Record<string, SchemaRule> = {
	Organization: {
		type: 'Organization',
		required: ['@context', '@type', 'name', 'url', 'inLanguage'],
		description: 'Организация (hitickets.ru)'
	},
	BreadcrumbList: {
		type: 'BreadcrumbList',
		required: ['@context', '@type', 'itemListElement', 'inLanguage'],
		description: 'Навигационная цепочка (breadcrumb)'
	},
	ItemList: {
		type: 'ItemList',
		required: ['@context', '@type', 'name', 'numberOfItems', 'itemListElement', 'inLanguage'],
		description: 'Список элементов (для страниц-списков)'
	},
	FAQPage: {
		type: 'FAQPage',
		required: ['@context', '@type', 'mainEntity', 'inLanguage'],
		description: 'Страница с вопросами-ответами'
	},
	Airline: {
		type: 'Airline',
		required: ['@context', '@type', 'name', 'inLanguage'],
		description: 'Авиакомпания'
	},
	Airport: {
		type: 'Airport',
		required: ['@context', '@type', 'name', 'inLanguage'],
		description: 'Аэропорт'
	},
	City: {
		type: 'City',
		required: ['@context', '@type', 'name', 'inLanguage'],
		description: 'Город'
	},
	Country: {
		type: 'Country',
		required: ['@context', '@type', 'name', 'inLanguage'],
		description: 'Страна'
	},
	WebPage: {
		type: 'WebPage',
		required: ['@context', '@type', 'name', 'url', 'inLanguage'],
		description: 'Веб-страница'
	}
};

/**
 * Валидация одной JSON-LD схемы
 *
 * @param schema - Объект схемы для валидации
 * @returns Объект с результатом валидации
 */
export function validateSchema(schema: unknown): {
	valid: boolean;
	errors: string[];
	warnings: string[];
	type?: string;
} {
	const errors: string[] = [];
	const warnings: string[] = [];

	// Проверка что schema — объект
	if (typeof schema !== 'object' || schema === null) {
		errors.push('Schema must be an object');
		return { valid: false, errors, warnings };
	}

	const schemaObj = schema as Record<string, unknown>;

	// Проверка @context
	if (!schemaObj['@context']) {
		errors.push('Missing required field: @context');
	} else if (schemaObj['@context'] !== 'https://schema.org') {
		errors.push(`Invalid @context: expected "https://schema.org", got "${schemaObj['@context']}"`);
	}

	// Проверка @type
	if (!schemaObj['@type']) {
		errors.push('Missing required field: @type');
		return { valid: false, errors, warnings };
	}

	const schemaType = schemaObj['@type'] as string;
	const rule = SCHEMA_RULES[schemaType];

	if (!rule) {
		warnings.push(`Unknown schema type: ${schemaType}`);
		return { valid: true, errors, warnings, type: schemaType };
	}

	// Проверка обязательных полей
	for (const field of rule.required) {
		if (!(field in schemaObj)) {
			errors.push(`Missing required field for ${schemaType}: ${field}`);
		}
	}

	// Проверка inLanguage
	if (schemaObj.inLanguage && !['ru', 'en'].includes(schemaObj.inLanguage as string)) {
		warnings.push(
			`Invalid inLanguage value: "${schemaObj.inLanguage}" (expected "ru" or "en")`
		);
	}

	// Специфичные проверки для разных типов
	if (schemaType === 'BreadcrumbList') {
		const items = schemaObj.itemListElement;
		if (Array.isArray(items)) {
			items.forEach((item, index) => {
				if (typeof item !== 'object' || !item) return;
				const listItem = item as Record<string, unknown>;

				if (listItem['@type'] !== 'ListItem') {
					errors.push(`BreadcrumbList item ${index} must have @type "ListItem"`);
				}
				if (typeof listItem.position !== 'number') {
					errors.push(`BreadcrumbList item ${index} must have numeric position`);
				}
				if (!listItem.name) {
					errors.push(`BreadcrumbList item ${index} missing name`);
				}
			});
		}
	}

	if (schemaType === 'ItemList') {
		const items = schemaObj.itemListElement;
		if (Array.isArray(items)) {
			if (items.length !== schemaObj.numberOfItems) {
				warnings.push(
					`ItemList numberOfItems (${schemaObj.numberOfItems}) doesn't match actual items (${items.length})`
				);
			}
		}
	}

	if (schemaType === 'FAQPage') {
		const mainEntity = schemaObj.mainEntity;
		if (Array.isArray(mainEntity)) {
			mainEntity.forEach((item, index) => {
				if (typeof item !== 'object' || !item) return;
				const question = item as Record<string, unknown>;

				if (question['@type'] !== 'Question') {
					errors.push(`FAQPage question ${index} must have @type "Question"`);
				}
				if (!question.name) {
					errors.push(`FAQPage question ${index} missing name`);
				}
				if (!question.acceptedAnswer) {
					errors.push(`FAQPage question ${index} missing acceptedAnswer`);
				}
			});
		}
	}

	return {
		valid: errors.length === 0,
		errors,
		warnings,
		type: schemaType
	};
}

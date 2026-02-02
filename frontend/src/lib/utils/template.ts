/**
 * Template variable substitution utility
 * Replaces {{variable}} placeholders with values from data object
 *
 * @example
 * ```ts
 * interpolate("Hello, {{name}}!", { name: "World" })
 * // → "Hello, World!"
 *
 * interpolate("{{city.name}}, {{country}}", { city: { name: "Moscow" }, country: "Russia" })
 * // → "Moscow, Russia"
 *
 * interpolate({ title: "{{name}}", desc: "About {{name}}" }, { name: "Test" })
 * // → { title: "Test", desc: "About Test" }
 * ```
 */

type Primitive = string | number | boolean | null | undefined;
export type RecordValue = Primitive | Record<string, unknown> | unknown[];

/**
 * Get nested value from object by dot notation path
 */
function getNestedValue(obj: Record<string, unknown>, path: string): Primitive {
	const keys = path.split('.');
	let value: unknown = obj;

	for (const key of keys) {
		if (value && typeof value === 'object' && key in value) {
			value = (value as Record<string, unknown>)[key];
		} else {
			return undefined;
		}
	}

	return value as Primitive;
}

/**
 * Replace {{variable}} placeholders in a string
 */
function interpolateString(template: string, data: Record<string, RecordValue>): string {
	return template.replace(/\{\{([^}]+)\}\}/g, (match, key: string) => {
		const trimmedKey = key.trim();
		const value = getNestedValue(data, trimmedKey);

		if (value === undefined || value === null) {
			// Leave placeholder as is when value is missing (fallback strategy)
			return match;
		}

		return String(value);
	});
}

/**
 * Recursively interpolate all string values in an object
 */
function interpolateObject<T extends Record<string, unknown>>(
	template: T,
	data: Record<string, RecordValue>
): T {
	const result: Record<string, unknown> = {};

	for (const [key, value] of Object.entries(template)) {
		if (typeof value === 'string') {
			result[key] = interpolateString(value, data);
		} else if (Array.isArray(value)) {
			result[key] = value.map((item) =>
				typeof item === 'string'
					? interpolateString(item, data)
					: typeof item === 'object' && item !== null
						? interpolateObject(item as Record<string, unknown>, data)
						: item
			);
		} else if (value !== null && typeof value === 'object') {
			result[key] = interpolateObject(value as Record<string, unknown>, data);
		} else {
			result[key] = value;
		}
	}

	return result as T;
}

/**
 * Interpolate template with data values
 *
 * @param template - String template, object, or array to interpolate
 * @param data - Data object with values for substitution
 * @returns Interpolated result with same type as template
 */
export function interpolate<T extends string>(
	template: T,
	data: Record<string, RecordValue>
): string;
export function interpolate<T extends Record<string, unknown>>(
	template: T,
	data: Record<string, RecordValue>
): T;
export function interpolate<T extends unknown[]>(template: T, data: Record<string, RecordValue>): T;
export function interpolate<T extends string | Record<string, unknown> | unknown[]>(
	template: T,
	data: Record<string, RecordValue>
): T {
	if (typeof template === 'string') {
		return interpolateString(template, data) as T;
	}

	if (Array.isArray(template)) {
		return template.map((item) =>
			typeof item === 'string'
				? interpolateString(item, data)
				: typeof item === 'object' && item !== null
					? interpolateObject(item as Record<string, unknown>, data)
					: item
		) as T;
	}

	if (typeof template === 'object' && template !== null) {
		return interpolateObject(template as Record<string, unknown>, data) as T;
	}

	return template;
}

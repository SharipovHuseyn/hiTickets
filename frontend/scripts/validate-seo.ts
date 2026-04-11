#!/usr/bin/env node
/**
 * SEO Validation CLI
 * Локальная валидация JSON-LD structured data
 *
 * Usage:
 *   pnpm validate:seo
 */

import { chromium } from '@playwright/test';
import { validateSchema, SCHEMA_RULES } from './seo-schema-rules.js';

// Список страниц для проверки
const PAGES_TO_CHECK = [
	// Главная страница авиабилетов
	{ url: '/flights', name: 'Flights home' },

	// Страницы-списки
	{ url: '/airlines', name: 'Airlines list' },
	{ url: '/airports', name: 'Airports list' },
	{ url: '/cities', name: 'Cities list' },
	{ url: '/countries', name: 'Countries list' },
	{ url: '/flights/routes', name: 'Routes list' }

	// Detail страницы можно добавить если есть тестовые данные
	// { url: '/airlines/aeroflot/flights', name: 'Airline detail' },
	// { url: '/airports/svo/flights', name: 'Airport detail' },
	// { url: '/cities/moscow/flights', name: 'City detail' },
	// { url: '/countries/russia/flights', name: 'Country detail' }
];

interface ValidationResult {
	page: string;
	schemas: Array<{
		type?: string;
		valid: boolean;
		errors: string[];
		warnings: string[];
	}>;
}

/**
 * Извлекает JSON-LD схемы со страницы
 */
async function extractSchemas(page: any): Promise<unknown[]> {
	return await page.evaluate(() => {
		const scripts = document.querySelectorAll('script[type="application/ld+json"]');
		const schemas: unknown[] = [];

		scripts.forEach((script) => {
			try {
				const content = script.textContent || '';
				const schema = JSON.parse(content);
				schemas.push(schema);
			} catch (e) {
				console.error('Failed to parse JSON-LD:', e);
			}
		});

		return schemas;
	});
}

/**
 * Валидирует все JSON-LD схемы на странице
 */
async function validatePage(
	browser: any,
	baseUrl: string,
	pageConfig: any
): Promise<ValidationResult> {
	const page = await browser.newPage();
	const url = `${baseUrl}${pageConfig.url}`;

	try {
		// Загружаем страницу
		await page.goto(url, { waitUntil: 'networkidle' });

		// Извлекаем JSON-LD схемы
		const schemas = await extractSchemas(page);

		// Валидируем каждую схему
		const results = schemas.map((schema) => validateSchema(schema));

		return {
			page: pageConfig.name,
			schemas: results
		};
	} catch (error) {
		console.error(`Error validating page ${pageConfig.name}:`, error);
		return {
			page: pageConfig.name,
			schemas: []
		};
	} finally {
		await page.close();
	}
}

/**
 * Форматирует и выводит отчёт валидации
 */
function printReport(results: ValidationResult[]) {
	console.log('\n==================================================');
	console.log('         SEO JSON-LD VALIDATION REPORT          ');
	console.log('==================================================\n');

	let totalSchemas = 0;
	let validSchemas = 0;
	let totalErrors = 0;
	let totalWarnings = 0;

	results.forEach((result) => {
		console.log(`📄 Page: ${result.page}`);
		console.log(`   Found ${result.schemas.length} schema(s)\n`);

		if (result.schemas.length === 0) {
			console.log('   ⚠️  No JSON-LD schemas found\n');
			return;
		}

		result.schemas.forEach((schema, index) => {
			totalSchemas++;
			const status = schema.valid ? '✅' : '❌';
			const type = schema.type || 'Unknown';

			console.log(`   ${status} Schema #${index + 1}: ${type}`);

			if (schema.valid) {
				validSchemas++;
			}

			if (schema.errors.length > 0) {
				totalErrors += schema.errors.length;
				console.log('      Errors:');
				schema.errors.forEach((error) => {
					console.log(`        - ${error}`);
				});
			}

			if (schema.warnings.length > 0) {
				totalWarnings += schema.warnings.length;
				console.log('      Warnings:');
				schema.warnings.forEach((warning) => {
					console.log(`        - ${warning}`);
				});
			}

			console.log('');
		});
	});

	console.log('==================================================');
	console.log('                     SUMMARY                      ');
	console.log('==================================================');
	console.log(`Total pages:    ${results.length}`);
	console.log(`Total schemas:  ${totalSchemas}`);
	console.log(
		`Valid schemas:  ${validSchemas} (${totalSchemas > 0 ? Math.round((validSchemas / totalSchemas) * 100) : 0}%)`
	);
	console.log(`Total errors:   ${totalErrors}`);
	console.log(`Total warnings: ${totalWarnings}\n`);

	if (totalErrors === 0 && validSchemas === totalSchemas) {
		console.log('✅ All schemas are valid!\n');
	} else {
		console.log('❌ Some schemas have issues. Please review the report above.\n');
	}
}

/**
 * Main function
 */
async function main() {
	const baseUrl = process.env.BASE_URL || 'http://localhost:5173';

	console.log(`\n🔍 Validating SEO schemas on ${baseUrl}\n`);

	const browser = await chromium.launch();

	try {
		const results: ValidationResult[] = [];

		// Валидируем каждую страницу
		for (const pageConfig of PAGES_TO_CHECK) {
			console.log(`Checking ${pageConfig.name}...`);
			const result = await validatePage(browser, baseUrl, pageConfig);
			results.push(result);
		}

		// Выводим отчёт
		printReport(results);

		// Exit code based on validation results
		const hasErrors = results.some((r) => r.schemas.some((s) => !s.valid));
		process.exit(hasErrors ? 1 : 0);
	} catch (error) {
		console.error('Fatal error during validation:', error);
		process.exit(1);
	} finally {
		await browser.close();
	}
}

main();

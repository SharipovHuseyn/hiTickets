/**
 * SEO Utility Types
 * Типы для работы с SEO метатегами и JSON-LD разметкой
 */

import type { SiteGlobal } from '$lib/server/cms/payload-types';
import type { CmsLocale } from '$lib/server/cms/locale-types';

// Re-export SiteGlobal for convenience
export type { SiteGlobal };

/**
 * SEO Meta Information
 * Структура метаданных страницы для SEO
 */
export interface SeoMeta {
	/** Заголовок страницы (без суффикса, добавляется автоматически) */
	title: string;
	/** Описание страницы */
	description: string;
	/** Канонический URL (генерируется автоматически если не указан) */
	canonical?: string;
	/** Директивы для robots */
	robots?: 'index, follow' | 'noindex, follow' | 'index, nofollow' | 'noindex, nofollow';
	/** Open Graph / Twitter изображение */
	image?: {
		url: string;
		alt?: string;
		width?: number;
		height?: number;
	};
	/** Twitter Card тип */
	twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player';
}

/**
 * JSON-LD Placement
 * Где размещать JSON-LD скрипт: в <head> или <body>
 */
export type JsonLdPlacement = 'head' | 'body';

/**
 * Base Schema Properties
 * Базовые поля для всех JSON-LD схем
 */
interface SchemaBase {
	'@context': 'https://schema.org';
	inLanguage: CmsLocale;
}

/**
 * Organization Schema
 * https://schema.org/Organization
 */
export interface OrganizationSchema extends SchemaBase {
	'@type': 'Organization';
	name: string;
	url: string;
	logo?: string;
	sameAs?: string[]; // Social media links
	contactPoint?: {
		'@type': 'ContactPoint';
		telephone?: string;
		email?: string;
		contactType: string;
	};
}

/**
 * BreadcrumbList Schema
 * https://schema.org/BreadcrumbList
 */
export interface BreadcrumbListSchema extends SchemaBase {
	'@type': 'BreadcrumbList';
	itemListElement: Array<{
		'@type': 'ListItem';
		position: number;
		name: string;
		item?: string; // URL (последний элемент может не иметь item)
	}>;
}

/**
 * ItemList Schema
 * https://schema.org/ItemList
 * Для страниц-списков (airlines, airports, cities, countries)
 */
export interface ItemListSchema extends SchemaBase {
	'@type': 'ItemList';
	name: string;
	numberOfItems: number;
	itemListElement: Array<{
		'@type': 'ListItem';
		position: number;
		name: string;
		url: string;
	}>;
}

/**
 * FAQPage Schema
 * https://schema.org/FAQPage
 */
export interface FAQPageSchema extends SchemaBase {
	'@type': 'FAQPage';
	mainEntity: Array<{
		'@type': 'Question';
		name: string;
		acceptedAnswer: {
			'@type': 'Answer';
			text: string;
		};
	}>;
}

/**
 * Airline Schema
 * https://schema.org/Airline
 */
export interface AirlineSchema extends SchemaBase {
	'@type': 'Airline';
	name: string;
	iataCode?: string;
	url?: string;
	logo?: string;
	description?: string;
}

/**
 * Airport Schema
 * https://schema.org/Airport
 */
export interface AirportSchema extends SchemaBase {
	'@type': 'Airport';
	name: string;
	iataCode?: string;
	address?: {
		'@type': 'PostalAddress';
		addressLocality?: string; // City
		addressCountry?: string; // Country code
	};
	geo?: {
		'@type': 'GeoCoordinates';
		latitude?: number;
		longitude?: number;
	};
}

/**
 * Place Schema (City or Country)
 * https://schema.org/Place
 * https://schema.org/City
 * https://schema.org/Country
 */
export interface PlaceSchema extends SchemaBase {
	'@type': 'City' | 'Country';
	name: string;
	description?: string;
	geo?: {
		'@type': 'GeoCoordinates';
		latitude?: number;
		longitude?: number;
	};
	containedInPlace?: {
		'@type': 'Country';
		name: string;
	};
}

/**
 * WebPage Schema
 * https://schema.org/WebPage
 */
export interface WebPageSchema extends SchemaBase {
	'@type': 'WebPage';
	name: string;
	description?: string;
	url: string;
}

/**
 * Discriminated Union of All JSON-LD Schemas
 */
export type JsonLdSchema =
	| OrganizationSchema
	| BreadcrumbListSchema
	| ItemListSchema
	| FAQPageSchema
	| AirlineSchema
	| AirportSchema
	| PlaceSchema
	| WebPageSchema;

/**
 * Schema with Placement Configuration
 */
export interface SchemaWithPlacement {
	schema: JsonLdSchema;
	placement?: JsonLdPlacement;
}

/**
 * SeoHead Component Props
 */
export interface SeoHeadProps {
	/** Мета-данные страницы */
	meta: SeoMeta;
	/** Глобальные настройки SEO из CMS */
	siteGlobals?: SiteGlobal | null;
	/** Локаль пользователя */
	locale: string;
	/** Контекст для интерполяции шаблонов ({{variable}}) */
	context?: Record<string, unknown>;
	/** JSON-LD схемы для добавления в head */
	schemas?: SchemaWithPlacement[];
}

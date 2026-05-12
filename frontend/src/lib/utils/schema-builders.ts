/**
 * JSON-LD Schema Builders
 * Билдеры для создания JSON-LD схем согласно schema.org
 */

import type { SiteGlobal, Airline, Airport, City, Country } from '$lib/server/cms/payload-types';
import type {
	OrganizationSchema,
	BreadcrumbListSchema,
	ItemListSchema,
	HotelSchema,
	SearchResultsPageSchema,
	FAQPageSchema,
	AirlineSchema,
	AirportSchema,
	PlaceSchema
} from '$lib/types/seo';
import type { HotelSearchCard } from '$lib/types/hotels';
import { mapLocaleToLanguage } from './seo';

/**
 * Build Organization Schema
 *
 * Создаёт схему Organization для всего сайта (обычно размещается в footer)
 * https://schema.org/Organization
 *
 * @param siteGlobals - Глобальные настройки из CMS
 * @param locale - Локаль пользователя
 * @returns Organization schema
 */
export function buildOrganizationSchema(
	siteGlobals: SiteGlobal | null | undefined,
	locale: string
): OrganizationSchema {
	const siteName = siteGlobals?.ogGlobals?.ogSiteName || 'hitickets.ru';
	const siteUrl = 'https://hitickets.ru'; // TODO: получать из env или config

	const schema: OrganizationSchema = {
		'@context': 'https://schema.org',
		'@type': 'Organization',
		name: siteName,
		url: siteUrl,
		inLanguage: mapLocaleToLanguage(locale)
	};

	// Logo
	// TODO: Добавить logo поле в SiteGlobal
	// if (siteGlobals?.logo && typeof siteGlobals.logo === 'object') {
	// 	schema.logo = siteGlobals.logo.url || undefined;
	// }

	// Social media links
	// TODO: Добавить socialLinks поле в SiteGlobal
	// const socialLinks: string[] = [];
	// if (siteGlobals?.socialLinks && Array.isArray(siteGlobals.socialLinks)) {
	// 	siteGlobals.socialLinks.forEach((link: any) => {
	// 		if (typeof link === 'object' && link?.url) {
	// 			socialLinks.push(link.url);
	// 		}
	// 	});
	// }
	// if (socialLinks.length > 0) {
	// 	schema.sameAs = socialLinks;
	// }

	// Contact point (если есть email/phone в globals)
	// TODO: добавить поля contact в SiteGlobal если нужно

	return schema;
}

/**
 * Build Breadcrumb Schema
 *
 * Создаёт навигационную цепочку (breadcrumb)
 * https://schema.org/BreadcrumbList
 *
 * @param segments - Массив сегментов навигации [{name: "Airlines", path: "/airlines"}, ...]
 * @param origin - Origin сайта (например, https://hitickets.ru)
 * @param locale - Локаль пользователя
 * @returns BreadcrumbList schema
 */
export function buildBreadcrumbSchema(
	segments: Array<{ name: string; path?: string }>,
	origin: string,
	locale: string
): BreadcrumbListSchema {
	const cleanOrigin = origin.replace(/\/$/, '');

	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		inLanguage: mapLocaleToLanguage(locale),
		itemListElement: segments.map((segment, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: segment.name,
			// Последний элемент может не иметь URL (текущая страница)
			item: segment.path ? `${cleanOrigin}${segment.path}` : undefined
		}))
	};
}

/**
 * Build ItemList Schema
 *
 * Создаёт список элементов для страниц-списков (airlines, airports, cities, countries)
 * https://schema.org/ItemList
 *
 * @param items - Массив элементов [{name: string, slug: string}, ...]
 * @param listName - Название списка (например, "Airlines", "Airports")
 * @param basePath - Базовый путь для URL элементов (например, "/airlines")
 * @param origin - Origin сайта
 * @param locale - Локаль пользователя
 * @returns ItemList schema
 */
export function buildItemListSchema(
	items: Array<{ name: string; slug: string }>,
	listName: string,
	basePath: string,
	origin: string,
	locale: string
): ItemListSchema {
	const cleanOrigin = origin.replace(/\/$/, '');
	const cleanBasePath = basePath.startsWith('/') ? basePath : `/${basePath}`;

	return {
		'@context': 'https://schema.org',
		'@type': 'ItemList',
		name: listName,
		numberOfItems: items.length,
		inLanguage: mapLocaleToLanguage(locale),
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			url: `${cleanOrigin}${cleanBasePath}/${item.slug}/flights`
		}))
	};
}

/**
 * Build Hotel Schema
 *
 * Создаёт схему Hotel для карточки отеля из SERP.
 */
export function buildHotelSchema(
	card: HotelSearchCard,
	origin: string,
	locale: string
): HotelSchema | null {
	const hotel = card.hotel;

	if (!hotel) {
		return null;
	}

	const name = hotel?.name?.trim();

	if (!name) {
		return null;
	}

	const cleanOrigin = origin.replace(/\/$/, '');
	const schema: HotelSchema = {
		'@context': 'https://schema.org',
		'@type': 'Hotel',
		name,
		url: `${cleanOrigin}/hotels/${card.hid}`,
		inLanguage: mapLocaleToLanguage(locale)
	};

	if (hotel.primaryPhoto) {
		schema.image = hotel.primaryPhoto.startsWith('http')
			? hotel.primaryPhoto
			: `${cleanOrigin}${hotel.primaryPhoto.startsWith('/') ? '' : '/'}${hotel.primaryPhoto}`;
	}

	if (hotel.address) {
		schema.address = {
			'@type': 'PostalAddress',
			streetAddress: hotel.address
		};
	}

	if (hotel.latitude != null && hotel.longitude != null) {
		schema.geo = {
			'@type': 'GeoCoordinates',
			latitude: hotel.latitude,
			longitude: hotel.longitude
		};
	}

	if (card.reviews.averageRating != null && card.reviews.reviewCount != null) {
		schema.aggregateRating = {
			'@type': 'AggregateRating',
			ratingValue: card.reviews.averageRating,
			reviewCount: card.reviews.reviewCount
		};
	}

	if (hotel.starRating != null) {
		schema.starRating = {
			'@type': 'Rating',
			ratingValue: hotel.starRating,
			bestRating: 5
		};
	}

	if (card.rate.price != null && card.rate.currency) {
		schema.offers = {
			'@type': 'Offer',
			price: card.rate.price,
			priceCurrency: card.rate.currency,
			availability: 'https://schema.org/InStock'
		};
	}

	return schema;
}

/**
 * Build Hotel ItemList Schema
 *
 * Создаёт ItemList для страницы результатов поиска отелей.
 */
export function buildHotelItemListSchema(
	items: HotelSearchCard[],
	listName: string,
	origin: string,
	locale: string,
	numberOfItems: number = items.length
): ItemListSchema {
	return {
		'@context': 'https://schema.org',
		'@type': 'ItemList',
		name: listName,
		numberOfItems,
		inLanguage: mapLocaleToLanguage(locale),
		itemListElement: items
			.map((item, index) => {
				const hotelSchema = buildHotelSchema(item, origin, locale);

				if (!hotelSchema) {
					return null;
				}

				return {
					'@type': 'ListItem' as const,
					position: index + 1,
					item: hotelSchema
				};
			})
			.filter((item): item is NonNullable<typeof item> => item !== null)
	};
}

/**
 * Build SearchResultsPage Schema
 *
 * Создаёт корневую схему SearchResultsPage для SERP-страницы.
 */
export function buildSearchResultsPageSchema(
	params: {
		name: string;
		url: string;
		description?: string;
		breadcrumb?: BreadcrumbListSchema;
		mainEntity?: ItemListSchema;
	},
	locale: string
): SearchResultsPageSchema {
	return {
		'@context': 'https://schema.org',
		'@type': 'SearchResultsPage',
		name: params.name,
		url: params.url,
		description: params.description,
		breadcrumb: params.breadcrumb,
		mainEntity: params.mainEntity,
		inLanguage: mapLocaleToLanguage(locale)
	};
}

/**
 * Build FAQPage Schema
 *
 * Создаёт схему FAQ для страниц с вопросами-ответами
 * https://schema.org/FAQPage
 *
 * @param items - Массив вопросов-ответов [{question: string, answer: string}, ...]
 * @param locale - Локаль пользователя
 * @returns FAQPage schema
 */
export function buildFaqSchema(
	items: Array<{ question: string; answer: string }>,
	locale: string
): FAQPageSchema {
	return {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		inLanguage: mapLocaleToLanguage(locale),
		mainEntity: items.map((item) => ({
			'@type': 'Question',
			name: item.question,
			acceptedAnswer: {
				'@type': 'Answer',
				text: item.answer
			}
		}))
	};
}

/**
 * Build Airline Schema
 *
 * Создаёт схему для авиакомпании
 * https://schema.org/Airline
 *
 * @param airline - Данные авиакомпании из CMS
 * @param locale - Локаль пользователя
 * @returns Airline schema
 */
export function buildAirlineSchema(airline: Airline, locale: string): AirlineSchema {
	const schema: AirlineSchema = {
		'@context': 'https://schema.org',
		'@type': 'Airline',
		name: airline.name,
		inLanguage: mapLocaleToLanguage(locale)
	};

	if (airline.iataCode) {
		schema.iataCode = airline.iataCode;
	}

	if (airline.slug) {
		schema.url = `https://hitickets.ru/airlines/${airline.slug}/flights`;
	}

	// Logo из CMS если есть
	// TODO: Добавить logo поле в Airline collection
	// if (airline.logo && typeof airline.logo === 'object') {
	// 	schema.logo = airline.logo.url || undefined;
	// }

	// Description из мета или другого поля
	// TODO: добавить description поле в Airline collection если нужно

	return schema;
}

/**
 * Build Airport Schema
 *
 * Создаёт схему для аэропорта
 * https://schema.org/Airport
 *
 * @param airport - Данные аэропорта из CMS
 * @param locale - Локаль пользователя
 * @returns Airport schema
 */
export function buildAirportSchema(airport: Airport, locale: string): AirportSchema {
	const schema: AirportSchema = {
		'@context': 'https://schema.org',
		'@type': 'Airport',
		name: airport.name,
		inLanguage: mapLocaleToLanguage(locale)
	};

	if (airport.iataCode) {
		schema.iataCode = airport.iataCode;
	}

	// Address
	if (airport.city || airport.country) {
		schema.address = {
			'@type': 'PostalAddress'
		};

		if (airport.city && typeof airport.city === 'object') {
			schema.address.addressLocality = airport.city.name;
		}

		if (airport.country && typeof airport.country === 'object') {
			// TODO: Использовать name или добавить code поле в Country
			schema.address.addressCountry = airport.country.name;
		}
	}

	// Geo coordinates если есть
	if (airport.coordinates?.lat && airport.coordinates?.lon) {
		schema.geo = {
			'@type': 'GeoCoordinates',
			latitude: airport.coordinates.lat,
			longitude: airport.coordinates.lon
		};
	}

	return schema;
}

/**
 * Build Place Schema
 *
 * Создаёт схему для города или страны
 * https://schema.org/City
 * https://schema.org/Country
 *
 * @param entity - Данные города или страны из CMS
 * @param type - Тип сущности ('City' или 'Country')
 * @param locale - Локаль пользователя
 * @returns Place schema
 */
export function buildPlaceSchema(
	entity: City | Country,
	type: 'City' | 'Country',
	locale: string
): PlaceSchema {
	const schema: PlaceSchema = {
		'@context': 'https://schema.org',
		'@type': type,
		name: entity.name,
		inLanguage: mapLocaleToLanguage(locale)
	};

	// Description из мета или другого поля
	// TODO: добавить description поле если нужно

	// Geo coordinates
	if ('coordinates' in entity && entity.coordinates?.lat && entity.coordinates?.lon) {
		schema.geo = {
			'@type': 'GeoCoordinates',
			latitude: entity.coordinates.lat,
			longitude: entity.coordinates.lon
		};
	}

	// Для City - добавляем containedInPlace (Country)
	if (type === 'City' && 'country' in entity && entity.country) {
		const country = typeof entity.country === 'object' ? entity.country : null;
		if (country?.name) {
			schema.containedInPlace = {
				'@type': 'Country',
				name: country.name
			};
		}
	}

	return schema;
}

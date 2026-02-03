import { getAirlineBySlug } from '$lib/server/cms/airlines';
import type { LocaleOption } from '$lib/server/cms/api';
import { findGlobal } from '$lib/server/cms/api';
import { getFlightDirections } from '$lib/server/cms/flights';
import type { NormalizedDirection } from '$lib/server/cms/flights-types';
import cms from '$lib/server/cms/payload';
import type { PageServerLoad } from './$types';

// ============================================
// Helper Types
// ============================================

interface CityDestination {
	iataCode: string;
	name: string | null;
	minPrice: number;
}

interface CountryDestination {
	iataCode: string;
	name: string | null;
	minPrice: number;
}

interface AirportDestination {
	iataCode: string;
	name: string | null;
	minPrice: number;
}

interface PopularDestination {
	origin: {
		iataCode: string;
		name: string | null;
	};
	destination: {
		iataCode: string;
		name: string | null;
	};
	price: number;
}

// ============================================
// Helper Functions
// ============================================

/**
 * Aggregates flight data by cities, countries, and airports
 * Extracts unique destinations with minimum prices
 *
 * Note: Flight data already enriched by CMS with city/airport/airline names
 * Countries require additional enrichment via Cities collection
 */
async function aggregateDestinations(
	flights: NormalizedDirection[],
	locale: 'ru' | 'en'
): Promise<{
	cities: CityDestination[];
	countries: CountryDestination[];
	airports: AirportDestination[];
}> {
	const cityMap = new Map<string, CityDestination>();
	const countryMap = new Map<string, CountryDestination>();
	const airportMap = new Map<string, AirportDestination>();

	// Collect unique destination codes
	const destinationCodes = new Set<string>();

	for (const flight of flights) {
		const destCode = flight.destination.code;
		const destName = flight.destination.name;

		destinationCodes.add(destCode);

		// Aggregate airports
		const existingAirport = airportMap.get(destCode);
		if (!existingAirport || flight.price < existingAirport.minPrice) {
			airportMap.set(destCode, {
				iataCode: destCode,
				name: destName,
				minPrice: flight.price
			});
		}

		// Aggregate cities (destination already enriched with city name)
		const existingCity = cityMap.get(destCode);
		if (!existingCity || flight.price < existingCity.minPrice) {
			cityMap.set(destCode, {
				iataCode: destCode,
				name: destName,
				minPrice: flight.price
			});
		}
	}

	// Enrich with country data via Cities collection
	if (destinationCodes.size > 0) {
		try {
			const citiesWithCountries = await cms.find({
				collection: 'cities',
				where: {
					iataCode: {
						in: Array.from(destinationCodes)
					}
				},
				locale,
				depth: 2, // Populate country relationship
				limit: destinationCodes.size
			});

			// Extract country data from cities
			for (const city of citiesWithCountries.docs) {
				if (!city.country || typeof city.country !== 'object') continue;

				const country = city.country as { isoCode?: string; name?: string };
				if (!country.isoCode || !country.name) continue;

				// Find minimum price for this country
				const cityPrice = cityMap.get(city.iataCode)?.minPrice;
				if (cityPrice === undefined) continue;

				const existingCountry = countryMap.get(country.isoCode);
				if (!existingCountry || cityPrice < existingCountry.minPrice) {
					countryMap.set(country.isoCode, {
						iataCode: country.isoCode,
						name: country.name,
						minPrice: cityPrice
					});
				}
			}

			console.log(
				`[AIRLINE_FLIGHTS] Enriched ${countryMap.size} countries from ${citiesWithCountries.docs.length} cities`
			);
		} catch (error) {
			console.error('[AIRLINE_FLIGHTS] Error enriching countries:', error);
		}
	}

	return {
		cities: Array.from(cityMap.values()).sort((a, b) => a.minPrice - b.minPrice),
		countries: Array.from(countryMap.values()).sort((a, b) => a.minPrice - b.minPrice),
		airports: Array.from(airportMap.values()).sort((a, b) => a.minPrice - b.minPrice)
	};
}

/**
 * Formats flights as popular destinations
 */
function formatPopularDestinations(
	flights: NormalizedDirection[],
	limit: number = 20
): PopularDestination[] {
	return flights.slice(0, limit).map((flight) => ({
		origin: {
			iataCode: flight.origin.code,
			name: flight.origin.name
		},
		destination: {
			iataCode: flight.destination.code,
			name: flight.destination.name
		},
		price: flight.price
	}));
}

// ============================================
// Page Loader
// ============================================

export const load: PageServerLoad = async (event) => {
	const { params, locals } = event;
	const { currency, locale } = locals.userPrefs;
	const userGeo = locals.userGeo;

	// 1. Load airline data from CMS
	const airline = await getAirlineBySlug(params.slug, locale as LocaleOption);

	if (!airline?.docs?.[0]) {
		return {
			airline: null,
			flights: { success: false, data: [] },
			popularDestinations: [],
			cities: [],
			countries: [],
			airports: [],
			airlinesPageData: null,
			userGeo,
			userPrefs: locals.userPrefs
		};
	}

	const airlineData = airline.docs[0];

	// 2. Load global AirlinesFlightsPage data from CMS
	let airlinesPageData = null;
	try {
		airlinesPageData = await cms.findGlobal({
			slug: 'airlines-flights-page',
			locale: locale as 'ru' | 'en'
		});
	} catch (error) {
		console.error('[AIRLINE_FLIGHTS] Error loading global page data:', error);
	}

	// 3. Calculate departure date (today + 7 days)
	const departDate = new Date();
	departDate.setDate(departDate.getDate() + 7);
	const departDateStr = departDate.toISOString().split('T')[0]; // YYYY-MM-DD

	// 4. Fetch flights from user's location with this airline
	let flights;
	let allAirlineFlights: NormalizedDirection[] = [];

	try {
		// Запрашиваем направления ИЗ города пользователя
		// CMS endpoint: origin only → направления ИЗ города
		flights = await getFlightDirections({
			origin: userGeo.iataCode,
			direct: false, // Include all flights (direct and with transfers)
			departDate: departDateStr,
			currency,
			locale: locale as 'ru' | 'en',
			limit: 200 // Get more results to filter by airline
		});

		if (flights.success && flights.data) {
			// Filter flights for this specific airline
			allAirlineFlights = flights.data.filter(
				(flight) => flight.airline?.code === airlineData.iataCode
			);

			console.log(
				`[AIRLINE_FLIGHTS] Loaded ${allAirlineFlights.length} flights for airline ${airlineData.iataCode} out of ${flights.data.length} total`
			);
		}
	} catch (error) {
		console.error('[AIRLINE_FLIGHTS] Error loading flights:', error);
		flights = { success: false, error: { message: 'Не удалось загрузить рейсы' } };
	}

	// 5. Aggregate destinations by cities, countries, airports
	const destinations = await aggregateDestinations(allAirlineFlights, locale as 'ru' | 'en');

	// 6. Format popular destinations
	const popularDestinations = formatPopularDestinations(allAirlineFlights);

	// 7. Загрузить данные страницы airlines-flights-page
	let pageData = null;
	try {
		const validLocale = (locals.userPrefs?.locale || 'ru') as 'ru' | 'en';
		pageData = await findGlobal('airlines-flights-page', {
			locale: validLocale
		});
		console.log('[airlines/[slug]/flights] Airlines flights page data loaded');
	} catch (error) {
		console.error('[airlines/[slug]/flights] Error loading page data:', error);
	}

	// 8. Return all data
	return {
		airline: airlineData,
		flights: {
			...flights,
			data: allAirlineFlights // Return only filtered airline flights
		},
		popularDestinations,
		cities: destinations.cities,
		countries: destinations.countries,
		airports: destinations.airports,
		airlinesPageData,
		pageData,
		userGeo,
		userPrefs: locals.userPrefs
	};
};
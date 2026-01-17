import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { userGeo } = parentData;
	const country = data.country;

	// Детальная страница страны: from = геолокация, to = столица страны
	return {
		...data,
		searchForm: {
			from: userGeo
				? {
						name: userGeo.city,
						iataCode: userGeo.iataCode
					}
				: null,
			to: country?.capital
				? {
						name: country.capital.name,
						iataCode: country.capital.iataCode
					}
				: null
		}
	};
};

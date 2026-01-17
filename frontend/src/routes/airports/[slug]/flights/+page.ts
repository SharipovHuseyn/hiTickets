import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { userGeo } = parentData;
	const airport = data.airport;

	// Детальная страница аэропорта: from = геолокация, to = аэропорт
	return {
		...data,
		searchForm: {
			from: userGeo
				? {
						name: userGeo.city,
						iataCode: userGeo.iataCode
					}
				: null,
			to: airport
				? {
						name: airport.name,
						iataCode: airport.iataCode
					}
				: null
		}
	};
};

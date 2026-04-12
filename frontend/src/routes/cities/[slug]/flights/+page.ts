import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { userGeo } = parentData;
	const city = data.pageData;

	// Детальная страница города: from = геолокация, to = город
	return {
		...data,
		searchForm: {
			from: userGeo
				? {
						name: userGeo.city,
						iataCode: userGeo.iataCode
					}
				: null,
			to: city
				? {
						name: city.name,
						iataCode: city.iataCode
					}
				: null
		}
	};
};

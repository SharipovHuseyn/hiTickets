import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { userGeo } = parentData;

	// Детальная страница авиакомпании: from = геолокация, to = пусто (только рейсы конкретной авиакомпании)
	return {
		...data,
		searchForm: {
			from: userGeo
				? {
						name: userGeo.city,
						iataCode: userGeo.iataCode
					}
				: null,
			to: null
		}
	};
};

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { userGeo } = parentData;

	// Страница списка авиакомпаний: from = геолокация, to = пусто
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

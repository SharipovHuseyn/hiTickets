import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { userGeo } = parentData;

	// Детальная страница страны: from = геолокация, to = столица страны
	return {
		...data,
		searchForm: userGeo
			? {
					from: {
						name: userGeo.city,
						iataCode: userGeo.iataCode
					},
					to: data.searchFormData?.to ?? null
				}
			: null
	};
};

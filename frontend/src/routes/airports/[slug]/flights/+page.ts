import type { PageLoad } from './$types';

export const load: PageLoad = async ({ data }) => {
	// Server data already contains searchFormData, just pass through
	return data;
};

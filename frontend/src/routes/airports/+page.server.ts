import { getAirportsSlugs } from '$lib/server/cms/airport';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
   const slugs = await getAirportsSlugs();
   // console.debug('[LOAD] Airports slugs:', slugs.docs);
   return {
     slugs
   };
};
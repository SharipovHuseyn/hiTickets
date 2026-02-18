import type { CalendarFetchParams } from '$lib/api/calendar-client';
import type { CmsLocale } from '$lib/server/cms/locale-types';
import type { FilterType } from '$lib/types/tickets-calendar';

interface BuildCalendarFetchParamsInput {
	origin: string;
	destination: string;
	currentDate: Date;
	filterType: FilterType;
	currency?: string;
	locale?: CmsLocale;
}

/**
 * Builds request params for monthly calendar loading.
 * Keeps backward-compatible month string and also provides year/monthNumber.
 */
export function buildCalendarFetchParams(
	input: BuildCalendarFetchParamsInput
): CalendarFetchParams {
	const year = input.currentDate.getFullYear();
	const monthNumber = input.currentDate.getMonth() + 1;
	const month = `${year}-${String(monthNumber).padStart(2, '0')}`;

	return {
		origin: input.origin,
		destination: input.destination,
		month,
		year,
		monthNumber,
		filterType: input.filterType,
		currency: input.currency,
		locale: input.locale
	};
}

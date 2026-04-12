<script lang="ts">
	import type { Airport, City, Country } from '../../server/cms/payload-types';
	import IconClocks45 from '../icons/IconClocks45.svelte';
	import IconMoonFilled45 from '../icons/IconMoonFilled45.svelte';
	import IconRouteAndPoints from '../icons/IconRouteAndPoints.svelte';
	import IconSunFilled45 from '../icons/IconSunFilled45.svelte';
	import IconAirplane45 from '$lib/components/icons/IconAirplane45.svelte';
	import IconAirplateWithClock from '$lib/components/icons/IconAirplateWithClock.svelte';
	import IconArrowDownWithPercent from '$lib/components/icons/IconArrowDownWithPercent.svelte';
	import IconCurrencySymbolCircle from '$lib/components/icons/IconCurrencySymbolCircle.svelte';
	import StatGridItem from './StatGridItem.svelte';

	let { airport }: { airport: Airport } = $props();

	const airportCountry = $derived(
		typeof airport?.country === 'object' && airport.country !== null
			? (airport.country as Country)
			: null
	);

	const airportCity = $derived(
		typeof airport?.city === 'object' && airport.city !== null ? (airport.city as City) : null
	);

	const airportStatistics = $derived(airport.statistics ?? {});
</script>

<div class="grid grid-cols-4 gap-8">
	<StatGridItem
		Icon={IconAirplane45}
		title={airportCountry?.name ?? '-'}
		subtitle="Страна аэропорта"
	/>
	<StatGridItem
		Icon={IconRouteAndPoints}
		title={airportCity?.name ?? '-'}
		subtitle="Город аэропорта"
	/>
	<StatGridItem
		Icon={IconClocks45}
		title={airport?.iataCode.toUpperCase() ?? '-'}
		subtitle="IATA"
	/>
	<StatGridItem
		Icon={IconAirplateWithClock}
		title={airport.statistics?.citiesCount ?? '-'}
		subtitle={`городов летают в ${airport?.iataCode ?? '-'}`}
	/>
	<StatGridItem
		Icon={IconArrowDownWithPercent}
		title={airport.statistics?.airlinesCount ?? '-'}
		subtitle={`Авиакомпании летящие в ${airport?.iataCode ?? '-'}`}
	/>
	<StatGridItem
		Icon={IconCurrencySymbolCircle}
		title={airport.statistics?.directFlightsFrom ?? '-'}
		subtitle={`Прямые рейсы из ${airport?.name ?? '-'}`}
	/>
	<StatGridItem
		Icon={IconSunFilled45}
		title={airport.statistics?.directFlightsTo ?? '-'}
		subtitle={`Прямые рейсы в ${airport?.name ?? '-'}`}
	/>
	<StatGridItem
		Icon={IconMoonFilled45}
		title={airport.statistics?.citiesCount ?? '-'}
		subtitle={`городов летают в ${airport?.iataCode ?? '-'}`}
	/>
</div>

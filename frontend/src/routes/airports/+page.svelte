<script lang="ts">
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import InfoBlockSEO from '$lib/components/MainPageSeoBlock.svelte';
	import AirportCard from '$lib/components/MicroCards/AirportCard.svelte';
	import MicroCardsGrid from '$lib/components/MicroCards/MicroCardsGrid.svelte';
	import PageTitle from '$lib/components/PageTitle.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import SearchSimple from '$lib/components/SearchFormSimple/SearchSimple.svelte';
	import SectionRoot from '$lib/components/SectionRoot.svelte';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();

	let selectedChar = $state<string>('');
	let searchValue = $state<string>('');
	const airportData = [
		{ name: 'Авалон', city: 'Мельбурн' },
		{ name: 'Аванг', city: 'Котабато' },
		{ name: 'Акрон-Кантон', city: 'Акрон' },
		{ name: 'Аль-Мактум', city: 'Дубай' },
		{ name: 'Авалон', city: 'Мельбурн' },
		{ name: 'Аванг', city: 'Котабато' },
		{ name: 'Акрон-Кантон', city: 'Акрон' },
		{ name: 'Аль-Мактум', city: 'Дубай' },
		{ name: 'Авалон', city: 'Мельбурн' },
		{ name: 'Аванг', city: 'Котабато' },
		{ name: 'Акрон-Кантон', city: 'Акрон' },
		{ name: 'Аль-Мактум', city: 'Дубай' }
	];

	let seoData = {
		title: 'Аэропорты — ворота в мир, где начинаются путешествия',
		content:
			'Аэропорты — это место, где начинаются и заканчиваются наши приключения. Сюда мы приезжаем в предвкушении новых маршрутов и возвращаемся с яркими воспоминаниями. Сегодня это не просто пересадочные узлы, а лицо городов и стран — именно здесь складывается первое впечатление о месте. От крупнейших европейских хабов до самых отдалённых взлётных полос, включая даже Антарктиду, — аэропорты соединяют мир. Куда бы вы ни летели, ваш путь всегда начинается с них.'
	};
</script>

<main
	class="tablet:px-5 tablet:space-y-13.75 desktop:px-0 desktop:pt-20 mx-auto flex flex-col space-y-20 px-4 pt-12"
>
	<PageTitle title="Все аэропорты мира" />
	<SectionRoot className="flex flex-col gap-6.25">
		<SearchSimple placeholder={'Укажите название или IATA-код аэропорта'} bind:value={searchValue}
		></SearchSimple>
		<AlphabetFilter bind:selectedValue={selectedChar}></AlphabetFilter>
		<MicroCardsGrid>
			{#each airportData as airport}
				<AirportCard airportCity={airport.city} airportName={airport.name} />
			{/each}
		</MicroCardsGrid>
		<GhostButton className="self-center">Показать еще</GhostButton>
	</SectionRoot>
	<SectionRoot>
		<PictureSeoBlock title={seoData.title} content={seoData.content} imgUrl="seo-placeholder.png" imgAlt={seoData.title}></PictureSeoBlock>
	</SectionRoot>
</main>

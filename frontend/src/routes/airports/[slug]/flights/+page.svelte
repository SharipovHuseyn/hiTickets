<script lang="ts">
	import Breadcrumbs from '$lib/components/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import IconChevronDown from '$lib/components/icons/IconChevronDown.svelte';
	import InfoButton from '$lib/components/InfoButton.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import PageTitle from '$lib/components/PageTitle.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import SearchButton from '$lib/components/SearchButton.svelte';
	import SearchTicketsButton from '$lib/components/SearchTicketsButton.svelte';
	import SectionRoot from '$lib/components/SectionRoot.svelte';
	import SectionTitle from '$lib/components/SectionTitle.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import {
		airlines,
		airports,
		cities,
		countries,
		routes,
		seoDataAirports,
		seoDataAirportSherem
	} from '$lib/placeholder.data';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();

	let selectedChar = $state<string>('');
	let searchValue = $state<string>('');

	const flightNavItems = [countries, cities, airlines, airports, routes];
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error}/>
	{/snippet}
	<MainRoot>
	<SectionRoot className="flex justify-center">
		<PageTitle
			title={`Онлайн табло аэропорта ${data.slug}: вылет и прилет`}
			subTitle="Здесь вы можете просмотреть актуальное расписание рейсов в {data.slug} и из него. Узнайте точное время вылета и прилёта, сравните предложения разных авиакомпаний и спланируйте поездку заранее. Все данные обновляются в реальном времени, а подробная информация о задержках и отменах рейсов доступна на официальном сайте аэропорта."
		/>
	</SectionRoot>
	<SectionRoot>
		<iframe
			title="Онлайн табло аэропорта"
			frameborder="0"
			style="border-radius: 13px; overflow: hidden; border: 0; width: 100%; height: 302px;"
			src="https://rasp.yandex.ru/informers/station/9623581/?size=5&amp;color=1&amp;type=tablo"
		></iframe>
	</SectionRoot>
	<SectionRoot>
		<h3 class="text-22 tablet:text-23 desktop:text-29 mb-5 text-center">
			Авиабилеты из аэропорта {data.slug} ({data.slug})
		</h3>
		<ul class="mb-7.5 flex max-w-full justify-center gap-2.5 overflow-x-auto">
			<li>
				<button
					type="button"
					class="rounded-default hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke transition-default px-4.5 h-10 border border-white bg-white"
					>На ближайшие даты</button
				>
			</li>
			<li>
				<button
					type="button"
					class="rounded-default hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke transition-default px-4.5 h-10 border border-white bg-white"
					>Самые дешевые</button
				>
			</li>
			<li>
				<button
					type="button"
					class="rounded-default hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke transition-default px-4.5 h-10 border border-white bg-white"
					>Прямые рейсы</button
				>
			</li>
		</ul>

		<ul class="mb-3">
			<li>
				<div class="p-7.5 rounded-default flex bg-white">
					<div class="w-1/7 flex flex-col">
						<span>ЛОГО</span>
						<div class="text-sm">
							<span class="font-medium">EasyJet</span>
							<span class="text-gray-500">U2</span>
						</div>
					</div>
					<div class="me-10 flex grow flex-col">
						<div class="text-29 border-b-gray-82/20 flex justify-between border-b font-medium">
							<span>19:15</span>
							<span>8:30</span>
						</div>
						<div class="flex justify-between text-gray-500">
							<span>19 мая, ср</span>
							<span>20 мая, чт</span>
						</div>
						<div class="flex justify-between text-gray-500">
							<span>Москва, Шереметьево</span>
							<span>Пхукет, Пхукет</span>
						</div>
					</div>
					<div class="border-l-gray-82/20 w-2/7 flex flex-col items-end border-l">
						<div><span class="text-28 font-medium">от 21 135 ₽</span></div>
						<div class="flex items-end gap-2">
							<InfoButton />
							<SearchTicketsButton className="h-[37px] tablet:h-12.5 desktop:h-12.5"
								>Найти билеты</SearchTicketsButton
							>
						</div>
					</div>
				</div>
			</li>
		</ul>
		<div
			class="rounded-default inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 bg-white font-medium"
		>
			<span>Показать ещё</span><IconChevronDown />
		</div>
	</SectionRoot>
	<SectionRoot className="bg-white rounded-default px-11.25 py-10">
		<SectionTitle title="Аэропорт Шереметьево (SVO)" classTitle="mb-5"/>
        <div class="grid grid-cols-4 gap-8">
            <div class="group border border-gray-100 rounded-default p-4 desktop:h-[200px] flex flex-col">
                <span class="mb-8">ICON</span>
                <span class="group-hover:text-accent-blue font-semibold text-31 mb-1">Россия</span>
                <span>Страна аэропорта</span>
            </div>
            <div class="group border border-gray-100 rounded-default p-4 desktop:h-[200px] flex flex-col">
                <span class="mb-8">ICON</span>
                <span class="group-hover:text-accent-blue font-semibold text-31 mb-1">Москва</span>
                <span>Город аэропорта</span>
            </div>
            <div class="group border border-gray-100 rounded-default p-4 desktop:h-[200px] flex flex-col">
                <span class="mb-8">ICON</span>
                <span class="group-hover:text-accent-blue font-semibold text-31 mb-1">SVO</span>
                <span>IATA</span>
            </div>
            <div class="group border border-gray-100 rounded-default p-4 desktop:h-[200px] flex flex-col">
                <span class="mb-8">ICON</span>
                <span class="group-hover:text-accent-blue font-semibold text-31 mb-1">68</span>
                <span>стран летают в SVO</span>
            </div>
            <div class="group border border-gray-100 rounded-default p-4 desktop:h-[200px] flex flex-col">
                <span class="mb-8">ICON</span>
                <span class="group-hover:text-accent-blue font-semibold text-31 mb-1">36</span>
                <span>Авиакомпании летящие в SVO</span>
            </div>
            <div class="group border border-gray-100 rounded-default p-4 desktop:h-[200px] flex flex-col">
                <span class="mb-8">ICON</span>
                <span class="group-hover:text-accent-blue font-semibold text-31 mb-1">230</span>
                <span>Прямые рейсы из Шереметьево</span>
            </div>
            <div class="group border border-gray-100 rounded-default p-4 desktop:h-[200px] flex flex-col">
                <span class="mb-8">ICON</span>
                <span class="group-hover:text-accent-blue font-semibold text-31 mb-1">194</span>
                <span>Прямые рейсы в Шереметьево</span>
            </div>
            <div class="group border border-gray-100 rounded-default p-4 desktop:h-[200px] flex flex-col">
                <span class="mb-8">ICON</span>
                <span class="group-hover:text-accent-blue font-semibold text-31 mb-1">139</span>
                <span>городов летают в SVO</span>
            </div>
        </div>
	</SectionRoot>
	<SectionRoot>
		<PictureSeoBlock
			title={seoDataAirportSherem.title}
			content={seoDataAirportSherem.content}
			imgUrl={seoDataAirportSherem.imgUrl}
			imgAlt={seoDataAirportSherem.imgAlt}
		></PictureSeoBlock>
	</SectionRoot>
	<SectionRoot>
		<FlightsNavigationBlock menuData={flightNavItems} />
	</SectionRoot>
	<SectionRoot className="mb-6.75">
		<Breadcrumbs
			items={[
				{ label: 'Главная', href: '/flights', current: false },
				{ label: 'Аэропорты', href: '/', current: true }
			]}
		/>
	</SectionRoot>
	</MainRoot>
</svelte:boundary>

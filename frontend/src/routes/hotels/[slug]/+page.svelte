<script lang="ts">
	import { page } from '$app/state';
	import { SeoHead } from '$lib/components/seo';
	import IconBlueCopy from '$lib/components/icons/IconBlueCopy.svelte';
	import IconBluePinPoint from '$lib/components/icons/IconBluePinPoint.svelte';
	import { buildBreadcrumbSchema } from '$lib/utils/schema-builders';
	import { cn } from '$lib/utils';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[
				{ name: 'Главная', path: '/' },
				{ name: 'Отели', path: '/hotels' },
				{ name: data.pageData?.hero?.title || data.slug || 'Отель' }
			],
			page.url.origin,
			data.locale || 'ru'
		)
	);

	let count = 12;

	const reviews = [
		{
			rating: 5,
			author: 'Иван Иванов',
			date: '2024-01-01',
			text: 'Отличный отель, все было как задумано.'
		},
		{
			rating: 4,
			author: 'Мария Петрова',
			date: '2024-01-02',
			text: 'Хороший отель, но дорого.'
		}
	];
</script>

<SeoHead
	meta={{
		title: data.pageData?.meta?.title || data.pageData?.hero?.title || 'Отель',
		description: data.pageData?.meta?.description || 'Подробная информация об отеле и бронировании',
		robots: data.pageData?.meta?.robots ?? undefined
	}}
	siteGlobals={data.siteGlobals}
	locale={data.locale || 'ru'}
	schemas={[{ schema: breadcrumbSchema }]}
/>

<main class="container mx-auto px-4 py-8">
	<div class="flex flex-col gap-8 lg:flex-row">
		<div class="flex flex-1 flex-col gap-8">
			<div class="flex h-[174px] flex-row items-start gap-10 rounded-[20px] bg-white p-2">
				<button
					class="flex h-full w-14 flex-row items-center justify-center gap-2.5 rounded-[10px] bg-[#F0F2F6] px-4 py-2.5 transition-colors hover:bg-gray-200"
					aria-label="Назад к поиску"
				>
					<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
						<mask id="mask0_1989_56679" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16">
							<rect x="16" y="16" width="16" height="16" transform="rotate(180 16 16)" fill="#D9D9D9" />
						</mask>
						<g mask="url(#mask0_1989_56679)">
							<path d="M10.6502 1.3333L11.8335 2.51663L6.35016 7.99996L11.8335 13.4833L10.6502 14.6666L3.9835 7.99996L10.6502 1.3333Z" fill="#989898" />
						</g>
					</svg>
				</button>
				<div class="flex flex-col pt-4">
					<div class="mb-1 flex flex-row items-center gap-2">
						<div class="flex text-yellow-400">
							{#each Array(5) as _}
								<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
									<path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
								</svg>
							{/each}
						</div>
						<span class="text-sm text-gray-600">Курортный отель</span>
					</div>
					<h1 class="text-37 leading-[1.2] font-medium text-[#1D1D1B]" style="font-family: Roboto, sans-serif;">Название отеля</h1>
				</div>
			</div>
			<section class="grid h-[427px] w-full grid-cols-[1fr_1fr] flex-row items-start gap-2 self-stretch overflow-hidden">
				<div class="h-full w-full rounded-[15px] bg-[#D7D7D7]"></div>
				<div class="grid grid-cols-2 grid-rows-2 gap-2">
					<div class="rounded-[15px] bg-[#D7D7D7]"></div>
					<div class="rounded-[15px] bg-[#D7D7D7]"></div>
					<div class="rounded-[15px] bg-[#D7D7D7]"></div>
					<button class="group relative h-[210px] overflow-hidden rounded-[15px] bg-[#D7D7D7]"><div class="absolute inset-0 flex flex-row items-center justify-center bg-black/30 p-[68px_56px] font-medium text-white transition-colors hover:bg-black/40">Ещё {count} фото</div></button>
				</div>
			</section>
			<div class="grid grid-cols-1 gap-4 desktop:hidden">
				<section class="grid w-full grid-cols-1 rounded-[15px] bg-white p-2.5 pb-0">
					<div class="h-30 rounded-[10px] bg-gray-200 p-2"></div>
					<div class="flex items-center gap-2.5 py-[15px]"><span><IconBluePinPoint /></span><div class="flex w-full justify-between gap-4"><div class="flex flex-col gap-1"><span>333 Patak Road, Пхукет</span><span class="text-sm text-gray-500">3 км от центра</span></div><button><IconBlueCopy /></button></div></div>
				</section>
				<section class="grid w-full grid-cols-1 rounded-[15px] bg-white pb-4">
					<div class="flex flex-col gap-2.5 border-b border-b-gray-200 px-5 py-4"><span class="font-semibold">Заезд</span><div class="flex gap-7"><span class="text-[18px] font-medium text-accent-blue">17 янв 2026, сб</span><span class="rounded-[40px] bg-gray-bg px-3 py-0.5">с 16:00</span></div></div>
					<div class="flex flex-col gap-2.5 border-b border-b-gray-200 px-5 py-4"><span class="font-semibold">Отъезд</span><div class="flex gap-7"><span class="text-[18px] font-medium text-accent-blue">17 янв 2026, сб</span><span class="rounded-[40px] bg-gray-bg px-3 py-0.5">с 16:00</span></div></div>
					<div class="flex items-center gap-2.5 px-5 py-4"><span class="">1 номер для 2 гостей (7 ночей)</span></div>
					<div class="flex flex-col gap-2.5 px-5 pt-2.5"><button class="flex items-center justify-between rounded-[10px] bg-[#EAF2FF] px-4 py-3.75 text-accent-blue"><span>Изменить</span><span><svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><mask id="mask0_2026_50720" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20"><rect width="20" height="20" fill="#D9D9D9" /></mask><g mask="url(#mask0_2026_50720)"><path d="M6.68717 18.3333L5.20801 16.8541L12.0622 9.99996L5.20801 3.14579L6.68717 1.66663L15.0205 9.99996L6.68717 18.3333Z" fill="#1A63FF" /></g></svg></span></button></div>
				</section>
				<section class="grid w-full grid-cols-1 gap-4 rounded-[15px] bg-white p-4"><div class="grid grid-cols-1 gap-1.5"><span class="text-[26px] font-medium">от 4 000₽</span><span class="text-gray-600">за ночь для 2 гостей</span></div><button class="w-full rounded-[9px] bg-accent-blue p-5 text-white">Выбрать номер</button></section>
			</div>
			<section class="mt-4">{#each reviews as review}<div></div>{/each}</section>
			<section class="mt-4"></section>
			<section class="mt-4"></section>
		</div>
		<div class="hidden w-full shrink-0 flex-col gap-2 desktop:flex lg:w-[389px]">
			<section class="grid w-full grid-cols-1 rounded-[15px] bg-white p-2.5 pb-0"><div class="h-30 rounded-[10px] bg-gray-200 p-2"></div><div class="flex items-center gap-2.5 py-[15px]"><span><IconBluePinPoint /></span><div class="flex w-full justify-between gap-4"><div class="flex flex-col gap-1"><span>333 Patak Road, Пхукет</span><span class="text-sm text-gray-500">3 км от центра</span></div><button><IconBlueCopy /></button></div></div></section>
			<section class="grid w-full grid-cols-1 rounded-[15px] bg-white pb-4"><div class="flex flex-col gap-2.5 border-b border-b-gray-200 px-5 py-4"><span class="font-semibold">Заезд</span><div class="flex gap-7"><span class="text-[18px] font-medium text-accent-blue">17 янв 2026, сб</span><span class="rounded-[40px] bg-gray-bg px-3 py-0.5">с 16:00</span></div></div><div class="flex flex-col gap-2.5 border-b border-b-gray-200 px-5 py-4"><span class="font-semibold">Отъезд</span><div class="flex gap-7"><span class="text-[18px] font-medium text-accent-blue">17 янв 2026, сб</span><span class="rounded-[40px] bg-gray-bg px-3 py-0.5">с 16:00</span></div></div><div class="flex items-center gap-2.5 px-5 py-4"><span class="">1 номер для 2 гостей (7 ночей)</span></div><div class="flex flex-col gap-2.5 px-5 pt-2.5"><button class="flex items-center justify-between rounded-[10px] bg-[#EAF2FF] px-4 py-3.75 text-accent-blue"><span>Изменить</span><span><svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><mask id="mask0_2026_50720" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20"><rect width="20" height="20" fill="#D9D9D9" /></mask><g mask="url(#mask0_2026_50720)"><path d="M6.68717 18.3333L5.20801 16.8541L12.0622 9.99996L5.20801 3.14579L6.68717 1.66663L15.0205 9.99996L6.68717 18.3333Z" fill="#1A63FF" /></g></svg></span></button></div></section>
			<section class="grid w-full grid-cols-1 gap-4 rounded-[15px] bg-white p-4"><div class="grid grid-cols-1 gap-1.5"><span class="text-[26px] font-medium">от 4 000₽</span><span class="text-gray-600">за ночь для 2 гостей</span></div><button class="w-full rounded-[9px] bg-accent-blue p-5 text-white">Выбрать номер</button></section>
		</div>
	</div>
</main>
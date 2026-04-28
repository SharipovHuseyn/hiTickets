<script lang="ts">
	import DataViewSection from '$lib/components/Hotels/DataViewSection/DataViewSection.svelte';
	import CarrouselMobile from '$lib/components/Hotels/ReviewsCarousel/CarrouselMobile.svelte';
	import IconBlueCopy from '$lib/components/icons/IconBlueCopy.svelte';
	import IconBluePinPoint from '$lib/components/icons/IconBluePinPoint.svelte';

	// Props or data would go here
	let count = 12; // Example count for extra photos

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

<!-- структура страницы просмотра информации об отеле -->
<main class="container mx-auto">
	<!-- основная двухколоночная композиция -->
	<div class="flex flex-col gap-8 lg:flex-row">
		<!-- левая колонка -->
		<div class="flex flex-1 flex-col gap-8">
			<!-- секция: название отеля и звезды -->
			<div class="flex h-[174px] flex-row items-start gap-10 rounded-[20px] bg-white p-2">
				<button
					class="flex h-full w-14 flex-row items-center justify-center gap-2.5 rounded-[10px] bg-[#F0F2F6] px-4 py-2.5 transition-colors hover:bg-gray-200"
					aria-label="Назад к поиску"
				>
					<!-- Иконка назад -->
					<svg
						width="16"
						height="16"
						viewBox="0 0 16 16"
						fill="none"
						xmlns="http://www.w3.org/2000/svg"
					>
						<mask
							id="mask0_1989_56679"
							style="mask-type:alpha"
							maskUnits="userSpaceOnUse"
							x="0"
							y="0"
							width="16"
							height="16"
						>
							<rect
								x="16"
								y="16"
								width="16"
								height="16"
								transform="rotate(180 16 16)"
								fill="#D9D9D9"
							/>
						</mask>
						<g mask="url(#mask0_1989_56679)">
							<path
								d="M10.6502 1.3333L11.8335 2.51663L6.35016 7.99996L11.8335 13.4833L10.6502 14.6666L3.9835 7.99996L10.6502 1.3333Z"
								fill="#989898"
							/>
						</g>
					</svg>
				</button>

				<div class="flex flex-col pt-4">
					<div class="mb-1 flex flex-row items-center gap-2">
						<!-- [rating stars] -->
						<div class="flex text-yellow-400">
							{#each Array(5) as _}
								<svg
									width="16"
									height="16"
									viewBox="0 0 24 24"
									fill="currentColor"
									xmlns="http://www.w3.org/2000/svg"
								>
									<path
										d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
									/>
								</svg>
							{/each}
						</div>
						<!-- [hotel type] -->
						<span class="text-sm text-gray-600">Курортный отель</span>
					</div>
					<!-- [hotel name] -->
					<h1
						class="text-37 leading-[1.2] font-medium text-[#1D1D1B]"
						style="font-family: Roboto, sans-serif;"
					>
						Название отеля
					</h1>
				</div>
			</div>

			<!-- desktop layout: секция: сетка из фото -->
			<section
				class="grid h-[427px] w-full grid-cols-[1fr_1fr] flex-row items-start gap-2 self-stretch overflow-hidden"
			>
				<!-- [big photo] -->
				<div class="h-full w-full rounded-[15px] bg-[#D7D7D7]"></div>

				<!-- [ grid of 2x2 photos] -->
				<div class="grid grid-cols-2 grid-rows-2 gap-2">
					<div class="rounded-[15px] bg-[#D7D7D7]"></div>
					<div class="rounded-[15px] bg-[#D7D7D7]"></div>
					<div class="rounded-[15px] bg-[#D7D7D7]"></div>

					<!-- button[img] -->
					<button class="group relative h-[210px] overflow-hidden rounded-[15px] bg-[#D7D7D7]">
						<div
							class="absolute inset-0 flex flex-row items-center justify-center bg-black/30 p-[68px_56px] font-medium text-white transition-colors hover:bg-black/40"
						>
							Ещё {count} фото
						</div>
					</button>
				</div>
			</section>

			<!-- mobile only: sections group -->
			<div class="grid grid-cols-1 gap-4 px-4 desktop:hidden">
				<!-- mini map section, price and booking button -->
				<section class="grid w-full grid-cols-1 rounded-[15px] bg-white p-2.5 pb-0">
					<!-- mini map container -->
					<div class="h-30 rounded-[10px] bg-gray-200 p-2"></div>
					<!-- hotel address -->
					<div class="gap-3.5.5 flex items-center py-[15px]">
						<span><IconBluePinPoint /></span>
						<div class="flex w-full justify-between gap-4">
							<div class="flex flex-col gap-1">
								<!-- address -->
								<span>333 Patak Road, Пхукет</span>
								<span class="text-sm text-gray-500">3 км от центра</span>
							</div>
							<button>
								<IconBlueCopy />
							</button>
						</div>
					</div>
				</section>

				<!-- booking information: date, time, guests, change button -->
				<section class="grid w-full grid-cols-1 rounded-[15px] bg-white pb-4">
					<!-- заезд -->
					<div class="flex flex-col gap-2.5 border-b border-b-gray-200 px-5 py-4">
						<span class="font-semibold">Заезд</span>
						<div class="flex gap-7">
							<span class="text-[18px] font-medium text-accent-blue">17 янв 2026, сб</span>
							<span class="rounded-[40px] bg-gray-bg px-3 py-0.5">с 16:00</span>
						</div>
					</div>
					<!-- отъезд -->
					<div class="flex flex-col gap-2.5 border-b border-b-gray-200 px-5 py-4">
						<span class="font-semibold">Отъезд</span>
						<div class="flex gap-7">
							<span class="text-[18px] font-medium text-accent-blue">17 янв 2026, сб</span>
							<span class="rounded-[40px] bg-gray-bg px-3 py-0.5">с 16:00</span>
						</div>
					</div>
					<!-- guests -->
					<div class="gap-3.5.5 flex items-center px-5 py-4">
						<span class="">1 номер для 2 гостей (7 ночей)</span>
					</div>
					<!-- button: change -->
					<div class="flex flex-col gap-2.5 px-5 pt-2.5">
						<button
							class="flex items-center justify-between rounded-[10px] bg-[#EAF2FF] px-4 py-3.75 text-accent-blue"
						>
							<span>Изменить</span>
							<span>
								<svg
									width="20"
									height="20"
									viewBox="0 0 20 20"
									fill="none"
									xmlns="http://www.w3.org/2000/svg"
								>
									<mask
										id="mask0_2026_50720"
										style="mask-type:alpha"
										maskUnits="userSpaceOnUse"
										x="0"
										y="0"
										width="20"
										height="20"
									>
										<rect width="20" height="20" fill="#D9D9D9" />
									</mask>
									<g mask="url(#mask0_2026_50720)">
										<path
											d="M6.68717 18.3333L5.20801 16.8541L12.0622 9.99996L5.20801 3.14579L6.68717 1.66663L15.0205 9.99996L6.68717 18.3333Z"
											fill="#1A63FF"
										/>
									</g>
								</svg>
							</span>
						</button>
					</div>
				</section>

				<section class="grid w-full grid-cols-1 gap-4 rounded-[15px] bg-white p-4">
					<div class="grid grid-cols-1 gap-1.5">
						<!-- price from -->
						<span class="text-[26px] font-medium">от 4 000₽</span>
						<!-- price rule -->
						<span class="text-gray-600">за ночь для 2 гостей</span>
					</div>
					<!-- button with pre-generated link to booking -->
					<button class="w-full rounded-[9px] bg-accent-blue p-5 text-white">Выбрать номер</button>
				</section>
			</div>

			<!-- reviews carousel -->
			<section class="mt-4">
				<CarrouselMobile {reviews} />
			</section>

			<!-- блок: Популярные удобства -->
			<section class="px-4">
				<DataViewSection title="Популярные удобства" buttonName="Все удобства (14)">
					<div class="grid grid-cols-1 gap-4">
						<div class="flex items-center gap-3.5">
							<!-- Иконка удобства -->
							<div class="h-6 w-6 rounded-full bg-accent-blue"></div>
							<span>Бесплатный интернет</span>
						</div>
						<div class="flex items-center gap-3.5">
							<!-- Иконка удобства -->
							<div class="h-6 w-6 rounded-full bg-accent-blue"></div>
							<span>Подходит для инвалидов</span>
						</div>
						<div class="flex items-center gap-3.5">
							<!-- Иконка удобства -->
							<div class="h-6 w-6 rounded-full bg-accent-blue"></div>
							<span>Парковка</span>
						</div>
						<div class="flex items-center gap-3.5">
							<!-- Иконка удобства -->
							<div class="h-6 w-6 rounded-full bg-accent-blue"></div>
							<span>Бассейн</span>
						</div>
					</div>
				</DataViewSection>
			</section>

			<!-- блок: Что есть рядом -->
			<section class="px-4">
				<DataViewSection title="Что есть рядом" buttonName="Смотреть на карте (14)">
					<div class="grid grid-cols-1 gap-4">
						<div class="flex items-center justify-between gap-3.5">
							<!-- Иконка удобства -->
							<span>Сапсан Хин</span>
							<span class="rounded-[40px] bg-gray-100 px-2.5 py-0.5">1,1 км</span>
						</div>
						<div class="flex items-center justify-between gap-3.5">
							<!-- Иконка удобства -->
							<span>Холм Кхао Ранг</span>
							<span class="rounded-[40px] bg-gray-100 px-2.5 py-0.5">1,1 км</span>
						</div>
						<div class="flex items-center justify-between gap-3.5">
							<!-- Иконка удобства -->
							<span>Клиника Бангкок</span>
							<span class="rounded-[40px] bg-gray-100 px-2.5 py-0.5">1,1 км</span>
						</div>
						<div class="flex items-center justify-between gap-3.5">
							<!-- Иконка удобства -->
							<span>Зоопарк Пхукета</span>
							<span class="rounded-[40px] bg-gray-100 px-2.5 py-0.5">1,1 км</span>
						</div>
						<div class="flex items-center justify-between gap-3.5">
							<!-- Иконка удобства -->
							<span>Ват чалонг</span>
							<span class="rounded-[40px] bg-gray-100 px-2.5 py-0.5">1,1 км</span>
						</div>
					</div>
				</DataViewSection>
			</section>

			
			<!-- MOBILE: карусел доступных номеров -->
			 <div class="desktop:hidden">
			 	<!-- фильтры номеров -->
			 	<!-- карточки номеров -->
			</div>

			<div>
				<h3>Об отеле и заселении</h3>
				<div class="bg-white rounded-[15px] p-4">
					<!-- render text?  -->
					<p></p>
				</div>
			</div>

		</div>

		<!-- desktop layout only: правая колонка -->
		<div class="hidden w-full shrink-0 flex-col gap-2 desktop:flex lg:w-[389px]">
			<!-- Содержимое правой колонки (например, форма бронирования) -->
			<!-- mini map section, price and booking button -->
			<section class="grid w-full grid-cols-1 rounded-[15px] bg-white p-2.5 pb-0">
				<!-- mini map container -->
				<div class="h-30 rounded-[10px] bg-gray-200 p-2"></div>
				<!-- hotel address -->
				<div class="gap-3.5.5 flex items-center py-[15px]">
					<span><IconBluePinPoint /></span>
					<div class="flex w-full justify-between gap-4">
						<div class="flex flex-col gap-1">
							<!-- address -->
							<span>333 Patak Road, Пхукет</span>
							<span class="text-sm text-gray-500">3 км от центра</span>
						</div>
						<button>
							<IconBlueCopy />
						</button>
					</div>
				</div>
			</section>

			<!-- booking information: date, time, guests, change button -->
			<section class="grid w-full grid-cols-1 rounded-[15px] bg-white pb-4">
				<!-- заезд -->
				<div class="flex flex-col gap-2.5 border-b border-b-gray-200 px-5 py-4">
					<span class="font-semibold">Заезд</span>
					<div class="flex gap-7">
						<span class="text-[18px] font-medium text-accent-blue">17 янв 2026, сб</span>
						<span class="rounded-[40px] bg-gray-bg px-3 py-0.5">с 16:00</span>
					</div>
				</div>
				<!-- отъезд -->
				<div class="flex flex-col gap-2.5 border-b border-b-gray-200 px-5 py-4">
					<span class="font-semibold">Отъезд</span>
					<div class="flex gap-7">
						<span class="text-[18px] font-medium text-accent-blue">17 янв 2026, сб</span>
						<span class="rounded-[40px] bg-gray-bg px-3 py-0.5">с 16:00</span>
					</div>
				</div>
				<!-- guests -->
				<div class="gap-3.5.5 flex items-center px-5 py-4">
					<span class="">1 номер для 2 гостей (7 ночей)</span>
				</div>
				<!-- button: change -->
				<div class="flex flex-col gap-2.5 px-5 pt-2.5">
					<button
						class="flex items-center justify-between rounded-[10px] bg-[#EAF2FF] px-4 py-3.75 text-accent-blue"
					>
						<span>Изменить</span>
						<span>
							<svg
								width="20"
								height="20"
								viewBox="0 0 20 20"
								fill="none"
								xmlns="http://www.w3.org/2000/svg"
							>
								<mask
									id="mask0_2026_50720"
									style="mask-type:alpha"
									maskUnits="userSpaceOnUse"
									x="0"
									y="0"
									width="20"
									height="20"
								>
									<rect width="20" height="20" fill="#D9D9D9" />
								</mask>
								<g mask="url(#mask0_2026_50720)">
									<path
										d="M6.68717 18.3333L5.20801 16.8541L12.0622 9.99996L5.20801 3.14579L6.68717 1.66663L15.0205 9.99996L6.68717 18.3333Z"
										fill="#1A63FF"
									/>
								</g>
							</svg>
						</span>
					</button>
				</div>
			</section>

			<section class="grid w-full grid-cols-1 gap-4 rounded-[15px] bg-white p-4">
				<div class="grid grid-cols-1 gap-1.5">
					<!-- price from -->
					<span class="text-[26px] font-medium">от 4 000₽</span>
					<!-- price rule -->
					<span class="text-gray-600">за ночь для 2 гостей</span>
				</div>
				<!-- button with pre-generated link to booking -->
				<button class="w-full rounded-[9px] bg-accent-blue p-5 text-white">Выбрать номер</button>
			</section>
		</div>
	</div>
</main>

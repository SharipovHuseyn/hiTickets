<script lang="ts">
	import { page } from '$app/state';
	import IconQuestionBubbles from '$lib/assets/figma/icons/IconQuestionBubbles.svelte';
	import IconShield from '$lib/assets/figma/icons/IconShield.svelte';
	import IconWallet from '$lib/assets/figma/icons/IconWallet.svelte';
	import SearchFormDesktop from '$lib/components/SearchForm/SearchFormDesktop.svelte';
	import { searchFormState } from '$lib/states/search-form.svelte';
	import { cn } from '$lib/utils';

	interface Props {
		className?: string;
	}

	let { className }: Props = $props();

	// Инициализируем searchFormState данными с сервера
	$effect(() => {
		const formData = page.data.searchFormData;
		const userGeo = page.data.userGeo;

		// Инициализировать from из searchFormData или userGeo
		if (formData?.from) {
			searchFormState.from = formData.from;
		} else if (userGeo?.iataCode && !searchFormState.from) {
			// Если нет searchFormData.from, использовать userGeo
			searchFormState.from = {
				name: userGeo.city || userGeo.iataCode,
				iataCode: userGeo.iataCode
			};
		}

		// Инициализировать to из searchFormData
		if (formData?.to) {
			searchFormState.to = formData.to;
		}
	});
</script>

<section
	class={cn(
		'desktop:max-w-[1200px] rounded-b-default relative mx-auto flex w-full px-4',
		className
	)}
>
	<div class="my-10 flex h-full flex-col justify-between">
		<div class="mb-7.5 text-white">
			<h1 class="tablet:text-[50px] mb-[15px] text-[26px] font-semibold">
				Популярные направления для авиаперелётов
			</h1>
			<p>
				Выбирайте направление — мы покажем авиабилеты всех авиакомпаний. Найдите выгодный рейс за
				пару секунд. Укажите дату вылета и смотрите, где дешевле!
			</p>
		</div>
		<SearchFormDesktop />

		<!-- benefits -->
		<div class="overflow-x-auto max-w-screen -mx-4 px-4">
			<div class="tablet:gap-12.5 mt-12 flex gap-7 text-white">
				<div class="flex gap-4">
					<IconShield />
					<div class="w-50 flex flex-col">
						<h6 class="text-base">Безопасная оплата</h6>
						<p class="text-[10px]">
							Оплатите билет любой картой (VISA, MasterCard, МИР, UnionPay и др.)
						</p>
					</div>
				</div>
				<div class="flex gap-4">
					<IconWallet />
					<div class="w-50 flex flex-col">
						<h6 class="text-base">Найдётся все!</h6>
						<p class="text-[10px]">Один поиск — 2000+ предложений от всех авиакомпаний</p>
					</div>
				</div>
				<div class="flex gap-4">
					<IconQuestionBubbles />
					<div class="w-50 flex flex-col">
						<h6 class="text-base">Гарантия лучшей цены</h6>
						<p class="text-[10px]">Мы предлагаем авиабилеты от 764 агенств</p>
					</div>
				</div>
			</div>
		</div>
	</div>
</section>

<script lang="ts">
	import IconArrowTopRight from '$lib/components/icons/IconArrowTopRight.svelte';
	import type { AppAnchorHref } from '$lib/types/navigation';

	let email = $state('');
	let agreed = $state(true);

	function handleSubmit(e: Event) {
		e.preventDefault();
	}

	const socialLinkPlaceholder = '#';

	const socialLinks: { href: AppAnchorHref; label: string; viewBox: string; path: string }[] = [
		{
			href: '#',
			label: 'Telegram',
			viewBox: '3.5 6 12 10',
			path: 'M15.3669 7.14082C15.209 8.80113 14.5253 12.8301 14.1775 14.6897C14.0302 15.4768 13.7402 15.7406 13.4597 15.7664C12.8502 15.8226 12.3871 15.3632 11.7965 14.976C10.8724 14.3702 10.3503 13.9933 9.45328 13.4023C8.41641 12.7189 9.08865 12.3437 9.67928 11.7301C9.83391 11.5693 12.5204 9.12557 12.5725 8.90408C12.5791 8.87619 12.5852 8.77283 12.5237 8.71828C12.4622 8.66373 12.3715 8.6826 12.3063 8.69736C12.2136 8.71828 10.7371 9.69404 7.87746 11.6246C7.45828 11.9126 7.07889 12.0524 6.73846 12.0455C6.36357 12.0373 5.64252 11.8334 5.10645 11.6591C4.44896 11.4454 3.92643 11.3322 3.97195 10.9692C3.99533 10.7801 4.25578 10.587 4.75289 10.3893C7.81389 9.05543 9.85483 8.17647 10.8761 7.75154C13.7923 6.53875 14.3981 6.32789 14.7931 6.32092C15.2878 6.31218 15.4072 6.72053 15.3669 7.14082Z'
		},
		{
			href: '#',
			label: 'ВКонтакте',
			viewBox: '6 12 27 16',
			path: 'M30.7391 27.1316C30.1718 27.2114 27.3975 27.1316 27.2535 27.1316C26.5363 27.1408 25.8444 26.8669 25.3278 26.3693C24.7428 25.8043 24.2199 25.1838 23.6482 24.5966C23.4799 24.4162 23.2968 24.2502 23.1009 24.1002C22.6444 23.7501 22.1923 23.8277 21.9774 24.3684C21.8096 24.9503 21.6925 25.5456 21.6273 26.1477C21.5896 26.6928 21.2439 27.0341 20.6323 27.0718C20.2534 27.0917 19.8745 27.1006 19.5 27.0895C18.1351 27.082 16.7915 26.7501 15.5801 26.1211C14.2689 25.3913 13.1265 24.3931 12.2274 23.1917C10.7494 21.3038 9.5683 19.2297 8.51353 17.0913C8.45813 16.9827 7.37677 14.6826 7.35018 14.574C7.25268 14.2128 7.35018 13.8649 7.64932 13.7431C7.83989 13.6699 11.4031 13.7431 11.4629 13.7431C11.728 13.7413 11.9868 13.8238 12.2019 13.9788C12.417 14.1337 12.5772 14.353 12.6595 14.6051C13.3188 16.2914 14.2205 17.8724 15.3363 19.2984C15.4927 19.4882 15.6755 19.6546 15.8792 19.7925C16.1695 19.9919 16.4443 19.9232 16.5639 19.5864C16.7059 19.1222 16.7892 18.6421 16.8121 18.1572C16.8321 17.1955 16.8121 16.5639 16.7589 15.6022C16.7235 14.9862 16.5063 14.4477 15.5978 14.2727C15.3186 14.2217 15.2942 13.9913 15.4737 13.7608C15.8482 13.2844 16.3601 13.2068 16.934 13.178C17.7893 13.1293 18.6447 13.1625 19.5 13.178H19.6861C20.0584 13.1768 20.4297 13.2147 20.7941 13.291C21.0096 13.335 21.2052 13.4474 21.3518 13.6115C21.4983 13.7756 21.5879 13.9826 21.6073 14.2018C21.6513 14.4444 21.6699 14.691 21.6627 14.9374C21.6406 15.9856 21.5896 17.0359 21.5785 18.084C21.5682 18.4999 21.6061 18.9156 21.6915 19.3227C21.8134 19.8811 22.1968 20.0207 22.5779 19.6174C23.0719 19.0973 23.5245 18.5394 23.9318 17.9489C24.6537 16.8725 25.2486 15.7162 25.7045 14.5031C25.9527 13.8805 26.1477 13.7431 26.8125 13.7431H30.5928C30.8176 13.7391 31.0417 13.7689 31.2576 13.8317C31.334 13.8518 31.4055 13.8874 31.4675 13.9364C31.5295 13.9854 31.5807 14.0466 31.6179 14.1163C31.6552 14.186 31.6776 14.2626 31.6839 14.3414C31.6901 14.4201 31.68 14.4993 31.6543 14.574C31.4681 15.4028 31.0205 16.1097 30.5463 16.7899C29.7774 17.878 28.9664 18.9394 28.1797 20.0141C28.0852 20.1531 27.9986 20.2974 27.9205 20.4462C27.6235 20.9824 27.6457 21.2816 28.0756 21.7248C28.7625 22.4316 29.496 23.092 30.1585 23.8188C30.6443 24.3478 31.0832 24.9179 31.4703 25.5228C31.9423 26.2851 31.6432 27.0031 30.7391 27.1316Z'
		},
		{
			href: '#',
			label: 'Дзен',
			viewBox: '4 4 31 31',
			path: 'M34.2636 18.8066C34.414 18.8136 34.5361 18.9373 34.5361 19.0867H34.5338V19.7124C34.5338 19.8642 34.4116 19.9879 34.2613 19.9926C28.8666 20.1957 25.5854 20.8774 23.2861 23.163C20.989 25.4462 20.3032 28.703 20.0966 34.0563C20.0895 34.2055 19.965 34.3269 19.8147 34.3269H19.1829C19.035 34.3269 18.9105 34.2055 18.9011 34.0563C18.6944 28.703 18.0086 25.4462 15.7116 23.163C13.4146 20.8797 10.1312 20.1957 4.73629 19.9926C4.58598 19.9856 4.46386 19.8618 4.46386 19.7124V19.0867C4.46386 18.935 4.58598 18.8113 4.73629 18.8066C10.1312 18.6035 13.4123 17.9218 15.7116 15.6362C18.0133 13.3483 18.6991 10.0799 18.9034 4.70795C18.9105 4.55853 19.035 4.43712 19.1853 4.43712H19.8147C19.9674 4.43712 20.0919 4.55853 20.0966 4.70795C20.3009 10.0822 20.9867 13.3483 23.2884 15.6362C25.5854 17.9194 28.8689 18.6035 34.2636 18.8066Z'
		}
	];
</script>

<div class="relative overflow-hidden rounded-[13px] bg-accent-blue">
	<!-- Фоновое изображение -->
	<img
		src="/hotels-hero-bg.png"
		alt=""
		aria-hidden="true"
		class="absolute inset-0 h-full w-full object-cover"
	/>

	<!-- Тёмный оверлей -->
	<div class="absolute inset-0 bg-black/50"></div>

	<!-- Контент -->
	<div
		class="relative z-10 flex flex-col gap-5 px-5 py-5 tablet:max-w-[65%] tablet:px-[35px] tablet:py-[30px]"
	>
		<!-- Заголовок + подзаголовок -->
		<div class="flex flex-col gap-2.5">
			<h2 class="text-white">Промокоды, скидки, акции и идеи для путешествий</h2>
			<p class="p3 text-white">Узнавайте первыми о выгодных ценах и спецпредложениях</p>
		</div>

		<!-- Email + соцсети -->
		<div class="flex flex-col gap-2.5 tablet:flex-row tablet:items-center tablet:gap-[34px]">
			<!-- Поле ввода email с кнопкой отправки -->
			<form
				onsubmit={handleSubmit}
				class="flex h-[59px] w-full flex-1 items-center rounded-[13px] bg-white py-[7px] pr-[7px] pl-[25px] tablet:max-w-[582px] dark:bg-section-bg"
			>
				<input
					type="email"
					bind:value={email}
					placeholder="Введите ваш email"
					class="p2 min-w-0 flex-1 border-0 bg-transparent text-black placeholder-gray-400 outline-none dark:text-white"
				/>
				<button
					type="submit"
					class="flex h-[45px] w-[61px] shrink-0 items-center justify-center rounded-[9px] bg-accent-blue"
					aria-label="Подписаться"
				>
					<IconArrowTopRight color="white" />
				</button>
			</form>

			<!-- Иконки соцсетей -->
			<div class="flex items-center gap-5">
				{#each socialLinks as social (social.label)}
					<a
						href={socialLinkPlaceholder}
						class="flex size-[35px] shrink-0 items-center justify-center rounded-full bg-white tablet:size-[42px]"
						aria-label={social.label}
					>
						<svg class="size-5 text-accent-blue tablet:size-6" viewBox={social.viewBox} fill="none">
							<path d={social.path} fill="currentColor" />
						</svg>
					</a>
				{/each}
			</div>
		</div>

		<!-- Чекбокс -->
		<label class="flex cursor-pointer items-center gap-2.5">
			<input type="checkbox" bind:checked={agreed} class="sr-only" />
			<div
				class="flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors"
				class:bg-accent-blue={agreed}
				class:border-accent-blue={agreed}
				class:bg-transparent={!agreed}
				class:border-white={!agreed}
			>
				{#if agreed}
					<svg width="10" height="8" viewBox="0 0 10 8" fill="none">
						<path
							d="M1 3.5L3.5 6.5L9 1"
							stroke="white"
							stroke-width="1.5"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					</svg>
				{/if}
			</div>
			<span class="p4 text-white">Согласен с политикой конфиденциальности</span>
		</label>
	</div>
</div>

<script lang="ts">
	import AirlineItem from '$lib/components/AirlineItem.svelte';
	import BaseButton from './BaseButton.svelte';

	interface Airline {
		id: string;
		name: string;
		code: string;
		logo: string;
	}

	interface Props {
		airlines?: Airline[];
		onShowAll?: () => void;
	}

	let {
		airlines = [
			{
				id: '1',
				name: 'Аэрофлот',
				code: 'SU',
				logo: 'https://www.figma.com/api/mcp/asset/76e595fc-5e3d-4542-b940-52dcfa391cf2'
			},
			{
				id: '2',
				name: 'Turkish Airlines',
				code: 'TK',
				logo: 'https://www.figma.com/api/mcp/asset/b7b65012-faa4-4365-8680-203bfac34144'
			},
			{
				id: '3',
				name: 'Emirates',
				code: 'EK',
				logo: 'https://www.figma.com/api/mcp/asset/2bdfbb92-2af6-4d69-81de-bd401a62faf1'
			},
			{
				id: '4',
				name: 'S7 Airlines',
				code: 'S7',
				logo: 'https://www.figma.com/api/mcp/asset/90b3f9f4-d41c-4dce-9ff2-1d7d7d960019'
			},
			{
				id: '5',
				name: 'Россия',
				code: 'FV',
				logo: 'https://www.figma.com/api/mcp/asset/1c7aaf1d-0fa9-4097-9f76-aac1977aa180'
			},
			{
				id: '6',
				name: 'Egypt Air',
				code: 'MS',
				logo: 'https://www.figma.com/api/mcp/asset/f5e726b3-4ee7-4058-b105-1672449e87af'
			},
			{
				id: '7',
				name: 'Qatar Airways',
				code: 'QR',
				logo: 'https://www.figma.com/api/mcp/asset/826e452b-a389-4c9a-8040-4986aa9a6798'
			},
			{
				id: '8',
				name: 'Vietnam Airlines',
				code: 'VN',
				logo: 'https://www.figma.com/api/mcp/asset/ca4329c2-b8ef-42b9-a6bd-5c5e1125fca6'
			},
			{
				id: '9',
				name: 'EasyJet',
				code: 'U2',
				logo: 'https://www.figma.com/api/mcp/asset/c2bf500a-2c0c-48e2-8d9a-b83ada059f1f'
			},
			{
				id: '10',
				name: 'Lufthansa',
				code: 'LH',
				logo: 'https://www.figma.com/api/mcp/asset/ab02aa9d-f5bb-49c2-a460-a68fc7199d53'
			},
			{
				id: '11',
				name: 'ЮТэйр',
				code: 'UT',
				logo: 'https://www.figma.com/api/mcp/asset/649600ef-d863-4efd-8080-92ce9bec4903'
			},
			{
				id: '12',
				name: 'Austrian Airlines',
				code: 'OS',
				logo: 'https://www.figma.com/api/mcp/asset/fb5a173a-ec44-487b-875b-beb049e39658'
			}
		],
		onShowAll = () => {}
	}: Props = $props();
</script>

<section class="w-full overflow-hidden rounded-[13px] bg-white">
	<div
		class="tablet:gap-0 tablet:px-[30px] tablet:py-[30px] desktop:relative desktop:min-h-[400px] desktop:px-[35px] desktop:py-[35px] flex flex-col gap-2.5 px-0 py-5"
	>
		<!-- Header Section -->
		<div
			class="tablet:gap-2.5 tablet:pb-[30px] desktop:w-[362px] desktop:gap-5 desktop:pb-0 flex flex-col gap-[13px] text-black"
		>
			<h2
				class="tablet:px-0 tablet:text-left tablet:text-[28px] desktop:text-[37px] px-9 text-center text-[22px] font-medium leading-[1.2]"
			>
				Авиакомпании
			</h2>
			<p
				class="tablet:w-[454px] tablet:self-start tablet:overflow-ellipsis tablet:overflow-hidden tablet:text-left tablet:text-base tablet:leading-[22px] desktop:w-full desktop:text-base w-[288px] self-center whitespace-pre-wrap px-0 text-center text-sm font-normal leading-[1.4]"
			>
				Только авиакомпании, которые гарантируют безопасность и качественный сервис на борту
			</p>
		</div>

		<!-- Airlines Grid -->
		<div
			class="tablet:flex-row tablet:items-start tablet:gap-2 desktop:absolute desktop:left-[498px] desktop:top-[35px] flex flex-col items-center gap-5"
		>
			<!-- Column 1 -->
			<div class="tablet:w-[217px] w-full">
				<!-- Mobile: Show first 6 with borders -->
				<div class="tablet:hidden flex flex-col">
					{#each airlines.slice(0, 6) as airline, index}
						<div class="border-gray-bg w-full border-b {index === 5 ? 'rounded-[13px]' : ''}">
							<AirlineItem
								href="/"
								name={airline.name}
								code={airline.code}
								logo={airline.logo}
								showArrow={true}
							/>
						</div>
					{/each}
				</div>

				<!-- Tablet & Desktop: Column 1 (items 0-3) -->
				<div class="tablet:flex hidden flex-col gap-2">
					{#each airlines.slice(0, 4) as airline}
						<div class="rounded-[13px]">
							<AirlineItem href="/" name={airline.name} code={airline.code} logo={airline.logo} />
						</div>
					{/each}
				</div>
			</div>

			<!-- Column 2 - Hidden on mobile -->
			<div class="tablet:flex tablet:w-[217px] hidden flex-col gap-2">
				{#each airlines.slice(4, 8) as airline}
					<div class="rounded-[13px]">
						<AirlineItem href="/" name={airline.name} code={airline.code} logo={airline.logo} />
					</div>
				{/each}
			</div>

			<!-- Column 3 - Hidden on mobile -->
			<div class="tablet:flex tablet:w-[217px] hidden flex-col gap-2">
				{#each airlines.slice(8, 12) as airline}
					<div class="rounded-[13px]">
						<AirlineItem href="/" name={airline.name} code={airline.code} logo={airline.logo} />
					</div>
				{/each}
			</div>
		</div>

		<!-- Show All Button -->
		<div
			class="tablet:justify-start desktop:absolute desktop:left-[35px] desktop:top-[180px] flex justify-center"
		>
			<BaseButton type="link" href="/">Все авиакомпании</BaseButton>
		</div>
	</div>
</section>

<script lang="ts">
	import { cn } from "$lib/utils";


	let isExpanded = $state(false);
</script>

<section class="mx-4 grid-cols-1 gap-[15px] rounded-[15px] bg-white px-5">
	<!-- POPULAR -->

	<!-- GENERAL -->

	<!-- SERVICES -->
	<!-- TOURISM -->
	<!-- CHILDRENS -->
	<!-- LANGUAGES -->

	<button
		type="button"
		onclick={() => (isExpanded = !isExpanded)}
		class="button flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white"
	>
		<span class="text-sm font-medium">Свернуть</span>
		<span class={cn('transition-transform', isExpanded && 'rotate-180')}
			><svg
				width="24"
				height="24"
				viewBox="0 0 24 24"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
			>
				<path
					fill-rule="evenodd"
					clip-rule="evenodd"
					d="M7.29289 13.7071C6.90237 13.3166 6.90237 12.6834 7.29289 12.2929L11.2929 8.29289C11.6834 7.90237 12.3166 7.90237 12.7071 8.29289L16.7071 12.2929C17.0976 12.6834 17.0976 13.3166 16.7071 13.7071C16.3166 14.0976 15.6834 14.0976 15.2929 13.7071L12 10.4142L8.70711 13.7071C8.31658 14.0976 7.68342 14.0976 7.29289 13.7071Z"
					fill="#1A63FF"
				/>
			</svg>
		</span>
	</button>
</section>

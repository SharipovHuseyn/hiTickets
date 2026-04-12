<script lang="ts">
	import type { Pathname } from '$app/types';
	import { cn } from '$lib/utils';

	interface Props {
		href: Pathname;
		img: string;
		title: string;
		date: string;
		views: string | number;
		comments: string | number;
		className?: string;
	}

	let { href, img, title, date, views, comments, className = '' }: Props = $props();
</script>

<a
	{href}
	class={cn(
		'group flex w-[288px] shrink-0 flex-col overflow-hidden rounded-[13px] bg-section-bg',
		className
	)}
>
	<!-- Обложка -->
	<div class="relative h-[194px] overflow-hidden bg-gray-100">
		<img
			src={img}
			alt={title}
			class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
		/>
	</div>

	<!-- Контент -->
	<div class="flex flex-col gap-4 p-4">
		<!-- Текстовый блок -->
		<div class="flex flex-col gap-2">
			<span class="p4 text-gray-500">{date}</span>
			<p class="p3-medium line-clamp-2 text-base-text-color">{title}</p>
		</div>

		<!-- Просмотры и комментарии -->
		<div class="flex items-center gap-3">
			<div class="flex items-center gap-1">
				<svg
					width="20"
					height="20"
					viewBox="0 0 20 20"
					fill="none"
					aria-hidden="true"
					class="text-accent-blue"
				>
					<path
						d="M10 4.5C5.5 4.5 2 10 2 10C2 10 5.5 15.5 10 15.5C14.5 15.5 18 10 18 10C18 10 14.5 4.5 10 4.5Z"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linejoin="round"
					/>
					<circle cx="10" cy="10" r="2.5" stroke="currentColor" stroke-width="1.5" />
				</svg>
				<span class="p4 text-base-text-color">{views}</span>
			</div>
			<div class="flex items-center gap-1">
				<svg
					width="15"
					height="15"
					viewBox="0 0 15 15"
					fill="none"
					aria-hidden="true"
					class="text-accent-blue"
				>
					<path
						fill-rule="evenodd"
						clip-rule="evenodd"
						d="M7.50002 1.66667C4.27835 1.66667 1.66668 4.27834 1.66668 7.5C1.66668 8.64918 1.99813 9.71839 2.57033 10.6202C2.70456 10.8318 2.73647 11.0925 2.65724 11.3302L2.09079 13.0296L4.16499 12.5629C4.36073 12.5188 4.56578 12.5469 4.7425 12.6419C5.56275 13.0828 6.50089 13.3333 7.50002 13.3333C10.7217 13.3333 13.3334 10.7217 13.3334 7.5C13.3334 4.27834 10.7217 1.66667 7.50002 1.66667ZM1.57777e-05 7.5C1.57777e-05 3.35786 3.35788 0 7.50002 0C11.6422 0 15 3.35786 15 7.5C15 11.6421 11.6422 15 7.50002 15C6.33215 15 5.2247 14.7325 4.23748 14.2549L1.01628 14.9797C0.722987 15.0457 0.41689 14.9486 0.215257 14.7256C0.0136248 14.5026 -0.052285 14.1883 0.0427797 13.9031L0.955356 11.1654C0.346895 10.081 1.57777e-05 8.82999 1.57777e-05 7.5ZM3.70372 7.5C3.70372 7.03976 4.07682 6.66667 4.53705 6.66667H4.54446C5.0047 6.66667 5.37779 7.03976 5.37779 7.5C5.37779 7.96024 5.0047 8.33333 4.54446 8.33333H4.53705C4.07682 8.33333 3.70372 7.96024 3.70372 7.5ZM6.66668 7.5C6.66668 7.03976 7.03978 6.66667 7.50002 6.66667H7.50742C7.96766 6.66667 8.34076 7.03976 8.34076 7.5C8.34076 7.96024 7.96766 8.33333 7.50742 8.33333H7.50002C7.03978 8.33333 6.66668 7.96024 6.66668 7.5ZM9.62965 7.5C9.62965 7.03976 10.0027 6.66667 10.463 6.66667H10.4704C10.9306 6.66667 11.3037 7.03976 11.3037 7.5C11.3037 7.96024 10.9306 8.33333 10.4704 8.33333H10.463C10.0027 8.33333 9.62965 7.96024 9.62965 7.5Z"
						fill="currentColor"
					/>
				</svg>
				<span class="p4 text-base-text-color">{comments}</span>
			</div>
		</div>
	</div>
</a>

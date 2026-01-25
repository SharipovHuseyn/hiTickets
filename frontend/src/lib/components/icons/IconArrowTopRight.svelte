<script lang="ts">
	import type { SVGAttributes } from 'svelte/elements';

	type Props = {
		color?: string;
	} & SVGAttributes<SVGElement>;

	let { color = '#1A63FF', ...props }: Props = $props();
</script>

<svg
	width="17"
	height="18"
	viewBox="0 0 17 18"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
	{...props}
>
	<mask
		id="mask0_286_3481"
		style="mask-type:alpha"
		maskUnits="userSpaceOnUse"
		x="0"
		y="0"
		width="17"
		height="18"
	>
		<rect y="0.5" width="17" height="17" fill="#D9D9D9" />
	</mask>
	<g mask="url(#mask0_286_3481)">
		<path
			d="M4.53341 13.2503L3.54175 12.2587L10.3417 5.45866H4.25008V4.04199H12.7501V12.542H11.3334V6.45033L4.53341 13.2503Z"
			fill={color ? color : 'currentColor'}
		/>
	</g>
</svg>

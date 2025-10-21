<script lang="ts">
	let props = $props();
</script>

<svg
	width="20"
	height="20"
	viewBox="0 0 20 20"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
	{...props}
>
	<g clip-path="url(#clip0)">
		<rect width="20" height="20" rx="10" fill="#FFCC00" />
		<circle cx="10" cy="10" r="6" fill="white" />
		<circle cx="10" cy="10" r="4.5" fill="#FFCC00" />
		<path d="M10 6V14M6 10H14" stroke="white" stroke-width="1" stroke-linecap="round" />
		<path d="M8 8L12 12M8 12L12 8" stroke="white" stroke-width="0.8" stroke-linecap="round" />
	</g>
	<defs>
		<clipPath id="clip0">
			<rect width="20" height="20" rx="10" fill="white" />
		</clipPath>
	</defs>
</svg>

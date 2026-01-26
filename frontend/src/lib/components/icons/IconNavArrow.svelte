<script lang="ts">
	let { color = 'white', ...props } = $props();
</script>

<svg
	width="16"
	height="16"
	viewBox="0 0 16 16"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
	{...props}
>
	<g clip-path="url(#clip0_3001_1993)">
		<path
			d="M14.6632 0.0750141L0.587487 5.96484C-0.208432 6.30056 -0.189356 7.43253 0.606563 7.73946L5.72671 9.72526C5.97597 9.821 6.17737 10.0225 6.27338 10.2718L8.24863 15.3848C8.55512 16.1905 9.69661 16.2099 10.0319 15.4136L15.9289 1.34121C16.2454 0.545262 15.4494 -0.251312 14.6632 0.0750141Z"
			fill={color}
		/>
	</g>
	<defs>
		<clipPath id="clip0_3001_1993">
			<rect width="16" height="16" fill={color} />
		</clipPath>
	</defs>
</svg>

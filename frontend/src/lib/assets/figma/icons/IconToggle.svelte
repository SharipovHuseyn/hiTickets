<script lang="ts">
	interface IconToggleProps {
		class?: string;
		active?: boolean;
	}

	let { class: className = '', active = false }: IconToggleProps = $props();
</script>

<svg
	class={className}
	width="34"
	height="18"
	viewBox="0 0 34 18"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
>
	<rect width="34" height="18" rx="9" fill={active ? '#1A63FF' : '#989898'} />
	<circle cx={active ? '23' : '11'} cy="9" r="7" fill="white" />
</svg>

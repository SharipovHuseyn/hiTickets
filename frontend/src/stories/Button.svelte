<script lang="ts">
	/* eslint-disable @typescript-eslint/no-unused-vars */
	import './button.css';

	interface Props {
		/** Is this the principal call to action on the page? */
		primary?: boolean;
		/** What background color to use */
		backgroundColor?: string;
		/** How large should the button be? */
		size?: 'small' | 'medium' | 'large';
		/** Button contents */
		label: string;
		/** The onclick event handler */
		onclick?: () => void;
	}

	const { primary = false, backgroundColor, size = 'medium', label, ...props }: Props = $props();

	let mode = $derived(primary ? 'storybook-button--primary' : 'storybook-button--secondary');
	let style = $derived(backgroundColor ? `background-color: ${backgroundColor}` : '');
</script>

<!-- class={['storybook-button', `storybook-button--${size}`, mode].join(' ')} -->
<button
	type="button"
	class="rounded-lg border border-amber-500 bg-amber-500 p-4 text-black hover:border-black hover:bg-amber-600 hover:text-white"
	{style}
	{...props}
>
	{label}
</button>

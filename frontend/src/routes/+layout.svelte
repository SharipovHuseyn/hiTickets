<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
	import Header from '$lib/components/Header.svelte';
	import Footer from '$lib/components/Footer/Footer.svelte';
	import { ModeWatcher } from 'mode-watcher';
	import HeroSection from '$lib/components/HeroSection.svelte';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<ModeWatcher defaultMode={'system'} />

<div class="desktop:h-[660px] relative h-[752px] rounded-b-default overflow-hidden">
	<!-- bg picture -->
	<picture class="absolute inset-0 z-0 h-full w-full">
		<img
			src="header-placeholder.png"
			alt=""
			aria-hidden="true"
			fetchpriority="high"
			decoding="async"
			class="absolute inset-0 h-full w-full object-cover"
		/>
	</picture>

	<!-- darkness overlay -->
	<div class="pointer-events-none absolute inset-0 z-10 bg-black/80"></div>

	<!-- content -->
	<div class="relative z-20">
		<Header></Header>
		<HeroSection></HeroSection>
	</div>
</div>
{@render children?.()}
<Footer></Footer>

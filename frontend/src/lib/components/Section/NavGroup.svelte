<script lang="ts">
	import AnchorButton from '../AnchorButton.svelte';

	let { menuItems }: { menuItems: { name: string; url: string }[] } = $props();
</script>

<div class="mb-10 grid place-items-center gap-2.75 overflow-x-auto tablet:overflow-auto">
	<nav aria-label="Навигация по разделам страницы">
		<ul role="list" class="flex flex-nowrap gap-3">
			{#each menuItems as item (item.url)}
				<li role="listitem">
					<AnchorButton
						href={`#${item.url}`}
						ariaLabel={item.name}
						className="whitespace-nowrap"
						title={`Перейти к разделу: ${item.name}`}
						data-section-nav={item.url.replace('#', '')}>{item.name}</AnchorButton
					>
				</li>
			{/each}
		</ul>
	</nav>
</div>

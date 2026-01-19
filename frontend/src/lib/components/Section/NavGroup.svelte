<script lang="ts">
	import AnchorButton from '../AnchorButton.svelte';

	let { menuItems }: { menuItems: { name: string; url: string }[] } = $props();
</script>

<div class="gap-2.75 tablet:overflow-auto mb-10 grid place-items-center overflow-x-auto">
	<nav aria-label="Навигация по разделам страницы">
		<ul role="list" class="flex flex-nowrap gap-3">
			{#each menuItems as item, index}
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

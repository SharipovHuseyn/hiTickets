<script lang="ts">
	let { menuItems }: { menuItems: { name: string; url: string }[] } = $props();
</script>

<nav aria-label="Навигация по разделам страницы">
	<ul role="list" class="flex flex-wrap gap-3">
		{#each menuItems as item, index}
			<li role="listitem">
				<a
					href={item.url}
					title={`Перейти к разделу: ${item.name}`}
					aria-label={`Навигация к разделу ${item.name}`}
					class="desktop:w-fit px-4.5 desktop:h-10 tablet:h-14 h-13 rounded-default border-accent-blue text-accent-blue hover:bg-hover-blue hover:border-hover-blue active:bg-active-blue active:border-active-blue transition-default inline-flex w-full items-center justify-center border text-sm hover:text-white"
					data-section-nav={item.url.replace('#', '')}
				>
					{item.name}
				</a>
			</li>
		{/each}
	</ul>
</nav>

<style>
</style>

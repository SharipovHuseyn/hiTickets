<script lang="ts">
	import * as Section from '$lib/components/Section';
	import SelectorButtonGroup from '../ui/SelectorButtonGroup.svelte';

	interface Props {
		title: string;
		subtitle?: string;
		sectionId?: string;
	}
	let { title, subtitle, sectionId }: Props = $props();

	let selectedMode = $state<string>('today');
</script>

<Section.Root id={sectionId}>
	<Section.TitleGroup {title} {subtitle} />
	<SelectorButtonGroup
		activeMode={selectedMode}
		buttons={[
			{
				label: `Сегодня, ${new Date().toLocaleDateString('ru-RU', { month: 'long', day: 'numeric' })}`,
				value: 'today'
			},
			{
				label: `Завтра, ${new Date(Date.now() + 86400000).toLocaleDateString('ru-RU', { month: 'long', day: 'numeric' })}`,
				value: 'tomorrow'
			},
			{ label: `Выбрать дату`, value: 'select-date' }
		]}
	/>
	<div class="text-center">
		<!-- Flight schedule content goes here -->
		<p class="mt-5 text-gray-600">Здесь будет отображаться расписание рейсов.</p>
	</div>
</Section.Root>

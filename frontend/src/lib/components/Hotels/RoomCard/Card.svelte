<script lang="ts">
	interface Props {
		roomName: string;
	}
	let { roomName = "Номер отеля" }: Props = $props();
</script>

<!-- карточка с фото и базовой информацией -->
<section class="grid-cols-1 gap-[15px] rounded-[15px] bg-white px-4">
	<!-- photo gallery carousel -->
	<div class="overflow-hidden rounded-lg">
		<img src="" alt="" srcset="" />
	</div>
	<h4>{roomName}</h4>
	<!-- room amentities -->
</section>

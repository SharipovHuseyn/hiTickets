<script lang="ts">
	interface Props {
		error: string | unknown;
	}

	let { error }: Props = $props();
</script>

<p class="p2 text-center text-red-600">Ошибка загрузки данных. Пожалуйста, попробуйте еще раз.</p>
<small>
	{error}
</small>

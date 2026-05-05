<script lang="ts">
import type { Snippet } from 'svelte';

let { children }:{ children:Snippet } = $props();

let collapsed = $state(true);

</script>

<div>
<!-- HEADER -->
 <!-- CONTENT -->
  {@render children()}
</div>

<style>

</style>
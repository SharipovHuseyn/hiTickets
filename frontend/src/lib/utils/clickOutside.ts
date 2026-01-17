// Svelte action для обработки кликов вне элемента
export function clickOutside(node: HTMLElement, callback: () => void) {
	function handleClick(event: MouseEvent) {
		if (node && !node.contains(event.target as Node)) {
			callback();
		}
	}

	// Используем bubble phase вместо capture для правильной работы с onclick
	document.addEventListener('click', handleClick, false);

	return {
		destroy() {
			document.removeEventListener('click', handleClick, false);
		}
	};
}

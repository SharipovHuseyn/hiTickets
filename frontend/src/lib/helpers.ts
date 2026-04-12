function filterDataByFirstChar<T extends { name?: string }>(data: T[], char: string) {
	return data.filter((item) => {
		if (item.name) return item.name[0].toUpperCase() === char.toUpperCase();
	});
}
function filterDataBySearchValue<T extends { name?: string }>(data: T[], value: string) {
	return data.filter((item) => {
		if (item.name) return item.name.toLowerCase().includes(value.toLowerCase());
	});
}

export function filterAndSearch<T extends { name?: string }>(
	data: T[],
	char: string,
	search: string
) {
	let filteredData = data;

	if (char) {
		filteredData = filterDataByFirstChar<T>(filteredData, char);
	}
	if (search) {
		filteredData = filterDataBySearchValue<T>(filteredData, search);
	}
	return filteredData;
}

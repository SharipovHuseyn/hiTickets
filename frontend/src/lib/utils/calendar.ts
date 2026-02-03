import type { CalendarDay } from '$lib/types/tickets-calendar';

const weekDays: Record<string, string[]> = {
	ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
	en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
	ka: ['ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვი'],
	hy: ['Եկ', 'երկ', 'երրեք', 'չե', 'ուրբ', 'շա', 'կի'],
	ky: ['Дүй', 'Сей', 'Чәй', 'Бай', 'Жум', 'Ишм', 'Жек'],
	kk: ['Дс', 'Сн', 'Ср', 'Бс', 'Жм', 'Сб', 'Жк']
};

function getCalendarDays(dateISO: string): CalendarDay[] {
	const [year, month] = dateISO.split('-').map(Number);
	const jsMonth = month - 1; // JS months are 0-based
	const days: CalendarDay[] = [];

	const firstDayOfMonth = new Date(year, jsMonth, 1, 0, 0, 0, 0);
	const dayOfWeek = firstDayOfMonth.getDay();
	const startOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

	for (let i = 0; i < 42; i++) {
		const current = new Date(year, jsMonth, 1 - startOffset + i, 12, 0, 0);
		const dOW = current.getDay();

		days.push({
			dateString: formatDate(current),
			dayOfMonth: current.getDate(),
			isCurrentMonth: current.getMonth() === jsMonth,
			isWeekend: dOW === 0 || dOW === 6
		});
	}

	return days;
}

function formatDate(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

export { getCalendarDays, weekDays };

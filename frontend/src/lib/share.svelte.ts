import type { Currency, Locale } from './types';

// используется для хранения и оперирования показателем выбранной валюты

export const activeCurrency = $state<{ value: Currency | undefined }>({ value: undefined });
export const activeLocale = $state<{ value: Locale | undefined }>({ value: undefined });

// ----- управления модальными окнами и состояниями ------

interface ModalWindowParams {
	show: boolean;
	element: HTMLDivElement | undefined;
}

interface ModalWindowState {
	currency: ModalWindowParams;
	mainMenu: ModalWindowParams;
}

export const modalWindowsState = $state<ModalWindowState>({
	currency: { show: false, element: undefined },
	mainMenu: { show: false, element: undefined }
});

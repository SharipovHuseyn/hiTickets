import type { AppHref } from './navigation';

export interface BreadcrumbItem {
	label: string;
	href?: AppHref;
	current?: boolean;
}

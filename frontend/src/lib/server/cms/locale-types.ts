import type { Config } from './payload-types';

export type CmsLocale = Config['locale'];
export type CmsLocaleOption = CmsLocale | 'all' | undefined;

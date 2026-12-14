import { useEffect, useState } from 'react';
import { DICTIONARIES, type SupportedLocale } from '@jaydev/i18n';

const LOCALE_KEY = 'jn_locale';

export function useLocale() {
  const [locale, setLocale] = useState<SupportedLocale>(
    () => (localStorage.getItem(LOCALE_KEY) as SupportedLocale) || 'en'
  );

  useEffect(() => {
    localStorage.setItem(LOCALE_KEY, locale);
    document.documentElement.lang = locale;
  }, [locale]);

  return { locale, setLocale, t: DICTIONARIES[locale] };
}

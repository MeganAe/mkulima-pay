import { fr } from './fr';
import { sw } from './sw';
import { useAppStore } from '../store/useAppStore';

export type Translations = typeof fr | typeof sw;

export function useT(): { t: Translations; lang: 'fr' | 'sw' } {
  const language = useAppStore((s) => s.language);
  return {
    t: language === 'sw' ? sw : fr,
    lang: language,
  };
}

export function formatTpl(template: string, vars: Record<string, string | number>): string {
  let out = template;
  for (const [key, val] of Object.entries(vars)) {
    out = out.replace(`{{${key}}}`, String(val));
  }
  return out;
}

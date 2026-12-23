/**
 * Minimal two-language support: the current language, typed interface texts, and localized data values.
 */
import { createPreference } from '../lib/preference';
import { en } from './en';
import { vi } from './vi';

/** Every language of the site. */
export const LANGUAGES = ['en', 'vi'] as const;
export type Language = (typeof LANGUAGES)[number];

/** A value that exists in both languages. Use it for content in data files. */
export interface Localized<T = string> {
  en: T;
  vi: T;
}

/** Key of an interface text. */
export type MessageKey = keyof typeof en;

/** Extracts the `{placeholder}` names from a message, so that `t()` can require them. */
type Placeholders<Message extends string> = Message extends `${string}{${infer Name}}${infer Rest}`
  ? Name | Placeholders<Rest>
  : never;

/** The second argument of `t()`: required when the message has placeholders, absent otherwise. */
type MessageArgs<Key extends MessageKey> = [Placeholders<(typeof en)[Key]>] extends [never]
  ? []
  : [params: Record<Placeholders<(typeof en)[Key]>, string | number>];

/** Returns the interface text for a key in one language. */
export type Translate = <Key extends MessageKey>(key: Key, ...args: MessageArgs<Key>) => string;

export const LANGUAGE_STORAGE_KEY = 'eotw-language';

const MESSAGES: Record<Language, Record<MessageKey, string>> = { en, vi };

/**
 * Language on the first visit, before the visitor has chosen one: Vietnamese for a Vietnamese browser, else English.
 * This is still a proposal in CLAUDE.md. To change the rule, change only this function.
 */
export function firstVisitLanguage(browserLanguage: string): Language {
  return /^vi(-|$)/i.test(browserLanguage) ? 'vi' : 'en';
}

const languagePreference = createPreference<Language>({
  key: LANGUAGE_STORAGE_KEY,
  values: LANGUAGES,
  detect: () => firstVisitLanguage(navigator.language),
});

/** Replaces each `{name}` in a message. A name without a value is left as it is. */
export function formatMessage(message: string, params: Record<string, string | number>): string {
  return message.replace(/\{(\w+)\}/g, (placeholder, name: string) => String(params[name] ?? placeholder));
}

/** Creates the `t()` function of one language. */
function createTranslate(language: Language): Translate {
  return (key, ...args) => formatMessage(MESSAGES[language][key], args[0] ?? {});
}

/** One stable `t()` per language, so it is safe in hook dependency lists. */
const TRANSLATE: Record<Language, Translate> = { en: createTranslate('en'), vi: createTranslate('vi') };

/** One stable `pick()` per language. */
const PICK = {
  en: <T>(value: Localized<T>) => value.en,
  vi: <T>(value: Localized<T>) => value.vi,
};

/**
 * Hook for everything language-related. `t` returns an interface text, `pick` returns the right
 * side of a `Localized` value. Components using it re-render when the language changes.
 */
export function useI18n() {
  const language = languagePreference.use();
  return { language, setLanguage: languagePreference.set, t: TRANSLATE[language], pick: PICK[language] };
}

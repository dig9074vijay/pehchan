import { SupportedLocale, UIStringSection, UI_STRINGS } from '../constants/UIStrings';

/**
 * Returns the UI label map for a given section and locale.
 *
 * Falls back to English silently when the requested locale is not yet
 * available in UI_STRINGS. This makes it safe to read `application.language`
 * directly without validating it first.
 *
 * @param section - The screen/feature section (e.g. 'personalDetails')
 * @param locale  - BCP-47-style language tag stored on the application (e.g. 'en', 'hi')
 */
export function getLabels(section: UIStringSection, locale: string): Record<string, string> {
  const resolvedLocale: SupportedLocale = (UI_STRINGS[locale as SupportedLocale] ? locale : 'en') as SupportedLocale;
  return UI_STRINGS[resolvedLocale][section] ?? {};
}

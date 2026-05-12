import { SupportedLocale, UIStringSection, SectionLabels } from '../constants/UIStringTypes';
import { UI_STRINGS } from '../constants/UIStrings';

/**
 * Returns the UI label map for a given section and locale.
 *
 * The return type is inferred from SectionLabels[S] — TypeScript will enforce
 * that all keys defined in UI_STRINGS['en'][section] are present on the result.
 *
 * Falls back to English silently when the requested locale is not yet
 * available in UI_STRINGS.
 *
 * @param section - The screen/feature section (e.g. 'personalDetails')
 * @param locale  - BCP-47-style language tag (e.g. 'en', 'hi')
 */
export function getLabels<S extends UIStringSection>(section: S, locale: string): SectionLabels[S] {
  const resolvedLocale: SupportedLocale = (UI_STRINGS[locale as SupportedLocale] ? locale : 'en') as SupportedLocale;
  return UI_STRINGS[resolvedLocale][section];
}

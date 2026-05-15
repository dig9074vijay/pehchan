/**
 * UI_STRINGS — codebase-managed localisation strings.
 *
 * Structure: UI_STRINGS[locale][section][key]
 *
 * Each section maps to one screen / API endpoint so that each API only
 * returns its own slice. Adding a new locale is a matter of duplicating
 * the 'en' block and translating the values.
 *
 * Future: This object mirrors a potential `ui_strings` DB table with
 * columns (section, locale, key, value). The getLabels() helper is
 * designed to be swapped for a DB query without touching callers.
 *
 * Types and DTO interfaces live in UIStringTypes.ts.
 */

import { SupportedLocale, SectionLabels } from './UIStringTypes';

// Re-export all types so existing imports from this file continue to work.
export * from './UIStringTypes';

export const UI_STRINGS: Record<SupportedLocale, SectionLabels> = {
  en: {
    signature: {
      // ── Page header ────────────────────────────────────────────────────────
      stepLabel: '3. PROFILE DETAILS',
      pageTitle: 'Signature Verification',
      pageSubtitle: 'Provide your valid signature to verify below declarations',

      // ── Declaration ────────────────────────────────────────────────────────
      declarationTitle: 'By accepting, you are agreeing to the following conditions:',
      declarationPoint1: 'No regulatory action taken against the client in past 3 years.',
      declarationPoint2: "I'm an Indian citizen and residing in India.",
      declarationPoint3: "I'm not a PEP (politically exposed person) or related to a PEP.",

      // ── Running account authorization ──────────────────────────────────────
      runningAccountAuthLabel: 'Running Account Authorization for :',
      runningAccountAuthOption30Days: '30 Days',
      runningAccountAuthOption60Days: '60 Days',
      runningAccountAuthOption90Days: '90 Days',

      // ── Contract note preference ───────────────────────────────────────────
      contractNoteLabel: 'Preferred mode to receive contract note:',
      contractNoteOptionElectronic: 'Electronics',
      contractNoteOptionPhysical: 'Physical',

      // ── Signature chooser ──────────────────────────────────────────────────
      chooseSignatureTitle: 'Choose your signature',
      drawSignatureLink: 'OR DRAW YOUR SIGNATURE',
      drawSignatureTitle: 'Draw your signature below',
      clearButton: 'CLEAR',

      // ── CTA ────────────────────────────────────────────────────────────────
      ctaButton: 'AGREE & PROCEED',
    },
  },
};

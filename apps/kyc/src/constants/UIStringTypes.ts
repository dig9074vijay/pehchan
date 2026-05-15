/**
 * UIStringTypes — TypeScript interfaces and DTO shapes for UI string sections.
 *
 * Internal (raw) interfaces mirror the flat key-per-option shape stored in UI_STRINGS.
 * DTO interfaces group option sets into arrays for clean API responses to clients.
 *
 * Add a new section:
 *   1. Add a raw interface (e.g. BankDetailsLabels)
 *   2. Add a DTO interface (e.g. BankDetailsLabelsDTO) with options collapsed into arrays
 *   3. Register both in SectionLabels below
 */

export type SupportedLocale = 'en'; // extend as: 'en' | 'hi' | 'mr' …

// ── Raw label interfaces (one per screen/section) ─────────────────────────────
// These are the source of truth: UI_STRINGS values are checked against them at
// compile time, and getLabels() return type is inferred from SectionLabels[S].

export interface SignatureLabels {
  // Page header
  stepLabel: string;
  pageTitle: string;
  pageSubtitle: string;
  // Declaration section
  declarationTitle: string;
  declarationPoint1: string;
  declarationPoint2: string;
  declarationPoint3: string;
  // Running account authorization
  runningAccountAuthLabel: string;
  runningAccountAuthOption30Days: string;
  runningAccountAuthOption60Days: string;
  runningAccountAuthOption90Days: string;
  // Contract note preference
  contractNoteLabel: string;
  contractNoteOptionElectronic: string;
  contractNoteOptionPhysical: string;
  // Signature chooser
  chooseSignatureTitle: string;
  drawSignatureLink: string;
  drawSignatureTitle: string;
  clearButton: string;
  // CTA
  ctaButton: string;
}

// ── Section map — drives getLabels() return type inference ────────────────────
export type SectionLabels = {
  signature: SignatureLabels;
};

export type UIStringSection = keyof SectionLabels;

// ── DTO interfaces — option sets collapsed into arrays for API responses ───────

/** DTO shape returned to clients — groups option sets as arrays instead of individual keys. */
export interface SignatureLabelsDTO {
  stepLabel: string;
  pageTitle: string;
  pageSubtitle: string;
  declarationTitle: string;
  declarationPoint1: string;
  declarationPoint2: string;
  declarationPoint3: string;
  runningAccountAuthLabel: string;
  /** [30 days, 60 days, 90 days] */
  runningAccountAuthOptions: string[];
  contractNoteLabel: string;
  /** [Electronic, Physical] */
  contractNoteOptions: string[];
  chooseSignatureTitle: string;
  drawSignatureLink: string;
  drawSignatureTitle: string;
  clearButton: string;
  ctaButton: string;
}

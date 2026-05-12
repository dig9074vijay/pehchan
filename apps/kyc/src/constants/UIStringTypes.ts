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

export interface PersonalDetailsLabels {
  // Page header
  stepLabel: string;
  pageTitle: string;
  pageSubtitle: string;
  // Gender
  genderLabel: string;
  genderOptionMale: string;
  genderOptionFemale: string;
  genderOptionNonBinary: string;
  genderError: string;
  // Father name
  fatherNameLabel: string;
  fatherNamePlaceholder: string;
  fatherNameError: string;
  // Occupation
  occupationLabel: string;
  occupationOptionBusiness: string;
  occupationOptionPrivateSector: string;
  occupationOptionPublicSector: string;
  occupationOptionGovernmentService: string;
  occupationOptionProfessional: string;
  occupationOptionOthers: string;
  occupationError: string;
  // Trading experience
  tradingExperienceLabel: string;
  tradingExperiencePlaceholder: string;
  tradingExperienceOptionBelow1Year: string;
  tradingExperienceOption1To3Years: string;
  tradingExperienceOption3To5Years: string;
  tradingExperienceOptionAbove5Years: string;
  tradingExperienceError: string;
  // Annual income
  incomeSegmentLabel: string;
  incomeSegmentPlaceholder: string;
  incomeSegmentOptionBelow1Lac: string;
  incomeSegmentOption1To5Lac: string;
  incomeSegmentOption5To10Lac: string;
  incomeSegmentOption1To25Lac: string;
  incomeSegmentOption25LacTo1Cr: string;
  incomeSegmentOptionAbove1Cr: string;
  incomeSegmentError: string;
  // Segments
  segmentsLabel: string;
  segmentsOptionEquityNSE: string;
  segmentsOptionEquityBSE: string;
  segmentsOptionFAndONSE: string;
  segmentsOptionFAndOBSE: string;
  segmentsError: string;
  // CTA
  ctaConfirmAndProceed: string;
  // Terms
  termsPrefix: string;
  termsLinkText: string;
  termsSuffix: string;
  termsLinkKey: string;
  // F&O warning modal
  fandoWarningModalTitle: string;
  fandoWarningModalBodyPrefix: string;
  fandoWarningModalBodyHighlight: string;
  fandoWarningModalCtaReselect: string;
  fandoWarningModalCtaRemove: string;
}

export interface NomineeLabels {
  // Page header
  stepLabel: string;
  pageTitle: string;
  // Selection screen
  optionAddNomineeTitle: string;
  optionAddNomineeBadge: string;
  optionAddNomineeDescription: string;
  optionSkipTitle: string;
  optionSkipDescription: string;
  ctaContinue: string;
  // Form — section header (use with nominee number e.g. 'NOMINEE #1')
  nomineeCardHeaderPrefix: string;
  // Form — field labels
  nomineeNameLabel: string;
  nomineeNamePlaceholder: string;
  relationshipLabel: string;
  relationshipPlaceholder: string;
  mobileNumberLabel: string;
  mobileNumberPlaceholder: string;
  emailAddressLabel: string;
  emailAddressPlaceholder: string;
  addressLine1Label: string;
  addressLine1Placeholder: string;
  addressLine2Label: string;
  addressLine2Placeholder: string;
  pincodeLabel: string;
  pincodePlaceholder: string;
  sharePercentageLabel: string;
  sharePercentagePlaceholder: string;
  sharePercentageSuffix: string;
  documentTypeLabel: string;
  documentTypePlaceholder: string;
  documentNumberLabel: string;
  documentNumberPlaceholder: string;
  // Form actions
  ctaAddAnotherNominee: string;
  ctaSaveAndContinue: string;
  ctaSkipNominees: string;
}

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
  personalDetails: PersonalDetailsLabels;
  nominee: NomineeLabels;
  signature: SignatureLabels;
};

export type UIStringSection = keyof SectionLabels;

// ── DTO interfaces — option sets collapsed into arrays for API responses ───────

/** DTO shape returned to clients — groups option sets as arrays instead of individual keys. */
export interface PersonalDetailsLabelsDTO {
  stepLabel: string;
  pageTitle: string;
  pageSubtitle: string;
  genderLabel: string;
  /** [Male, Female, Non-Binary] */
  genderOptions: string[];
  genderError: string;
  fatherNameLabel: string;
  fatherNamePlaceholder: string;
  fatherNameError: string;
  occupationLabel: string;
  /** [Business, Private Sector, Public Sector, Government Service, Professional, Others] */
  occupationOptions: string[];
  occupationError: string;
  tradingExperienceLabel: string;
  tradingExperiencePlaceholder: string;
  /** [Below 1 Year, 1-3 Years, 3-5 Years, Above 5 Years] */
  tradingExperienceOptions: string[];
  tradingExperienceError: string;
  incomeSegmentLabel: string;
  incomeSegmentPlaceholder: string;
  /** [Below 1 Lac, 1-5 Lac, 5-10 Lac, 10-25 Lac, 25 Lac-1 Cr, Above 1 Cr] */
  incomeSegmentOptions: string[];
  incomeSegmentError: string;
  segmentsLabel: string;
  /** [Equity NSE, Equity BSE, F&O NSE, F&O BSE] */
  segmentsOptions: string[];
  segmentsError: string;
  ctaConfirmAndProceed: string;
  termsPrefix: string;
  termsLinkText: string;
  termsSuffix: string;
  termsLinkKey: string;
  fandoWarningModalTitle: string;
  fandoWarningModalBodyPrefix: string;
  fandoWarningModalBodyHighlight: string;
  fandoWarningModalCtaReselect: string;
  fandoWarningModalCtaRemove: string;
}

/** NomineeLabels and its DTO shape are identical — no option groups to collapse. */
export type NomineeLabelsDTO = NomineeLabels;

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

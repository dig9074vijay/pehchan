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
 */

export type SupportedLocale = 'en'; // extend as: 'en' | 'hi' | 'mr' …

// ── Concrete label interfaces — one per screen/section ────────────────────────
// These act as the contract: getLabels() return type matches this exactly,
// and UI_STRINGS values are checked against it at compile time.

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
  // Title options
  //
  // titleOptionMr: string;
  // titleOptionMrs: string;
  // titleOptionMiss: string;
  // titleOptionMs: string;
  //titleOptionMessrs: string;
  // Relationship options
  //
  // relationOptionSpouse: string;
  // relationOptionSon: string;
  // relationOptionDaughter: string;
  // relationOptionFather: string;
  // relationOptionMother: string;
  // relationOptionBrother: string;
  // relationOptionSister: string;
  // relationOptionGrandSon: string;
  // relationOptionGrandDaughter: string;
  // relationOptionGrandFather: string;
  // relationOptionGrandMother: string;
  // relationOptionOthers: string;
  //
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

// Add new section interfaces here as screens are added, e.g.:
// export interface BankDetailsLabels { ... }

/** DTO shape returned to clients — groups option sets as arrays instead of individual keys. */
export interface PersonalDetailsLabelsDTO {
  stepLabel: string;
  pageTitle: string;
  pageSubtitle: string;
  // Gender
  genderLabel: string;
  /** [Male, Female, Non-Binary] */
  genderOptions: string[];
  genderError: string;
  // Father name
  fatherNameLabel: string;
  fatherNamePlaceholder: string;
  fatherNameError: string;
  // Occupation
  occupationLabel: string;
  /** [Business, Private Sector, Public Sector, Government Service, Professional, Others] */
  occupationOptions: string[];
  occupationError: string;
  // Trading experience
  tradingExperienceLabel: string;
  tradingExperiencePlaceholder: string;
  /** [Below 1 Year, 1-3 Years, 3-5 Years, Above 5 Years] */
  tradingExperienceOptions: string[];
  tradingExperienceError: string;
  // Annual income
  incomeSegmentLabel: string;
  incomeSegmentPlaceholder: string;
  /** [Below 1 Lac, 1-5 Lac, 5-10 Lac, 10-25 Lac, 25 Lac-1 Cr, Above 1 Cr] */
  incomeSegmentOptions: string[];
  incomeSegmentError: string;
  // Segments
  segmentsLabel: string;
  /** [Equity NSE, Equity BSE, F&O NSE, F&O BSE] */
  segmentsOptions: string[];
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

/** DTO shape returned to clients — mirrors NomineeLabels with all fields explicitly declared. */
export interface NomineeLabelsDTO {
  stepLabel: string;
  pageTitle: string;
  optionAddNomineeTitle: string;
  optionAddNomineeBadge: string;
  optionAddNomineeDescription: string;
  optionSkipTitle: string;
  optionSkipDescription: string;
  ctaContinue: string;
  nomineeCardHeaderPrefix: string;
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
  ctaAddAnotherNominee: string;
  ctaSaveAndContinue: string;
  ctaSkipNominees: string;
}

/** DTO shape returned to clients — mirrors NomineeLabels with all fields explicitly declared. */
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

export type UIStringSection = keyof SectionLabels;

// Maps section name → its label interface. getLabels<S> uses this for return type inference.
export type SectionLabels = {
  personalDetails: PersonalDetailsLabels;
  nominee: NomineeLabels;
  signature: SignatureLabels;
};

export const UI_STRINGS: Record<SupportedLocale, SectionLabels> = {
  en: {
    personalDetails: {
      // ── Page header ────────────────────────────────────────────────────────
      stepLabel: '3. PROFILE DETAILS',
      pageTitle: 'Confirm your Profile',
      pageSubtitle: 'These details are collected as per official guidelines.',

      // ── Gender ─────────────────────────────────────────────────────────────
      genderLabel: 'Select your gender',
      genderOptionMale: 'Male',
      genderOptionFemale: 'Female',
      genderOptionNonBinary: 'Non Binary',
      genderError: 'Please select your gender to proceed',

      // ── Parent / Father name ────────────────────────────────────────────────
      fatherNameLabel: 'Father name (As per PAN Card)',
      fatherNamePlaceholder: 'Enter Parent Name',
      fatherNameError: "Please provide father's name",

      // ── Mother name (not shown on screen but present in API) ────────────────
      // motherNameLabel: 'Mother\'s Name',
      // motherNamePlaceholder: 'Enter mother\'s name',
      // motherNameError: 'Please provide mother\'s name',

      // ── Spouse name (conditional — shown when married) ──────────────────────
      // spouseNameLabel: 'Spouse\'s Name',
      // spouseNamePlaceholder: 'Enter spouse\'s name',
      // spouseNameError: 'Please provide spouse\'s name',

      // ── Marital status ──────────────────────────────────────────────────────
      // maritalStatusLabel: 'Marital Status',
      // maritalStatusPlaceholder: 'Select marital status',
      // maritalStatusOptionSingle: 'Single',
      // maritalStatusOptionMarried: 'Married',
      // maritalStatusOptionOthers: 'Others',
      // maritalStatusError: 'Please select your marital status',

      // ── Occupation ──────────────────────────────────────────────────────────
      occupationLabel: 'Which occupation describes you?',
      occupationOptionBusiness: 'Business',
      occupationOptionPrivateSector: 'Private Sector',
      occupationOptionPublicSector: 'Public Sector',
      occupationOptionGovernmentService: 'Government Service',
      occupationOptionProfessional: 'Professional',
      occupationOptionOthers: 'Others',
      occupationError: 'Please select occupation to proceed',

      // ── Trading experience ──────────────────────────────────────────────────
      tradingExperienceLabel: 'What is your trading experience?',
      tradingExperiencePlaceholder: 'Select trading experience',
      tradingExperienceOptionBelow1Year: 'Below 1 year',
      tradingExperienceOption1To3Years: '1-3 years',
      tradingExperienceOption3To5Years: '3-5 years',
      tradingExperienceOptionAbove5Years: 'Above 5 years',
      tradingExperienceError: 'Please select your trading experience',

      // ── Annual income ───────────────────────────────────────────────────────
      incomeSegmentLabel: 'Your Annual Income',
      incomeSegmentPlaceholder: 'Select income range',
      incomeSegmentOptionBelow1Lac: 'Less than ₹1 Lac',
      incomeSegmentOption1To5Lac: '1-5 Lac',
      incomeSegmentOption5To10Lac: '5-10 Lac',
      incomeSegmentOption1To25Lac: '1-25 Lac',
      incomeSegmentOption25LacTo1Cr: '25 Lac-1 Cr',
      incomeSegmentOptionAbove1Cr: 'More than 1 Cr',
      incomeSegmentError: 'Please select your annual income',

      // ── Segments ────────────────────────────────────────────────────────────
      segmentsLabel: 'Segment to activate',
      segmentsOptionEquityNSE: 'Equity (NSE)',
      segmentsOptionEquityBSE: 'Equity (BSE)',
      segmentsOptionFAndONSE: 'F&O (NSE)',
      segmentsOptionFAndOBSE: 'F&O (BSE)',
      //segmentsOptionEquityAndFAndOBothExchanges: 'Equity & F&O (BSE+NSE)',
      segmentsError: 'Please select segment to proceed',

      // ── CTA button ──────────────────────────────────────────────────────────
      ctaConfirmAndProceed: 'CONFIRM & PROCEED',

      // ── Bottom terms & conditions ───────────────────────────────────────────
      termsPrefix: 'By continuing you confirm that the details and agree to the ',
      termsLinkText: 'Standard Fees',
      termsSuffix: ' and charges levied against your account.',
      termsLinkKey: 'standard_fees',

      // ── F&O income warning modal ────────────────────────────────────────────
      fandoWarningModalTitle: 'Important Information Regarding Your Account',
      fandoWarningModalBodyPrefix: 'Based on the annual income you selected (less than 1 lakh), ',
      fandoWarningModalBodyHighlight: 'we might not be able to enable F&O segment',
      fandoWarningModalCtaReselect: 'RESELECT INCOME',
      fandoWarningModalCtaRemove: 'REMOVE F&O',
    },
    nominee: {
      // ── Page header ────────────────────────────────────────────────────────
      stepLabel: '3. PROFILE DETAILS',
      pageTitle: 'Add Nominees for your Investments',

      // ── Selection screen ───────────────────────────────────────────────────
      optionAddNomineeTitle: 'Add Nominee',
      optionAddNomineeBadge: 'Recommended',
      optionAddNomineeDescription: 'Nominee details are required to designate a beneficiary for your account in case of unforeseen events.',
      optionSkipTitle: "I don't want to add nominees now",
      optionSkipDescription: 'Do it later from the profile settings',
      ctaContinue: 'CONTINUE',

      // ── Form — section header ──────────────────────────────────────────────
      // Client appends the nominee number: `${nomineeCardHeaderPrefix}${n}` → 'NOMINEE #1'
      nomineeCardHeaderPrefix: 'NOMINEE #',

      // ── Form — field labels & placeholders ────────────────────────────────
      nomineeNameLabel: 'Nominee Name*',
      nomineeNamePlaceholder: 'Enter nominee name',
      relationshipLabel: 'Relationship*',
      relationshipPlaceholder: 'Enter your relationship with nominee',
      mobileNumberLabel: 'Mobile Number*',
      mobileNumberPlaceholder: 'Enter Mobile Number',
      emailAddressLabel: 'Email Address*',
      emailAddressPlaceholder: 'Enter email address',
      addressLine1Label: 'Address line 1*',
      addressLine1Placeholder: 'Enter address line 1',
      addressLine2Label: 'Address line 2',
      addressLine2Placeholder: 'Enter address line 2 (Optional)',
      pincodeLabel: 'Pincode',
      pincodePlaceholder: 'Enter pincode',
      sharePercentageLabel: 'Share Percentage',
      sharePercentagePlaceholder: 'eg: 50%',
      sharePercentageSuffix: '%',
      documentTypeLabel: 'Document Type',
      documentTypePlaceholder: 'Select type',
      documentNumberLabel: 'Document Number',
      documentNumberPlaceholder: 'Enter Number',

      // ── Title options ──────────────────────────────────────────────────────
      // titleOptionMr: 'Mr',
      // titleOptionMrs: 'Mrs',
      // titleOptionMiss: 'Miss',
      // titleOptionMs: 'Ms',
      // titleOptionMessrs: 'M/S',

      // ── Relationship options ───────────────────────────────────────────────
      // relationOptionSpouse: 'Spouse',
      // relationOptionSon: 'Son',
      // relationOptionDaughter: 'Daughter',
      // relationOptionFather: 'Father',
      // relationOptionMother: 'Mother',
      // relationOptionBrother: 'Brother',
      // relationOptionSister: 'Sister',
      // relationOptionGrandSon: 'Grand-Son',
      // relationOptionGrandDaughter: 'Grand-Daughter',
      // relationOptionGrandFather: 'Grand-Father',
      // relationOptionGrandMother: 'Grand-Mother',
      // relationOptionOthers: 'Others',

      // ── Form actions ───────────────────────────────────────────────────────
      ctaAddAnotherNominee: '+ ADD ANOTHER NOMINEE DETAILS',
      ctaSaveAndContinue: 'SAVE & CONTINUE',
      ctaSkipNominees: "I DON'T WANT TO ADD NOMINEES",
    },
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

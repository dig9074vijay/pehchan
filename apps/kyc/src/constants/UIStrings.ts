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

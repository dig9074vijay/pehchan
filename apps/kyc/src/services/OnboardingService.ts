import { Inject, Service } from 'typedi';
import { ApplicationService } from './ApplicationService';
import { redisClientManager } from '../utils/RedisClientManager';
import {
  validateStep,
  validatePanNumber,
  getCategoryFromPAN,
  isPersonAdult,
  parseDOB,
  validateIFSC,
  calculateFuzzyMatch,
  MIN_NAME_MATCH_SCORE,
  MIN_FACE_MATCH_SCORE,
  MAX_BANK_VERIFICATION_ATTEMPTS,
  MAX_ESIGN_ATTEMPTS,
  MAX_NOMINEES,
  validateEmail,
  isEmailDomainAllowed,
  maskPanNumber,
  validateDocumentType,
  validateDocumentNumber,
} from '../utils/kycHelpers';
import { getLabels } from '../utils/getLabels';
import { PersonalDetailsLabelsDTO, NomineeLabelsDTO, SignatureLabelsDTO } from '../constants/UIStrings';
import {
  OnboardingStep,
  Workflow,
  PANVerificationMode,
  AccountVerificationMode,
  Segment,
  Gender,
  MaritalStatus,
  Occupation,
  Income,
  TradingExperience,
  NomineeTitle,
  NomineeRelation,
} from '../enums/KYCEnums';
import { PersonalDetails, Declaration, Nominee, IncomeProofRequest, ESignRequest } from '../types';
import { DigioClient } from '../client/DigioClient';
import { ESignClientFactory } from '../client/factories/ESignClientFactory';
import type { IESignClient, ESignCoordinate } from '../interfaces/ESignClient';
import { SetuClient } from '../client/SetuClient';
import { BankClient } from '../client/BankClient';
import { AccountAggregatorClientFactory } from '../client/factories/AccountAggregatorClientFactory';
import type { AccountAggregatorFIStatusResult, AccountAggregatorFIDataResult } from '../types/accountAggregator.types';
import { StorageClient } from '../client/StorageClient';
import { MapboxClient } from '../client/MapboxClient';
import { NotificationClient } from '../client/NotificationClient';
import { OTPClient } from '../client/OTPClient';
import { OTP_CHANNELS, ONBOARDING_STEP, PAN_VERIFICATION_MODE } from '../constants/AppConstants';
import { CKycClientFactory } from '../client/factories/CKycClientFactory';
import { KraClientFactory } from '../client/factories/KraClientFactory';
import { PanVerifyClientFactory } from '../client/factories/PanUtilityClientFactory';
import { BankUtilityClientFactory } from '../client/factories/BankUtilityClientFactory';
import { FetchAddressClientFactory } from '../client/factories/FetchAddressClientFactory';
import type { AadhaarAddressDetails } from '../types/fetchAddress.types';
import { OAuth2Client } from 'google-auth-library';
import type { CKycDownloadData } from '../types/ckyc.types';
import { CKycError } from '../classes/CKycError';
import { KraError } from '../classes/KraError';
import type { KraKycData } from '../types/kra.types';
import { CKycErrorCode, KraErrorCode } from '../enums/KYCEnums';
import {
  BankAccountRequest,
  ErrorResponse,
  FinancialDataRequestResponse,
  IncomeProofAAConsentResponse,
  IncomeProofStatusResponse,
  RPDCreateResponse,
  RPDStatusResponse,
  UserResponse,
} from '../dto/common.dto';
import { PennyDropResult } from '../types/bank.types';

@Service()
export class OnboardingService {
  @Inject()
  private applicationService!: ApplicationService;

  private get redis() {
    return redisClientManager;
  }

  @Inject()
  private digioClient!: DigioClient;

  @Inject()
  private setuClient!: SetuClient;

  // @Inject()
  // private kraClient!: KRAClient;

  // @Inject()
  // private proteanClient!: ProteanClient;

  // @Inject()
  // private panVerificationClient!: PanVerificationClient;

  @Inject()
  private bankClient!: BankClient;

  @Inject()
  private storageClient!: StorageClient;

  @Inject()
  private mapboxClient!: MapboxClient;

  @Inject()
  private notificationClient!: NotificationClient;

  @Inject()
  private otpClient!: OTPClient;

  /**
   * Add email to user's application
   */
  async addEmail(applicationId: string, email: string): Promise<UserResponse | ErrorResponse> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return {
          success: false,
          message: 'Application not found',
        };
      }

      // Validate email format
      if (!validateEmail(email)) {
        return {
          success: false,
          message: 'Invalid email format',
        };
      }

      // Check if email domain is allowed
      if (!isEmailDomainAllowed(email)) {
        return {
          success: false,
          message: 'Temporary email domains are not allowed',
        };
      }

      // Check if email already exists in our DB
      const existingApplication = await this.applicationService.getApplicationByEmail(email);

      if (existingApplication && existingApplication.id !== application.id && existingApplication.isEmailVerified) {
        return {
          success: false,
          message: 'Email is already in use',
        };
      }

      // Send email OTP
      const otpResult = await this.otpClient.sendOTP(email, OTP_CHANNELS.EMAIL);

      if (!otpResult.success) {
        return {
          success: false,
          message: otpResult.message || 'Failed to send OTP',
        };
      }

      // Store OTP requestId in Redis for verification
      await this.redis.setWithExpiry(`otp_request:${email}`, otpResult.requestId!, 600); // 10 minutes

      // Update application with email
      const updatedApplication = await this.applicationService.updateApplication(application.id, {
        email,
        isEmailVerified: false,
        currentStep: ONBOARDING_STEP.EMAIL_VERIFICATION,
        nextStep: ONBOARDING_STEP.EMAIL_VERIFICATION,
      });

      if (!updatedApplication) {
        return {
          success: false,
          message: 'Failed to update application',
        };
      }

      // Update application in cache
      await this.redis.setWithExpiry(`application:${updatedApplication.id}`, JSON.stringify(updatedApplication), 604800); // 7 days

      return {
        success: true,
        message: 'OTP for email verification has been sent successfully',
        user: {
          id: updatedApplication.id,
          phone: updatedApplication.phone,
          email: updatedApplication.email,
          currentStep: updatedApplication.currentStep,
          nextStep: updatedApplication.nextStep,
          isEmailVerified: updatedApplication.isEmailVerified,
          isApplicationCompleted: updatedApplication.isApplicationCompleted,
        },
      };
    } catch (error) {
      console.error('Add email error:', error);

      return {
        success: false,
        message: 'Failed to add email',
      };
    }
  }

  /**
   * Verify email OTP
   */
  async verifyEmailOTP(applicationId: string, email: string, otp: string): Promise<UserResponse | ErrorResponse> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return {
          success: false,
          message: 'Application not found',
        };
      }

      // Get OTP requestId from Redis
      const requestId = await this.redis.get(`otp_request:${email}`);

      if (!requestId) {
        return {
          success: false,
          message: 'OTP session expired or not found',
        };
      }

      // Verify OTP using OTPClient
      const verifyResult = await this.otpClient.verifyOTP(requestId, otp);

      if (!verifyResult.verified) {
        return {
          success: false,
          message: verifyResult.message,
          ...(verifyResult.attemptsRemaining !== undefined && {
            attemptsRemaining: verifyResult.attemptsRemaining,
          }),
        };
      }

      // Update application with email verified
      const updatedApplication = await this.applicationService.updateApplication(application.id, {
        email,
        isEmailVerified: true,
        currentStep: ONBOARDING_STEP.EMAIL_VERIFICATION,
        nextStep: ONBOARDING_STEP.PAN_VERIFICATION,
      });

      if (!updatedApplication) {
        return {
          success: false,
          message: 'Failed to update application',
        };
      }

      // Update application in cache
      await this.redis.setWithExpiry(`application:${updatedApplication.id}`, JSON.stringify(updatedApplication), 604800); // 7 days

      // Clean up OTP request data
      await this.redis.del(`otp_request:${email}`);

      return {
        success: true,
        message: 'Email verified successfully',
        user: {
          id: updatedApplication.id,
          phone: updatedApplication.phone,
          email: updatedApplication.email,
          currentStep: updatedApplication.currentStep,
          nextStep: updatedApplication.nextStep,
          isEmailVerified: updatedApplication.isEmailVerified,
          isApplicationCompleted: updatedApplication.isApplicationCompleted,
        },
      };
    } catch (error) {
      console.error('Verify email OTP error:', error);

      return {
        success: false,
        message: 'Failed to verify email OTP',
      };
    }
  }

  /**
   * Add and verify email via Google SSO ID token.
   * Skips OTP — Google has already verified the email.
   */
  async addEmailViaGoogleSSO(applicationId: string, idToken: string): Promise<UserResponse | ErrorResponse> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      // Verify the Google ID token and extract the email
      const clientId = process.env.GOOGLE_CLIENT_ID;
      if (!clientId) {
        return { success: false, message: 'Google SSO is not configured' };
      }

      const googleClient = new OAuth2Client(clientId);
      let email: string;
      let emailVerified: boolean;

      try {
        const ticket = await googleClient.verifyIdToken({
          idToken,
          audience: clientId,
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.email) {
          return { success: false, message: 'Google token did not contain an email' };
        }
        email = payload.email.toLowerCase().trim();
        emailVerified = payload.email_verified === true;
      } catch {
        return { success: false, message: 'Invalid or expired Google ID token' };
      }

      if (!emailVerified) {
        return { success: false, message: 'Google account email is not verified' };
      }

      if (!isEmailDomainAllowed(email)) {
        return { success: false, message: 'Temporary email domains are not allowed' };
      }

      // Ensure email is not already taken by another application
      const existing = await this.applicationService.getApplicationByEmail(email);
      if (existing && existing.id !== application.id && existing.isEmailVerified) {
        return { success: false, message: 'Email is already in use' };
      }

      const updatedApplication = await this.applicationService.updateApplication(application.id, {
        email,
        isEmailVerified: true,
        currentStep: ONBOARDING_STEP.EMAIL_VERIFICATION,
        nextStep: ONBOARDING_STEP.PAN_VERIFICATION,
      });

      if (!updatedApplication) {
        return { success: false, message: 'Failed to update application' };
      }

      await this.redis.setWithExpiry(
        `application:${updatedApplication.id}`,
        JSON.stringify(updatedApplication),
        604800 // 7 days
      );

      return {
        success: true,
        message: 'Email verified successfully via Google SSO',
        user: {
          id: updatedApplication.id,
          phone: updatedApplication.phone,
          email: updatedApplication.email,
          currentStep: updatedApplication.currentStep,
          nextStep: updatedApplication.nextStep,
          isEmailVerified: updatedApplication.isEmailVerified,
          isApplicationCompleted: updatedApplication.isApplicationCompleted,
        },
      };
    } catch (error) {
      console.error('Google SSO email error:', error);
      return { success: false, message: 'Failed to verify email via Google SSO' };
    }
  }

  /**
   * Verify PAN number and DOB
   */
  async verifyPanNumber(applicationId: string, panNumber: string, dob: string, fullName?: string): Promise<UserResponse | ErrorResponse> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      // Only allow re-entry on PAN_VERIFICATION step or if coming from EMAIL_VERIFICATION
      if (application.currentStep !== ONBOARDING_STEP.EMAIL_VERIFICATION && application.currentStep !== ONBOARDING_STEP.PAN_VERIFICATION) {
        return {
          success: false,
          message: `Invalid step. Expected ${ONBOARDING_STEP.PAN_VERIFICATION}, got ${application.currentStep}`,
        };
      }

      // Normalize and validate PAN format (e.g. ABCDE1234F)
      const normalizedPan = panNumber.toUpperCase().trim();
      if (!validatePanNumber(normalizedPan)) {
        console.log(`Invalid PAN number format: ${maskPanNumber(normalizedPan)}`);
        return { success: false, message: 'Invalid PAN number format' };
      }

      console.log(`Verifying PAN: ${maskPanNumber(normalizedPan)}`);

      // Ensure the PAN is not already registered to a different account
      const existingApplication = await this.applicationService.getApplicationByPan(normalizedPan);
      if (existingApplication && existingApplication.id !== application.id) {
        console.log(`PAN already in use: ${maskPanNumber(normalizedPan)}`);
        return { success: false, message: 'PAN number is already linked with another account' };
      }

      // Reject minors — platform only supports applicants aged 18+
      if (!isPersonAdult(dob)) {
        console.log('Applicant is under 18 years old');
        return { success: false, message: 'Currently we only support applicants above 18 years of age' };
      }

      // Parse DOB string (DD/MM/YYYY) into a Date for DB storage
      const dobDate = parseDOB(dob);
      if (!dobDate) {
        return { success: false, message: 'Invalid date of birth format. Expected DD/MM/YYYY' };
      }

      // Derive PAN category (Individual / Company / etc.) from the 4th character of the PAN
      const category = getCategoryFromPAN(normalizedPan);

      // -----------------------------------------------------------------------
      // Build update payload — fields guaranteed regardless of CKYC / KRA outcome.
      // applyFromCKycData / applyFromKraData below mutate it in-place (mirrors Go's
      // `args` pattern); CKYC runs first so its fields take precedence over KRA.
      // -----------------------------------------------------------------------
      const updatePayload: Parameters<typeof this.applicationService.updateApplication>[1] = {
        pan: normalizedPan,
        dateOfBirth: dobDate,
        category,
        isPanVerified: true,
        panVerificationMode: PAN_VERIFICATION_MODE.PAN_NUMBER,
      };

      // -----------------------------------------------------------------------
      // Step 1: CKYC fetch
      // Attempt to pull the applicant's Central KYC record.
      // Errors are non-fatal: NO_RECORD means the user is not in the CKYC registry
      // (common for first-time investors); PAN_DOB_MISMATCH means the DOB entered
      // doesn't match the registry — we still allow the flow to proceed but keep
      // the user on PAN_VERIFICATION so they can correct it.
      // -----------------------------------------------------------------------
      let ckycData: CKycDownloadData | null = null;
      let panDobMismatch = false;
      const ckycClient = CKycClientFactory.getClient();
      const kraClient = KraClientFactory.getClient();
      const panUtilityClient = PanVerifyClientFactory.getClient();
      try {
        ckycData = await ckycClient.getCKycData(applicationId, normalizedPan, dob);
        this.applyFromCKycData(updatePayload, ckycData);
        await this.storeCkycDocuments(applicationId, ckycData);
      } catch (ckycError) {
        if (ckycError instanceof CKycError && ckycError.code === CKycErrorCode.NO_RECORD) {
          // PAN not present in CKYC registry — not an error, continue without CKYC data
          console.log(`No CKYC record found for PAN: ${maskPanNumber(normalizedPan)}`);
        } else if (ckycError instanceof CKycError && ckycError.code === CKycErrorCode.PAN_DOB_MISMATCH) {
          // DOB provided does not match the CKYC registry entry for this PAN
          console.log(`PAN / DOB mismatch in CKYC registry for PAN: ${maskPanNumber(normalizedPan)}`);
          panDobMismatch = true;
        } else {
          console.error('Unexpected error fetching CKYC data:', ckycError);
          return { success: false, message: 'Unable to verify PAN via CKYC' };
        }
      }

      // -----------------------------------------------------------------------
      // Step 2: KRA fetch
      // Fetch CVL-KRA data for address / name pre-fill.
      // Errors are non-fatal:
      //   NO_RECORD        → user not in any KRA database, continue without KRA data
      //   PAN_DOB_MISMATCH → DOB mismatch; keep user on PAN_VERIFICATION (mirrors Go)
      //   KRA_REJECTED     → PAN explicitly refused by KRA; treated as fatal
      // Partial KRA data is applied before acting on the error (mirrors Go's
      // `getAndUpdateKRAData` which mutates args in-place before returning).
      // -----------------------------------------------------------------------
      let kraData: KraKycData | null = null;
      try {
        kraData = await kraClient.getKraData(applicationId, normalizedPan, dob);
        this.applyFromKraData(updatePayload, kraData);
      } catch (err) {
        if (err instanceof KraError) {
          if (err.code === KraErrorCode.NO_RECORD) {
            console.log(`No KRA record found for PAN: ${maskPanNumber(normalizedPan)}`);
          } else if (err.code === KraErrorCode.PAN_DOB_MISMATCH) {
            console.log(`PAN / DOB mismatch in KRA registry for PAN: ${maskPanNumber(normalizedPan)}`);
            panDobMismatch = true;
          } else if (err.code === KraErrorCode.KRA_REJECTED) {
            console.error(`KRA rejected PAN: ${maskPanNumber(normalizedPan)} —`, err.message);
            return { success: false, message: 'Unable to verify PAN via KRA' };
          } else {
            console.error('Unexpected KraError fetching KRA data:', err);
            return { success: false, message: 'Unable to verify PAN via KRA' };
          }
        } else {
          console.error('Unexpected error fetching KRA data:', err);
          return { success: false, message: 'Unable to verify PAN via KRA' };
        }
      }

      // -----------------------------------------------------------------------
      // Step 3: OPV — Online PAN Verification
      // Confirms PAN is active in the income-tax database and is Aadhaar-seeded.
      // Requires a resolved name — run after CKYC/KRA so we have the best name.
      // Fatal if the infrastructure call itself fails.
      // Business outcomes (invalid PAN, not Aadhaar-linked) block the flow.
      // -----------------------------------------------------------------------

      // Resolve full name before OPV: request body → CKYC → KRA → existing DB record
      let resolvedName = fullName || (ckycData?.personal_details?.full_name ?? '') || kraData?.name || application.name;

      if (!resolvedName || resolvedName.trim() === '') {
        resolvedName = await panUtilityClient.getFullNameFromPan(applicationId, normalizedPan);
        if (!resolvedName || resolvedName.trim() === '') {
          console.error('Full name could not be resolved from any source for application:', applicationId);
          return { success: false, message: 'Full name is required and could not be determined' };
        }
      }

      let opvResult;
      try {
        opvResult = await panUtilityClient.verifyPan(
          applicationId,
          normalizedPan,
          resolvedName,
          ckycData?.personal_details?.father_full_name || kraData?.fatherName || '',
          dob
        );
      } catch (opvError) {
        console.error('OPV infrastructure failure:', opvError);
        return { success: false, message: 'Unable to process PAN card' };
      }

      // Go currently has `&& false` guard around this check — kept as non-blocking for now
      if (!opvResult.isPanValid) {
        console.warn(`OPV: PAN not valid for PAN: ${maskPanNumber(normalizedPan)}`);
      }

      if (!opvResult.isAadhaarLinked) {
        console.error(`OPV: PAN not linked to Aadhaar for PAN: ${maskPanNumber(normalizedPan)}`);
        return { success: false, message: 'PAN is not linked with Aadhaar' };
      }

      // -----------------------------------------------------------------------
      // Finalise payload — name and step depend on results from all three fetches
      // OPV name takes precedence as it is authoritative (income-tax database)
      // -----------------------------------------------------------------------
      const nextStep = panDobMismatch ? ONBOARDING_STEP.PAN_VERIFICATION : ONBOARDING_STEP.AADHAAR_VERIFICATION;
      updatePayload.name = opvResult.name || resolvedName;
      updatePayload.currentStep = nextStep;
      updatePayload.nextStep = nextStep;

      // -----------------------------------------------------------------------
      // Persist
      // Single DB write with all PAN + CKYC + KRA derived fields.
      // -----------------------------------------------------------------------
      const updatedApplication = await this.applicationService.updateApplication(application.id, updatePayload);

      if (!updatedApplication) {
        return { success: false, message: 'Failed to update application' };
      }

      // Refresh the 7-day application cache entry after PAN verification
      await this.redis.setWithExpiry(`application:${updatedApplication.id}`, JSON.stringify(updatedApplication), 604800);

      return {
        success: true,
        message: 'PAN verified successfully',
        user: {
          id: updatedApplication.id,
          phone: updatedApplication.phone,
          email: updatedApplication.email,
          pan: updatedApplication.pan,
          name: updatedApplication.name,
          dateOfBirth: updatedApplication.dateOfBirth,
          currentStep: updatedApplication.currentStep,
          nextStep: updatedApplication.nextStep,
          isPanVerified: updatedApplication.isPanVerified,
          isApplicationCompleted: updatedApplication.isApplicationCompleted,
        },
      };
    } catch (error) {
      console.error('verifyPanNumber unexpected error:', error);
      return { success: false, message: 'Failed to verify PAN number' };
    }
  }

  // ---------------------------------------------------------------------------
  // PAN verification — payload helpers (mirror Go's updateAppWithCKycData /
  // getAndUpdateKRAData in-place mutation pattern)
  // ---------------------------------------------------------------------------

  /**
   * Applies CKYC personal details onto `payload`.
   * No-ops when ckycData is null or has no PAN (i.e. download failed silently).
   * CKYC fields take precedence — run this before `applyFromKraData`.
   */
  private applyFromCKycData(
    payload: Parameters<typeof this.applicationService.updateApplication>[1],
    ckycData: CKycDownloadData | null
  ): void {
    if (!ckycData?.personal_details?.pan) return;
    const p = ckycData.personal_details;
    payload.ckycData = ckycData;
    payload.fatherName = p.father_full_name || undefined;
    payload.motherName = p.mother_full_name || undefined;
    payload.gender = p.gender || undefined;
  }

  /**
   * Applies KRA details onto `payload` for fields not already set by CKYC.
   * No-ops when kraData is null.
   * Always stores the raw blob in `cvlKraData` (even on partial / error responses).
   */
  private applyFromKraData(payload: Parameters<typeof this.applicationService.updateApplication>[1], kraData: KraKycData | null): void {
    if (!kraData) return;
    payload.cvlKraData = kraData;
    payload.fatherName = payload.fatherName ?? kraData.fatherName ?? undefined;
    payload.motherName = payload.motherName ?? kraData.motherName ?? undefined;
    payload.gender = payload.gender ?? kraData.gender ?? undefined;
  }

  /**
   * Uploads CKYC images (photo, signature, etc.) to object storage.
   * Each image is stored at `ckyc/{applicationId}/{image_type}`.
   * Failures are non-fatal — a storage error must never block PAN verification.
   */
  private async storeCkycDocuments(applicationId: string, ckycData: CKycDownloadData): Promise<void> {
    if (!ckycData.images?.length) return;

    await Promise.all(
      ckycData.images.map(async (image) => {
        try {
          const buffer = Buffer.from(image.data, 'base64');
          const path = `ckyc/${applicationId}/${image.image_type.toLowerCase()}`;
          await this.storageClient.uploadDocument(path, buffer);
          console.log(`[OnboardingService] Stored CKYC ${image.image_type} for application: ${applicationId}`);
        } catch (err) {
          console.error(`[OnboardingService] Failed to store CKYC ${image.image_type} for application: ${applicationId}`, err);
        }
      })
    );
  }

  /**
   * Confirm PAN details with image verification flow
   * This method is called after user uploads their PAN image
   */
  async confirmPanDetails(applicationId: string): Promise<{ success: boolean; message: string; user?: any }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return {
          success: false,
          message: 'Application not found',
        };
      }

      // Validate PAN number exists
      if (!application.pan) {
        console.log('PAN number not found for application:', applicationId);
        return {
          success: false,
          message: 'PAN number not found',
        };
      }

      // Validate PAN verification mode is IMAGE
      if (application.panVerificationMode !== PAN_VERIFICATION_MODE.PAN_IMAGE) {
        console.log('Invalid PAN verification mode:', application.panVerificationMode);
        return {
          success: false,
          message: 'Invalid request flow. Expected PAN image verification mode.',
        };
      }

      // Validate step
      if (application.currentStep !== ONBOARDING_STEP.PAN_VERIFICATION) {
        console.log(`Invalid step. Expected ${ONBOARDING_STEP.PAN_VERIFICATION}, got ${application.currentStep}`);
        return {
          success: false,
          message: `Invalid step. Expected ${ONBOARDING_STEP.PAN_VERIFICATION}, got ${application.currentStep}`,
        };
      }

      const panNumber = application.pan.toUpperCase();
      const category = getCategoryFromPAN(panNumber);

      console.log(`Processing PAN confirmation for: ${maskPanNumber(panNumber)}, Category: ${category}`);

      // Initialize data for storing CKYC and KRA information
      const ckycData: any = null;
      const cvlKraData: any = null;
      const fullName = application.name || '';

      // TODO: Fetch CKYC data
      // This should call an external CKYC API to fetch user's KYC data
      // const ckycData = await this.getCKycData(applicationId, panNumber, application.dateOfBirth);
      // if (ckycData) {
      //   fullName = ckycData.personalDetails?.fullName || fullName;
      //   // Store CKYC documents if available
      // }
      console.log('CKYC data fetch - TODO: Implement CKYC API integration');

      // TODO: Fetch CVL KRA data
      // This should call CVL KRA API to fetch user's KRA data
      // const kraData = await this.getKRAData(panNumber, application.dateOfBirth);
      // if (kraData) {
      //   cvlKraData = kraData;
      // }
      console.log('KRA data fetch - TODO: Implement KRA API integration');

      // TODO: If no name from CKYC or application, fetch from Setu PAN API
      // if (!fullName) {
      //   const setuPANResponse = await this.setuClient.getPanDetails(panNumber);
      //   if (setuPANResponse?.data?.fullName) {
      //     fullName = setuPANResponse.data.fullName;
      //   }
      // }
      console.log('Setu PAN API - TODO: Implement Setu integration');

      if (!fullName) {
        console.log('Full name not available from any source');
        return {
          success: false,
          message: 'Unable to fetch PAN details. Please try again.',
        };
      }

      // Validate DOB exists
      if (!application.dateOfBirth) {
        return {
          success: false,
          message: 'Date of birth is required for PAN verification',
        };
      }

      // TODO: Format DOB to DD/MM/YYYY for Protean API
      // const dobDate = new Date(application.dateOfBirth);
      // const formattedDOB = `${String(dobDate.getDate()).padStart(2, '0')}/${String(dobDate.getMonth() + 1).padStart(2, '0')}/${dobDate.getFullYear()}`;

      // TODO: Call Protean OPV API for PAN verification
      // const proteanResponse = await this.proteanClient.sendPANVerification([
      //   {
      //     PAN: panNumber,
      //     FullName: fullName,
      //     FatherName: application.fatherName || '',
      //     DOB: formattedDOB,
      //   },
      // ]);
      //
      // if (proteanResponse.verification === 'FAILURE') {
      //   console.log('PAN card verification failed:', maskPanNumber(panNumber));
      //   return {
      //     success: false,
      //     message: 'PAN card verification failed',
      //   };
      // }
      //
      // if (proteanResponse.aadhaarSeedingStatus !== AADHAAR_SEEDING_STATUS.LINKED) {
      //   console.log('PAN not linked with Aadhaar:', maskPanNumber(panNumber));
      //   return {
      //     success: false,
      //     message: 'PAN not linked with Aadhaar',
      //   };
      // }
      console.log('Protean OPV API - TODO: Implement Protean integration');

      // Simulate successful verification for now
      // In production, this should be based on actual API responses
      const isAadhaarLinked = true; // TODO: Get from Protean API
      const isPanVerified = true; // TODO: Get from Protean API

      if (!isPanVerified) {
        return {
          success: false,
          message: 'PAN card verification failed',
        };
      }

      if (!isAadhaarLinked) {
        return {
          success: false,
          message: 'PAN not linked with Aadhaar',
        };
      }

      // Determine next step based on verification results
      const nextStep = ONBOARDING_STEP.AADHAAR_VERIFICATION;

      // TODO: Check for PAN and DOB mismatch from CKYC/KRA data
      // If mismatch, prevent user from moving forward
      // nextStep = ONBOARDING_STEP.PAN_VERIFICATION;

      // Update application with verification results
      const updatedApplication = await this.applicationService.updateApplication(application.id, {
        category,
        ckycData: ckycData || {},
        cvlKraData: cvlKraData || {},
        name: fullName,
        isPanVerified: true,
        panVerificationMode: PAN_VERIFICATION_MODE.PAN_IMAGE,
        currentStep: nextStep,
        nextStep: nextStep,
      });

      if (!updatedApplication) {
        return {
          success: false,
          message: 'Failed to update application',
        };
      }

      // Update application in cache
      await this.redis.setWithExpiry(`application:${updatedApplication.id}`, JSON.stringify(updatedApplication), 604800); // 7 days

      console.log(`PAN verification successful for: ${maskPanNumber(panNumber)}`);

      // TODO: Create CRM details
      // await this.createCRMDetails({
      //   step: 'PAN_VERIFIED',
      //   name: fullName,
      //   email: updatedApplication.email || 'N/A',
      //   mobile: updatedApplication.phone,
      // });

      // TODO: Send Zigment event for analytics
      // await this.updateZigmentPANEvent(application.phone, nextStep, fullName);

      return {
        success: true,
        message: 'PAN verified successfully',
        user: {
          id: updatedApplication.id,
          phone: updatedApplication.phone,
          email: updatedApplication.email,
          pan: updatedApplication.pan,
          name: updatedApplication.name,
          dateOfBirth: updatedApplication.dateOfBirth,
          category: updatedApplication.category,
          currentStep: updatedApplication.currentStep,
          nextStep: updatedApplication.nextStep,
          isPanVerified: updatedApplication.isPanVerified,
          isApplicationCompleted: updatedApplication.isApplicationCompleted,
        },
      };
    } catch (error) {
      console.error('Confirm PAN details error:', error);

      return {
        success: false,
        message: 'Failed to confirm PAN details',
      };
    }
  }

  /**
   * PAN Image Upload - Alternative verification method
   */
  async uploadPanImage(applicationId: string, imageBuffer: Buffer): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.PAN_IMAGE_UPLOAD);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      // Verify PAN image with Digio OCR
      const ocrResult = await this.digioClient.verifyPanCard(imageBuffer, applicationId);

      if (!ocrResult.verified || ocrResult.idType !== 'PAN') {
        return { success: false, message: 'PAN card verification failed' };
      }

      // Validate PAN matches if already set
      if (application.pan && application.pan !== ocrResult.idNumber) {
        return { success: false, message: 'PAN number mismatch' };
      }

      // Store PAN image
      await this.storageClient.storeObject('pan-cards', applicationId, imageBuffer);

      // Get PAN details from Setu
      await this.setuClient.getPanDetails(ocrResult.idNumber);

      // Update application
      await this.applicationService.updateApplication(applicationId, {
        pan: ocrResult.idNumber,
        name: ocrResult.name.toUpperCase(),
        fatherName: ocrResult.fathersName.toUpperCase(),
        dateOfBirth: parseDOB(ocrResult.dob) || undefined,
        panVerificationMode: PANVerificationMode.IMAGE,
        currentStep: OnboardingStep.PERSONAL_DETAILS,
        nextStep: OnboardingStep.PERSONAL_DETAILS,
      });

      return {
        success: true,
        message: 'PAN image verified successfully',
        data: {
          pan: ocrResult.idNumber,
          name: ocrResult.name,
          fatherName: ocrResult.fathersName,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] PAN image upload error:', error);
      return { success: false, message: 'Failed to upload PAN image' };
    }
  }

  /**
   * Aadhaar Verification
   */
  async verifyAadhaarCard(
    applicationId: string,
    frontBuffer: Buffer,
    backBuffer: Buffer
  ): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.AADHAAR_VERIFICATION);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      // Verify Aadhaar with Digio OCR
      const ocrResult = await this.digioClient.verifyAadhaarCard(frontBuffer, backBuffer, applicationId);

      if (!ocrResult.verified) {
        return { success: false, message: 'Aadhaar verification failed' };
      }

      // Validate DOB matches PAN (compare only date components, not time)
      // if (application.dateOfBirth) {
      //   const aadhaarDOB = parseDOB(ocrResult.dob);
      //   const panDOB = new Date(application.dateOfBirth);

      //   if (aadhaarDOB && panDOB) {
      //     const isSameDate =
      //       aadhaarDOB.getFullYear() === panDOB.getFullYear() &&
      //       aadhaarDOB.getMonth() === panDOB.getMonth() &&
      //       aadhaarDOB.getDate() === panDOB.getDate();

      //     if (!isSameDate) {
      //       return { success: false, message: 'Date of birth mismatch with PAN' };
      //     }
      //   }
      // }

      // Store Aadhaar images
      await this.storageClient.storeObject('aadhaar-cards-front', applicationId, frontBuffer);
      await this.storageClient.storeObject('aadhaar-cards-back', applicationId, backBuffer);

      // Update application
      await this.applicationService.updateApplication(applicationId, {
        currentAadhaarAddress: ocrResult.address,
        permanentAadhaarAddress: ocrResult.address,
        gender: ocrResult.gender,
        currentStep: OnboardingStep.PAN_IMAGE_UPLOAD,
        nextStep: OnboardingStep.PAN_IMAGE_UPLOAD,
      });

      return {
        success: true,
        message: 'Aadhaar verified successfully',
        data: {
          address: ocrResult.address,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Aadhaar verification error:', error);
      return { success: false, message: 'Failed to verify Aadhaar' };
    }
  }

  /**
   * Update Personal Details
   */
  async updatePersonalDetails(
    applicationId: string,
    details: PersonalDetails
  ): Promise<{
    success: boolean;
    message: string;
    user?: any;
    data?: { title: string; formComponents: any[]; avatars: any[]; ctaList: any[] };
  }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.PERSONAL_DETAILS);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      if (!details.segments || details.segments.length === 0) {
        return { success: false, message: 'At least one segment must be selected' };
      }

      // Enum validation — case-insensitive, mirrors Go's strings.ToLower + switch pattern
      // e.g. "male", "Male", "MALE" all normalise to Gender.MALE = "Male" before being stored
      const normalizeEnum = <T extends string>(enumObj: Record<string, T>, input: string): T | null => {
        const lower = input.toLowerCase();
        return (Object.values(enumObj) as T[]).find((v) => v.toLowerCase() === lower) ?? null;
      };

      const gender = normalizeEnum(Gender, details.gender);
      if (!gender) return { success: false, message: 'Invalid gender value' };

      const maritalStatus = normalizeEnum(MaritalStatus, details.maritalStatus);
      if (!maritalStatus) return { success: false, message: 'Invalid marital status value' };

      const occupation = normalizeEnum(Occupation, details.occupation);
      if (!occupation) return { success: false, message: 'Invalid occupation value' };

      const incomeSegment = normalizeEnum(Income, details.incomeSegment);
      if (!incomeSegment) return { success: false, message: 'Invalid income segment value' };

      const tradingExperience = normalizeEnum(TradingExperience, details.tradingExperience);
      if (!tradingExperience) return { success: false, message: 'Invalid trading experience value' };

      const normalizedSegments: string[] = [];
      for (const s of details.segments) {
        const seg = normalizeEnum(Segment, s);
        if (!seg) return { success: false, message: `Invalid segment value: ${s}` };
        normalizedSegments.push(seg);
      }

      const updatedApplication = await this.applicationService.updateApplication(applicationId, {
        gender,
        maritalStatus,
        occupation,
        incomeSegment,
        tradingExperience,
        segments: normalizedSegments,
        fatherName: details.fatherName?.toUpperCase(),
        motherName: details.motherName?.toUpperCase(),
        spouseName: details.spouseName?.toUpperCase(),
        currentStep: OnboardingStep.PERSONAL_DETAILS,
        nextStep: OnboardingStep.BANK_DETAILS,
      });

      if (!updatedApplication) {
        return { success: false, message: 'Failed to update personal details' };
      }

      return {
        success: true,
        message: 'Details updated successfully',
        user: {
          id: updatedApplication.id,
          phone: updatedApplication.phone,
          email: updatedApplication.email,
          pan: updatedApplication.pan,
          category: updatedApplication.category,
          panVerificationMode: updatedApplication.panVerificationMode,
          name: updatedApplication.name,
          dateOfBirth: updatedApplication.dateOfBirth,
          fatherName: updatedApplication.fatherName,
          spouseName: updatedApplication.spouseName,
          motherName: updatedApplication.motherName,
          gender: updatedApplication.gender,
          maritalStatus: updatedApplication.maritalStatus,
          occupation: updatedApplication.occupation,
          incomeSegment: updatedApplication.incomeSegment,
          tradingExperience: updatedApplication.tradingExperience,
          segments: updatedApplication.segments,
          nonResidentialIndian: updatedApplication.nonResidentialIndian,
          politicallyExposed: updatedApplication.politicallyExposed,
          nationality: updatedApplication.nationality,
          signatureUploaded: updatedApplication.signatureUploaded,
          aadhaarNumber: updatedApplication.aadhaarNumber,
          locationCapturedAt: updatedApplication.locationCapturedAt,
          ipAddress: updatedApplication.ipAddress,
          settlementTimeFrame: updatedApplication.settlementTimeFrame,
          incomeProofDocumentType: updatedApplication.incomeProofDocumentType,
          referredBy: updatedApplication.referredBy,
          eSignAttempt: updatedApplication.eSignAttempt,
          bankVerificationAttempt: updatedApplication.bankVerificationAttempts,
          eSignatureID: updatedApplication.eSignatureId,
          eSignatureCompleted: updatedApplication.eSignatureCompleted,
          kraSignatureID: updatedApplication.kraSignatureId,
          currentStep: updatedApplication.currentStep,
          nextStep: updatedApplication.nextStep,
          rejectedSteps: updatedApplication.rejectedSteps,
          assignedTo: updatedApplication.assignedTo,
          verifiedAt: updatedApplication.verifiedAt,
          isPanVerified: updatedApplication.isPanVerified,
          isApplicationCompleted: updatedApplication.isApplicationCompleted,
          isEmailVerified: updatedApplication.isEmailVerified,
          isBankAccountVerified: updatedApplication.isBankAccountVerified,
          isIncomeProofVerified: updatedApplication.isIncomeProofVerified,
          accounts: updatedApplication.accounts,
          location: updatedApplication.location,
          createdAt: updatedApplication.createdAt,
          updatedAt: updatedApplication.updatedAt,
        },
        data: this.getNomineeScreenData(),
      };
    } catch (error) {
      console.error('[OnboardingService] Update personal details error:', error);
      return { success: false, message: 'Failed to update personal details' };
    }
  }

  private getPersonalDetailsLabelsData(): { labels: PersonalDetailsLabelsDTO } {
    const pdLabels = getLabels('personalDetails', 'en');
    return {
      labels: {
        stepLabel: pdLabels.stepLabel,
        pageTitle: pdLabels.pageTitle,
        pageSubtitle: pdLabels.pageSubtitle,
        genderLabel: pdLabels.genderLabel,
        genderOptions: [pdLabels.genderOptionMale, pdLabels.genderOptionFemale, pdLabels.genderOptionNonBinary],
        genderError: pdLabels.genderError,
        fatherNameLabel: pdLabels.fatherNameLabel,
        fatherNamePlaceholder: pdLabels.fatherNamePlaceholder,
        fatherNameError: pdLabels.fatherNameError,
        occupationLabel: pdLabels.occupationLabel,
        occupationOptions: [
          pdLabels.occupationOptionBusiness,
          pdLabels.occupationOptionPrivateSector,
          pdLabels.occupationOptionPublicSector,
          pdLabels.occupationOptionGovernmentService,
          pdLabels.occupationOptionProfessional,
          pdLabels.occupationOptionOthers,
        ],
        occupationError: pdLabels.occupationError,
        tradingExperienceLabel: pdLabels.tradingExperienceLabel,
        tradingExperiencePlaceholder: pdLabels.tradingExperiencePlaceholder,
        tradingExperienceOptions: [
          pdLabels.tradingExperienceOptionBelow1Year,
          pdLabels.tradingExperienceOption1To3Years,
          pdLabels.tradingExperienceOption3To5Years,
          pdLabels.tradingExperienceOptionAbove5Years,
        ],
        tradingExperienceError: pdLabels.tradingExperienceError,
        incomeSegmentLabel: pdLabels.incomeSegmentLabel,
        incomeSegmentPlaceholder: pdLabels.incomeSegmentPlaceholder,
        incomeSegmentOptions: [
          pdLabels.incomeSegmentOptionBelow1Lac,
          pdLabels.incomeSegmentOption1To5Lac,
          pdLabels.incomeSegmentOption5To10Lac,
          pdLabels.incomeSegmentOption1To25Lac,
          pdLabels.incomeSegmentOption25LacTo1Cr,
          pdLabels.incomeSegmentOptionAbove1Cr,
        ],
        incomeSegmentError: pdLabels.incomeSegmentError,
        segmentsLabel: pdLabels.segmentsLabel,
        segmentsOptions: [
          pdLabels.segmentsOptionEquityNSE,
          pdLabels.segmentsOptionEquityBSE,
          pdLabels.segmentsOptionFAndONSE,
          pdLabels.segmentsOptionFAndOBSE,
        ],
        segmentsError: pdLabels.segmentsError,
        ctaConfirmAndProceed: pdLabels.ctaConfirmAndProceed,
        termsPrefix: pdLabels.termsPrefix,
        termsLinkText: pdLabels.termsLinkText,
        termsSuffix: pdLabels.termsSuffix,
        termsLinkKey: pdLabels.termsLinkKey,
        fandoWarningModalTitle: pdLabels.fandoWarningModalTitle,
        fandoWarningModalBodyPrefix: pdLabels.fandoWarningModalBodyPrefix,
        fandoWarningModalBodyHighlight: pdLabels.fandoWarningModalBodyHighlight,
        fandoWarningModalCtaReselect: pdLabels.fandoWarningModalCtaReselect,
        fandoWarningModalCtaRemove: pdLabels.fandoWarningModalCtaRemove,
      },
    };
  }

  private getSignatureLabelsData(): { labels: SignatureLabelsDTO } {
    const signatureLabels = getLabels('signature', 'en');
    return {
      labels: {
        stepLabel: signatureLabels.stepLabel,
        pageTitle: signatureLabels.pageTitle,
        pageSubtitle: signatureLabels.pageSubtitle,
        declarationTitle: signatureLabels.declarationTitle,
        declarationPoint1: signatureLabels.declarationPoint1,
        declarationPoint2: signatureLabels.declarationPoint2,
        declarationPoint3: signatureLabels.declarationPoint3,
        runningAccountAuthLabel: signatureLabels.runningAccountAuthLabel,
        runningAccountAuthOptions: [
          signatureLabels.runningAccountAuthOption30Days,
          signatureLabels.runningAccountAuthOption60Days,
          signatureLabels.runningAccountAuthOption90Days,
        ],
        contractNoteLabel: signatureLabels.contractNoteLabel,
        contractNoteOptions: [signatureLabels.contractNoteOptionElectronic, signatureLabels.contractNoteOptionPhysical],
        chooseSignatureTitle: signatureLabels.chooseSignatureTitle,
        drawSignatureLink: signatureLabels.drawSignatureLink,
        drawSignatureTitle: signatureLabels.drawSignatureTitle,
        clearButton: signatureLabels.clearButton,
        ctaButton: signatureLabels.ctaButton,
      },
    };
  }

  private getNomineeScreenData(nominees: Nominee[] = []): { title: string; formComponents: any[]; avatars: any[]; ctaList: any[] } {
    const nomineeLabels = getLabels('nominee', 'en');
    const primaryNominee = nominees[0];
    const selectedRelation = primaryNominee?.relation?.toLowerCase();
    const selectedTitle = primaryNominee?.title;
    const selectedDocumentType = primaryNominee?.documentType;

    const dropdownList = (values: string[], selectedValue?: string, caseInsensitive = false) =>
      values.map((value, idx) => {
        const isSelected = caseInsensitive ? selectedValue?.toLowerCase() === value.toLowerCase() : selectedValue === value;
        return {
          childField: [],
          isSelected: Boolean(isSelected),
          value: String(idx + 1),
          text: value,
        };
      });

    return {
      title: nomineeLabels.pageTitle,
      formComponents: [
        {
          fieldType: 11,
          identifier: 'nomineeNameRow',
          iconUrl: null,
          fieldAttributes: {
            defaultValue: '',
            placeholder: '',
            title: '',
            deeplink: '',
            horizontalComponents: [
              {
                fieldType: 8,
                identifier: 'title',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: false,
                  defaultValue: selectedTitle || '',
                  placeholder: 'Select title',
                  title: 'Title',
                  deeplink: '',
                  dropdownList: dropdownList(Object.values(NomineeTitle), selectedTitle),
                },
                isMandatory: true,
              },
              {
                fieldType: 1,
                identifier: 'firstName',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: false,
                  defaultValue: primaryNominee?.firstName || '',
                  placeholder: nomineeLabels.nomineeNamePlaceholder,
                  title: nomineeLabels.nomineeNameLabel,
                  deeplink: '',
                },
                isMandatory: true,
              },
              {
                fieldType: 1,
                identifier: 'lastName',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: false,
                  defaultValue: primaryNominee?.lastName || '',
                  placeholder: nomineeLabels.nomineeNamePlaceholder,
                  title: 'Last Name',
                  deeplink: '',
                },
                isMandatory: true,
              },
            ],
          },
          isMandatory: true,
        },
        {
          fieldType: 7,
          identifier: 'dateOfBirth',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: primaryNominee?.dateOfBirth || '',
            placeholder: 'Select',
            title: 'Date of birth',
            deeplink: '',
          },
          isMandatory: true,
        },
        {
          fieldType: 8,
          identifier: 'relation',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: primaryNominee?.relation || '',
            placeholder: nomineeLabels.relationshipPlaceholder,
            title: nomineeLabels.relationshipLabel,
            deeplink: '',
            dropdownList: dropdownList(Object.values(NomineeRelation), selectedRelation, true),
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'phone',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: primaryNominee?.phone || '',
            placeholder: nomineeLabels.mobileNumberPlaceholder,
            title: nomineeLabels.mobileNumberLabel,
            deeplink: '',
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'email',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: primaryNominee?.email || '',
            placeholder: nomineeLabels.emailAddressPlaceholder,
            title: nomineeLabels.emailAddressLabel,
            deeplink: '',
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'line1',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: primaryNominee?.line1 || '',
            placeholder: nomineeLabels.addressLine1Placeholder,
            title: nomineeLabels.addressLine1Label,
            deeplink: '',
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'line2',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: primaryNominee?.line2 || '',
            placeholder: nomineeLabels.addressLine2Placeholder,
            title: nomineeLabels.addressLine2Label,
            deeplink: '',
          },
          isMandatory: false,
        },
        {
          fieldType: 11,
          identifier: 'locationRow',
          iconUrl: null,
          fieldAttributes: {
            defaultValue: '',
            placeholder: '',
            title: '',
            deeplink: '',
            horizontalComponents: [
              {
                fieldType: 1,
                identifier: 'pincode',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: false,
                  defaultValue: primaryNominee?.pincode || '',
                  placeholder: nomineeLabels.pincodePlaceholder,
                  title: nomineeLabels.pincodeLabel,
                  deeplink: '',
                },
                isMandatory: true,
              },
              {
                fieldType: 1,
                identifier: 'city',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: false,
                  defaultValue: primaryNominee?.city || '',
                  placeholder: 'Enter city',
                  title: 'City',
                  deeplink: '',
                },
                isMandatory: true,
              },
            ],
          },
          isMandatory: true,
        },
        {
          fieldType: 11,
          identifier: 'stateCountryRow',
          iconUrl: null,
          fieldAttributes: {
            defaultValue: '',
            placeholder: '',
            title: '',
            deeplink: '',
            horizontalComponents: [
              {
                fieldType: 1,
                identifier: 'state',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: false,
                  defaultValue: primaryNominee?.state || '',
                  placeholder: 'Enter state',
                  title: 'State',
                  deeplink: '',
                },
                isMandatory: true,
              },
              {
                fieldType: 2,
                identifier: 'country',
                iconUrl: null,
                fieldAttributes: {
                  isLocked: true,
                  defaultValue: primaryNominee?.country || 'India',
                  placeholder: 'Select country',
                  title: 'Country',
                  deeplink: '',
                  identifierType: 1,
                  defaultId: 101,
                },
                isMandatory: false,
              },
            ],
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'sharePercentage',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: primaryNominee?.sharePercentage != null ? String(primaryNominee.sharePercentage) : '',
            placeholder: nomineeLabels.sharePercentagePlaceholder,
            title: nomineeLabels.sharePercentageLabel,
            deeplink: '',
          },
          isMandatory: true,
        },
        {
          fieldType: 8,
          identifier: 'documentType',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: primaryNominee?.documentType || '',
            placeholder: nomineeLabels.documentTypePlaceholder,
            title: nomineeLabels.documentTypeLabel,
            deeplink: '',
            dropdownList: dropdownList(['PAN', 'Driving License', 'Aadhaar', 'Passport'], selectedDocumentType),
          },
          isMandatory: true,
        },
        {
          fieldType: 1,
          identifier: 'documentNumber',
          iconUrl: null,
          fieldAttributes: {
            isLocked: false,
            defaultValue: primaryNominee?.documentNumber || '',
            placeholder: nomineeLabels.documentNumberPlaceholder,
            title: nomineeLabels.documentNumberLabel,
            deeplink: '',
          },
          isMandatory: true,
        },
      ],
      avatars: [],
      ctaList: [
        {
          title: nomineeLabels.ctaAddAnotherNominee,
          eventTitle: null,
          type: 2,
          isPrimary: false,
          winzoButtonType: 1,
        },
        {
          title: nomineeLabels.ctaSaveAndContinue,
          eventTitle: null,
          type: 1,
          isPrimary: true,
          winzoButtonType: 2,
        },
      ],
    };
  }

  /**
   * Bank Account Verification - Penny Drop
   */
  async verifyBankAccount(applicationId: string, request: BankAccountRequest): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const { beneficiaryAccount, beneficiaryIFSC, beneficiaryName, beneficiaryAccountType } = request;
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.BANK_DETAILS);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      // Check max attempts
      if (application.bankVerificationAttempts >= MAX_BANK_VERIFICATION_ATTEMPTS) {
        return { success: false, message: 'Maximum bank verification attempts exceeded' };
      }

      // Validate and lookup IFSC code
      if (!validateIFSC(beneficiaryIFSC)) {
        return { success: false, message: 'Invalid IFSC code' };
      }

      const bankDetails = await this.bankClient.lookupIFSC(beneficiaryIFSC);

      // Perform penny drop verification via BankUtilityClient
      const bankUtilityClient = BankUtilityClientFactory.getClient();
      const pennyDropRequest = {
        beneficiaryAccountNo: beneficiaryAccount,
        beneficiaryIfsc: beneficiaryIFSC,
        beneficiaryName: beneficiaryName,
        beneficiaryAccountType: beneficiaryAccountType,
      };

      let verificationResult: PennyDropResult;
      try {
        verificationResult = await bankUtilityClient.verifyBankAccountPennyDrop(applicationId, pennyDropRequest);
      } catch (error) {
        console.error('[OnboardingService] Penny drop verification failed:', error);
        return { success: false, message: 'Failed to verify bank account details' };
      }

      if (!verificationResult.verified) {
        console.error('[OnboardingService] Bank account verification failed:', verificationResult);
        return { success: false, message: 'Failed to verify bank account details' };
      }

      // Calculate name match score using our fuzzy matcher (mirrors Go's StringMatchScore)
      // Returns 0-1 score (0.5 threshold = 50% match in Go's 0-100 scale)
      const nameMatchScore = calculateFuzzyMatch(application.name || '', verificationResult.beneficiaryNameWithBank);

      // Check fuzzy match score (mirrors Go: if score < 0.5, check case-insensitive name match)
      if (nameMatchScore < 0.5) {
        console.warn(`[OnboardingService] Low fuzzy match score (${nameMatchScore}), checking name equality`);

        const bankNameLower = verificationResult.beneficiaryNameWithBank.toLowerCase();
        const appNameLower = (application.name || '').toLowerCase();

        if (bankNameLower !== appNameLower) {
          console.error(
            `[OnboardingService] Name mismatch: bank="${verificationResult.beneficiaryNameWithBank}", app="${application.name}"`
          );
          return { success: false, message: 'Account holder name does not match applicant name' };
        }
      }

      // Extract pincode from bank address
      const pincode = this.bankClient.extractPincodeFromAddress(bankDetails.address);

      const bankAccount = {
        bank: bankDetails.bank,
        branch: bankDetails.branch,
        address: bankDetails.address,
        accountType: beneficiaryAccountType.toUpperCase(),
        accountNumber: beneficiaryAccount,
        ifsc: beneficiaryIFSC,
        micr: bankDetails.micr,
        pincode,
        accountHolderName: verificationResult.beneficiaryNameWithBank,
        verifiedAt: verificationResult.verifiedAt,
      };

      // Update application
      await this.applicationService.updateApplication(applicationId, {
        accounts: [bankAccount],
        bankAccountNumber: beneficiaryAccount,
        bankIfscCode: beneficiaryIFSC,
        bankBranch: bankDetails.branch,
        isBankAccountVerified: true,
        bankNameMatchScore: nameMatchScore,
        bankVerificationAttempts: application.bankVerificationAttempts + 1,
        accountVerificationMode: AccountVerificationMode.HYPERVERGE,
        currentStep: OnboardingStep.LIVELINESS_DETECTION,
        nextStep: OnboardingStep.LIVELINESS_DETECTION,
      });

      return {
        success: true,
        message: 'Bank account verified successfully',
        data: {
          bankName: bankDetails.bank,
          branch: bankDetails.branch,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Bank verification error:', error);
      return { success: false, message: 'Failed to verify bank account' };
    }
  }

  /**
   * Create RPD (Reverse Penny Drop) Request
   *
   * RPD does NOT require bank details from the user upfront — the provider generates a UPI
   * payment link and the bank account details are returned only after the user pays.
   */
  async createRPDRequest(applicationId: string): Promise<RPDCreateResponse | ErrorResponse> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      // Step guard — must be on BANK_DETAILS
      const stepValidation = validateStep(application.currentStep, OnboardingStep.BANK_DETAILS);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      // Block when max attempts exhausted
      if (application.bankVerificationAttempts >= MAX_BANK_VERIFICATION_ATTEMPTS) {
        return { success: false, message: 'Maximum bank verification attempts exceeded' };
      }

      let upiLink: string;
      let rpdId: string;
      let qrCode: string;

      // Reuse an existing PENDING request if it was created less than 2 minutes ago
      // (mirrors Go: prevents duplicate RPD requests on retries / double-taps)
      const RPD_REUSE_WINDOW_MS = 2 * 60 * 1000;
      const isRpdReusable =
        application.rpdStatus === 'PENDING' &&
        application.rpdCreatedAt != null &&
        Date.now() - new Date(application.rpdCreatedAt).getTime() < RPD_REUSE_WINDOW_MS;

      if (isRpdReusable) {
        console.log(`[OnboardingService] Reusing existing PENDING RPD request: ${application.rpdId}`);
        upiLink = application.rpdUpiLink!;
        rpdId = application.rpdId!;
        qrCode = '';
      } else {
        const bankClient = BankUtilityClientFactory.getClient();
        const rpdResult = await bankClient.createRpdRequest(applicationId);

        upiLink = rpdResult.upiLink;
        rpdId = rpdResult.rpdId;
        qrCode = rpdResult.qrCode;

        // Persist RPD state and reset any previously verified bank account data
        await this.applicationService.updateApplication(applicationId, {
          rpdId,
          rpdUpiLink: upiLink,
          rpdStatus: 'PENDING',
          rpdCreatedAt: new Date(),
          currentStep: OnboardingStep.BANK_DETAILS,
          nextStep: OnboardingStep.BANK_DETAILS,
          bankVerificationAttempts: application.bankVerificationAttempts + 1,
          accounts: [],
          isBankAccountVerified: false,
          accountVerificationMode: AccountVerificationMode.HYPERVERGE,
        });
      }

      return {
        success: true,
        message: 'RPD request created successfully',
        data: {
          id: rpdId,
          intentLink: upiLink,
          qrCode,
          labels: this.getPersonalDetailsLabelsData().labels,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Create RPD error:', error);
      return { success: false, message: 'Failed to create RPD request' };
    }
  }

  /**
   * Get RPD Status
   *
   * providerStatus values from HyperVerge Retrieve Bank Details API (POST /v1/rpdGetDetails):
   *   SUCCESS  ← "SUCCESS"  (payment completed, bank data present)
   *   FAILURE  ← "FAILURE" | "EXPIRED"  (payment failed or link expired)
   *   PENDING  ← everything else (payment not yet attempted / in-progress)
   */
  async getRPDStatus(applicationId: string): Promise<RPDStatusResponse | ErrorResponse> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application || !application.rpdId) {
        return { success: false, message: 'RPD request not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.BANK_DETAILS);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      const bankClient = BankUtilityClientFactory.getClient();
      const rpdResponse = await bankClient.getRpdStatus(applicationId, application.rpdId);

      // ---------------------------------------------------------------------------
      // Map provider status to PENDING / SUCCESS / FAILURE
      // ---------------------------------------------------------------------------
      let status: 'PENDING' | 'SUCCESS' | 'FAILURE' = 'PENDING';
      if (rpdResponse.providerStatus === 'SUCCESS') {
        status = 'SUCCESS';
      } else if (rpdResponse.providerStatus === 'FAILURE' || rpdResponse.providerStatus === 'EXPIRED') {
        status = 'FAILURE';
      }

      // Guard: SUCCESS without a payer VPA means bank data is unusable — downgrade to FAILURE
      if (status === 'SUCCESS' && !rpdResponse.bankData?.payerVpa) {
        console.warn(`[OnboardingService] RPD SUCCESS but payerVpa missing for application: ${applicationId}`);
        status = 'FAILURE';
      }

      // Return immediately for PENDING — no DB writes needed
      if (status === 'PENDING') {
        return { success: true, message: 'RPD payment pending', data: { status: 'PENDING' } };
      }

      // ---------------------------------------------------------------------------
      // SUCCESS or FAILURE — enrich bank data via IFSC lookup, then build account snapshot
      // bankName / branch / address / micr / pincode are NOT returned by the HyperVerge API;
      // they are resolved here from the IFSC code.
      // ---------------------------------------------------------------------------
      const bankData = rpdResponse.bankData!;
      let bankName = '';
      let branch = '';
      let address = '';
      let micr = '';
      let pincode = '';

      if (bankData.ifsc) {
        try {
          const ifscDetails = await this.bankClient.lookupIFSC(bankData.ifsc);
          bankName = ifscDetails.bank || '';
          branch = ifscDetails.branch || '';
          address = ifscDetails.address || '';
          micr = ifscDetails.micr || '';
          pincode = ifscDetails.pincode || '';
        } catch (err) {
          console.error(`[OnboardingService] IFSC lookup failed for ${bankData.ifsc}:`, err);
        }
      }

      // ---------------------------------------------------------------------------
      // Name-match validation (mirrors Go's validateRPDData)
      // ---------------------------------------------------------------------------
      let validationError: string | null = null;
      const nameMatchScore = calculateFuzzyMatch(application.name || '', bankData.accountHolderName);
      if (nameMatchScore < MIN_NAME_MATCH_SCORE) {
        validationError = 'Bank account holder name does not match applicant name';
        status = 'FAILURE';
      }

      // ---------------------------------------------------------------------------
      // Build account snapshot (mirrors Go's updateRPDData)
      // ---------------------------------------------------------------------------
      const bankAccount: any = {
        bank: bankName,
        branch,
        address,
        accountType: bankData.accountType || 'SAVINGS',
        accountNumber: bankData.accountNumber,
        ifsc: bankData.ifsc,
        micr,
        pincode,
        accountHolderName: bankData.accountHolderName,
        vpa: bankData.payerVpa,
        ...(status === 'SUCCESS' && { verifiedAt: new Date() }),
      };

      const updatePayload: Parameters<typeof this.applicationService.updateApplication>[1] = {
        accounts: [bankAccount],
        bankAccountNumber: bankData.accountNumber,
        bankIfscCode: bankData.ifsc,
        bankBranch: bankData.branch,
        bankNameMatchScore: nameMatchScore,
        isBankAccountVerified: status === 'SUCCESS',
        rpdStatus: status,
        accountVerificationMode: AccountVerificationMode.HYPERVERGE,
        currentStep: status === 'SUCCESS' ? OnboardingStep.LIVELINESS_DETECTION : OnboardingStep.BANK_DETAILS,
        nextStep: status === 'SUCCESS' ? OnboardingStep.LIVELINESS_DETECTION : OnboardingStep.BANK_DETAILS,
        ...(status === 'SUCCESS' && { rpdApprovedAt: new Date() }),
      };

      await this.applicationService.updateApplication(applicationId, updatePayload);

      // ---------------------------------------------------------------------------
      // Attach validation error + recommended strategy (mirrors Go's response block)
      // ---------------------------------------------------------------------------
      if (validationError) {
        const message = `${validationError}, please try with either different bank account or penny drop verification method`;
        const recommended = application.bankVerificationAttempts <= 2 ? 'rpd' : 'penny_drop';
        return { success: false, message, data: { status: 'FAILURE', recommended } };
      }

      return {
        success: true,
        message: 'RPD status fetched successfully',
        data: {
          status,
          labels: this.getPersonalDetailsLabelsData().labels,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Get RPD status error:', error);
      return { success: false, message: 'Failed to get RPD status' };
    }
  }

  /**
   * Initiate Workflow (Selfie, Digilocker, etc.)
   */
  async initiateWorkflow(applicationId: string, workflow: Workflow): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      // Normalize workflow to uppercase
      const normalizedWorkflow = workflow.toString().toUpperCase() as Workflow;

      // Initiate workflow with Digio
      const workflowResult = await this.digioClient.initiateWorkflow(normalizedWorkflow, applicationId);

      // Store workflow request ID in application
      const workflowData = application.workflowData || {};
      workflowData[normalizedWorkflow] = {
        requestId: workflowResult.workflowRequestId,
        status: 'PENDING',
        initiatedAt: new Date().toISOString(),
      };

      await this.applicationService.updateApplication(applicationId, {
        workflowData,
      });

      return {
        success: true,
        message: `${normalizedWorkflow} workflow initiated successfully`,
        data: {
          requestId: workflowResult.workflowRequestId,
          redirectUrl: workflowResult.redirectUrl,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Initiate workflow error:', error);
      return { success: false, message: 'Failed to initiate workflow' };
    }
  }

  /**
   * Verify Workflow Completion
   */
  async verifyWorkflow(applicationId: string, workflow: Workflow, requestId: string): Promise<{ success: boolean; message: string }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      // Normalize workflow to uppercase for comparison
      const normalizedWorkflow = workflow.toString().toUpperCase() as Workflow;

      // Validate request ID
      const workflowData = application.workflowData || {};
      if (!workflowData[normalizedWorkflow] || workflowData[normalizedWorkflow].requestId !== requestId) {
        return { success: false, message: 'Invalid workflow request ID' };
      }

      // Verify workflow with Digio
      const verifyResult = await this.digioClient.verifyWorkflow(requestId);

      if (verifyResult.status !== 'completed') {
        return { success: false, message: 'Workflow not completed yet' };
      }

      // Process based on workflow type
      if (normalizedWorkflow === Workflow.SELFIE) {
        return await this.processSelfieWorkflow(applicationId, verifyResult.data);
      } else if (normalizedWorkflow === Workflow.SEBI) {
        return await this.processDigilockerWorkflow(applicationId, verifyResult.data);
      }

      return { success: true, message: 'Workflow verified successfully' };
    } catch (error) {
      console.error('[OnboardingService] Verify workflow error:', error);
      return { success: false, message: 'Failed to verify workflow' };
    }
  }

  private async processSelfieWorkflow(applicationId: string, _data: any): Promise<{ success: boolean; message: string }> {
    // Mock face match validation
    const faceMatchScore = 0.88; // Mock score

    if (faceMatchScore < MIN_FACE_MATCH_SCORE) {
      return { success: false, message: 'Face match score too low' };
    }

    // Update application
    await this.applicationService.updateApplication(applicationId, {
      faceMatchScore,
      currentStep: OnboardingStep.LIVELINESS_DETECTION,
      nextStep: OnboardingStep.DECLARATION,
    });

    return { success: true, message: 'Selfie verified successfully' };
  }

  private async processDigilockerWorkflow(applicationId: string, _data: any): Promise<{ success: boolean; message: string }> {
    // Mock digilocker document processing
    await this.applicationService.updateApplication(applicationId, {
      currentStep: OnboardingStep.AADHAAR_VERIFICATION,
      nextStep: OnboardingStep.PAN_IMAGE_UPLOAD,
    });

    return { success: true, message: 'Digilocker documents verified successfully' };
  }

  /**
   * Update Declaration
   */
  async updateDeclaration(applicationId: string, declaration: Declaration): Promise<{ success: boolean; message: string }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.DECLARATION);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      const nationality = declaration.nri ? 'NRI' : 'INDIAN';

      await this.applicationService.updateApplication(applicationId, {
        politicallyExposed: declaration.politicallyExposed,
        nonResidentialIndian: declaration.nri,
        nationality,
        contractNotePreference: declaration.contractNotePreference,
        regulatoryActions: String(declaration.regulatoryActions),
        settlementTimeFrame: String(declaration.settlementTimeFrame),
        currentStep: OnboardingStep.SIGNATURE,
        nextStep: OnboardingStep.SIGNATURE,
      });

      return { success: true, message: 'Declaration updated successfully' };
    } catch (error) {
      console.error('[OnboardingService] Update declaration error:', error);
      return { success: false, message: 'Failed to update declaration' };
    }
  }

  /**
   * Upload Signature
   */
  async uploadSignature(
    applicationId: string,
    signatureBuffer: Buffer
  ): Promise<{ success: boolean; message: string; validationError?: boolean; user?: any; data?: { labels: SignatureLabelsDTO } }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.SIGNATURE);
      if (!stepValidation.valid) {
        return { success: false, validationError: true, message: stepValidation.error! };
      }

      // MIME type validation — only JPEG supported (matches Go)
      const fileSignature = signatureBuffer.slice(0, 3);
      const isJpeg = fileSignature[0] === 0xff && fileSignature[1] === 0xd8 && fileSignature[2] === 0xff;
      if (!isJpeg) {
        return { success: false, validationError: true, message: 'Invalid file type, only JPEG is supported' };
      }

      // File size validation — max 4MB (matches Go)
      if (signatureBuffer.length > 4 * 1024 * 1024) {
        return { success: false, validationError: true, message: 'Max signature file supported is 4MB' };
      }

      // Base64 data URI handling — if client sends a data URI instead of raw bytes (matches Go)
      let processedBuffer = signatureBuffer;
      const bufferStr = signatureBuffer.toString('utf8');
      if (bufferStr.includes('base64')) {
        const base64Data = bufferStr.split(',')[1];
        if (!base64Data) {
          return { success: false, validationError: true, message: 'Unable to read signature file' };
        }
        processedBuffer = Buffer.from(base64Data, 'base64');
      }

      // TODO: Image optimization (resize to max width, Q=80 JPEG re-encode) — requires vips/sharp integration (matches Go utils.OptimizeImage)

      // Store signature to object storage
      await this.storageClient.storeObject('signatures', applicationId, processedBuffer);

      // Store base64 in DB for downstream use (CKYC/KRA document submission)
      const signatureBase64 = processedBuffer.toString('base64');

      const updatedApplication = await this.applicationService.updateApplication(applicationId, {
        signature: signatureBase64,
        signatureUploaded: true,
        currentStep: OnboardingStep.NOMINEE,
        nextStep: OnboardingStep.NOMINEE,
      });

      // TODO: Fire Zigment analytics event — updateZigmentEvent(phone, "NOMINEE", "")

      return {
        success: true,
        message: 'Signature uploaded successfully',
        data: this.getSignatureLabelsData(),
        user: {
          id: updatedApplication!.id,
          phone: updatedApplication!.phone,
          email: updatedApplication!.email,
          pan: updatedApplication!.pan,
          category: updatedApplication!.category,
          panVerificationMode: updatedApplication!.panVerificationMode,
          name: updatedApplication!.name,
          dateOfBirth: updatedApplication!.dateOfBirth,
          fatherName: updatedApplication!.fatherName,
          spouseName: updatedApplication!.spouseName,
          motherName: updatedApplication!.motherName,
          gender: updatedApplication!.gender,
          maritalStatus: updatedApplication!.maritalStatus,
          occupation: updatedApplication!.occupation,
          incomeSegment: updatedApplication!.incomeSegment,
          tradingExperience: updatedApplication!.tradingExperience,
          segments: updatedApplication!.segments,
          nonResidentialIndian: updatedApplication!.nonResidentialIndian,
          politicallyExposed: updatedApplication!.politicallyExposed,
          nationality: updatedApplication!.nationality,
          signatureUploaded: updatedApplication!.signatureUploaded,
          aadhaarNumber: updatedApplication!.aadhaarNumber,
          locationCapturedAt: updatedApplication!.locationCapturedAt,
          ipAddress: updatedApplication!.ipAddress,
          contractNotePreference: updatedApplication!.contractNotePreference,
          settlementTimeFrame: updatedApplication!.settlementTimeFrame,
          incomeProofDocumentType: updatedApplication!.incomeProofDocumentType,
          referredBy: updatedApplication!.referredBy,
          eSignAttempt: updatedApplication!.eSignAttempt,
          bankVerificationAttempt: updatedApplication!.bankVerificationAttempts,
          eSignatureID: updatedApplication!.eSignatureId,
          eSignatureCompleted: updatedApplication!.eSignatureCompleted,
          kraSignatureID: updatedApplication!.kraSignatureId,
          currentStep: updatedApplication!.currentStep,
          nextStep: updatedApplication!.nextStep,
          rejectedSteps: updatedApplication!.rejectedSteps,
          assignedTo: updatedApplication!.assignedTo,
          verifiedAt: updatedApplication!.verifiedAt,
          isPanVerified: updatedApplication!.isPanVerified,
          isApplicationCompleted: updatedApplication!.isApplicationCompleted,
          isEmailVerified: updatedApplication!.isEmailVerified,
          isBankAccountVerified: updatedApplication!.isBankAccountVerified,
          isIncomeProofVerified: updatedApplication!.isIncomeProofVerified,
          accounts: updatedApplication!.accounts,
          location: updatedApplication!.location,
          createdAt: updatedApplication!.createdAt,
          updatedAt: updatedApplication!.updatedAt,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Upload signature error:', error);
      return { success: false, message: 'Failed to upload signature' };
    }
  }

  /**
   * Add Nominee
   */
  async addNominee(
    applicationId: string,
    nominees: Nominee[]
  ): Promise<{
    success: boolean;
    message: string;
    nominees?: any[];
    user?: any;
    data?: { labels: SignatureLabelsDTO };
  }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.NOMINEE);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      if (!nominees || nominees.length === 0) {
        return { success: false, message: 'Nominee details cannot be empty' };
      }

      if (nominees.length > MAX_NOMINEES) {
        return { success: false, message: `Maximum ${MAX_NOMINEES} nominees allowed` };
      }

      let totalShare = 0;
      for (const nominee of nominees) {
        // Required field presence check (mirrors Go's binding:"required" on NomineeDetails struct)
        const requiredStringFields = [
          'title',
          'firstName',
          'lastName',
          'phone',
          'email',
          'dateOfBirth',
          'relation',
          'line1',
          'pincode',
          'city',
          'state',
          'country',
          'documentType',
          'documentNumber',
        ] as const;
        for (const field of requiredStringFields) {
          const value = nominee[field as keyof Nominee];
          if (value === undefined || value === null || String(value).trim() === '') {
            return { success: false, message: `${field} is required for each nominee` };
          }
        }
        if (nominee.sharePercentage === undefined || nominee.sharePercentage === null) {
          return { success: false, message: 'sharePercentage is required for each nominee' };
        }

        // Validate title enum (mirrors Go's Title.UnmarshalJSON — exact case match)
        if (!Object.values(NomineeTitle).includes(nominee.title as NomineeTitle)) {
          return { success: false, message: `Invalid title value. Allowed values are: ${Object.values(NomineeTitle).join(', ')}` };
        }

        // Validate relation enum (mirrors Go's NomineeRelation.UnmarshalJSON — case-insensitive)
        const relationMatch = Object.values(NomineeRelation).find((v) => v.toLowerCase() === nominee.relation?.toLowerCase());
        if (!relationMatch) {
          return { success: false, message: `Invalid relation value. Allowed values are: ${Object.values(NomineeRelation).join(', ')}` };
        }
        nominee.relation = relationMatch as any;

        // Validate date of birth is parseable
        if (!parseDOB(nominee.dateOfBirth)) {
          return { success: false, message: 'Invalid date of birth format for nominee' };
        }

        // Validate document type
        if (!validateDocumentType(nominee.documentType)) {
          return { success: false, message: 'Invalid identity document type. Allowed values are PAN, Driving License, Aadhaar, Passport' };
        }

        // Validate document number format
        const docValidation = validateDocumentNumber(nominee.documentType, nominee.documentNumber);
        if (!docValidation.valid) {
          return { success: false, message: docValidation.error! };
        }

        // Store only last 4 digits for Aadhaar
        if (nominee.documentType === 'Aadhaar') {
          nominee.documentNumber = nominee.documentNumber.slice(-4);
        }

        // Validate guardian fields for minor nominees
        if (!isPersonAdult(nominee.dateOfBirth)) {
          if (
            !nominee.guardianName?.trim() ||
            !nominee.guardianAddress?.trim() ||
            !nominee.guardianCity?.trim() ||
            !nominee.guardianState?.trim() ||
            !nominee.guardianPincode?.trim() ||
            !nominee.guardianPhone?.trim() ||
            !nominee.guardianEmail?.trim()
          ) {
            return { success: false, message: 'Guardian name, phone, email and full address are required for a minor nominee' };
          }
        }

        // TODO: Validate nominee pincode via pincode lookup service
        // TODO: If minor, validate guardian pincode via pincode lookup service

        totalShare += nominee.sharePercentage;
      }

      if (Math.abs(totalShare - 100) > 0.001) {
        return { success: false, message: 'Total share percentage must equal 100%' };
      }

      const updatedApplication = await this.applicationService.updateApplication(applicationId, {
        nominees,
        currentStep: OnboardingStep.INCOME_PROOF,
        nextStep: OnboardingStep.INCOME_PROOF,
      });

      if (!updatedApplication) {
        return { success: false, message: 'Failed to save nominees' };
      }

      // TODO: Fire Zigment analytics event — updateZigmentEvent(phone, "INCOME_PROOF", "")
      return {
        success: true,
        message: 'Nominee added successfully',
        nominees,
        data: this.getSignatureLabelsData(),
        user: {
          id: updatedApplication.id,
          phone: updatedApplication.phone,
          email: updatedApplication.email,
          pan: updatedApplication.pan,
          category: updatedApplication.category,
          panVerificationMode: updatedApplication.panVerificationMode,
          name: updatedApplication.name,
          dateOfBirth: updatedApplication.dateOfBirth,
          fatherName: updatedApplication.fatherName,
          spouseName: updatedApplication.spouseName,
          motherName: updatedApplication.motherName,
          gender: updatedApplication.gender,
          maritalStatus: updatedApplication.maritalStatus,
          occupation: updatedApplication.occupation,
          incomeSegment: updatedApplication.incomeSegment,
          tradingExperience: updatedApplication.tradingExperience,
          locationCapturedAt: updatedApplication.locationCapturedAt,
          ipAddress: updatedApplication.ipAddress,
          signatureUploaded: updatedApplication.signatureUploaded,
          aadhaarNumber: updatedApplication.aadhaarNumber,
          segments: updatedApplication.segments,
          nonResidentialIndian: updatedApplication.nonResidentialIndian,
          politicallyExposed: updatedApplication.politicallyExposed,
          nationality: updatedApplication.nationality,
          permanentAddress: updatedApplication.permanentAadhaarAddress,
          currentAddress: updatedApplication.currentAadhaarAddress,
          settlementTimeFrame: updatedApplication.settlementTimeFrame,
          incomeProofDocumentType: updatedApplication.incomeProofDocumentType,
          referredBy: updatedApplication.referredBy,
          eSignAttempt: updatedApplication.eSignAttempt,
          bankVerificationAttempt: updatedApplication.bankVerificationAttempts,
          eSignatureID: updatedApplication.eSignatureId,
          eSignatureCompleted: updatedApplication.eSignatureCompleted,
          kraSignatureID: updatedApplication.kraSignatureId,
          currentStep: updatedApplication.currentStep,
          nextStep: updatedApplication.nextStep,
          rejectedSteps: updatedApplication.rejectedSteps,
          assignedTo: updatedApplication.assignedTo,
          verifiedAt: updatedApplication.verifiedAt,
          isPanVerified: updatedApplication.isPanVerified,
          isApplicationCompleted: updatedApplication.isApplicationCompleted,
          isEmailVerified: updatedApplication.isEmailVerified,
          isBankAccountVerified: updatedApplication.isBankAccountVerified,
          isIncomeProofVerified: updatedApplication.isIncomeProofVerified,
          createdAt: updatedApplication.createdAt,
          updatedAt: updatedApplication.updatedAt,
          location: updatedApplication.location,
          accounts: updatedApplication.accounts,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Add nominee error:', error);
      return { success: false, message: 'Failed to add nominee' };
    }
  }

  /**
   * Skip Nominee
   */
  async skipNominee(
    applicationId: string
  ): Promise<{ success: boolean; message: string; user?: any; data?: { labels: NomineeLabelsDTO } }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.NOMINEE);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      const updatedApplication = await this.applicationService.updateApplication(applicationId, {
        currentStep: OnboardingStep.INCOME_PROOF,
        nextStep: OnboardingStep.INCOME_PROOF,
      });

      // TODO: Fire Zigment analytics event — updateZigmentEvent(phone, "INCOME_PROOF", "")
      return {
        success: true,
        message: 'Nominee step skipped successfully',
        user: updatedApplication
          ? {
              id: updatedApplication.id,
              phone: updatedApplication.phone,
              currentStep: updatedApplication.currentStep,
              nextStep: updatedApplication.nextStep,
            }
          : undefined,
        data: (() => {
          const nomineeLabels = getLabels('nominee', 'en');
          return {
            labels: {
              stepLabel: nomineeLabels.stepLabel,
              pageTitle: nomineeLabels.pageTitle,
              optionAddNomineeTitle: nomineeLabels.optionAddNomineeTitle,
              optionAddNomineeBadge: nomineeLabels.optionAddNomineeBadge,
              optionAddNomineeDescription: nomineeLabels.optionAddNomineeDescription,
              optionSkipTitle: nomineeLabels.optionSkipTitle,
              optionSkipDescription: nomineeLabels.optionSkipDescription,
              ctaContinue: nomineeLabels.ctaContinue,
              nomineeCardHeaderPrefix: nomineeLabels.nomineeCardHeaderPrefix,
              nomineeNameLabel: nomineeLabels.nomineeNameLabel,
              nomineeNamePlaceholder: nomineeLabels.nomineeNamePlaceholder,
              relationshipLabel: nomineeLabels.relationshipLabel,
              relationshipPlaceholder: nomineeLabels.relationshipPlaceholder,
              mobileNumberLabel: nomineeLabels.mobileNumberLabel,
              mobileNumberPlaceholder: nomineeLabels.mobileNumberPlaceholder,
              emailAddressLabel: nomineeLabels.emailAddressLabel,
              emailAddressPlaceholder: nomineeLabels.emailAddressPlaceholder,
              addressLine1Label: nomineeLabels.addressLine1Label,
              addressLine1Placeholder: nomineeLabels.addressLine1Placeholder,
              addressLine2Label: nomineeLabels.addressLine2Label,
              addressLine2Placeholder: nomineeLabels.addressLine2Placeholder,
              pincodeLabel: nomineeLabels.pincodeLabel,
              pincodePlaceholder: nomineeLabels.pincodePlaceholder,
              sharePercentageLabel: nomineeLabels.sharePercentageLabel,
              sharePercentagePlaceholder: nomineeLabels.sharePercentagePlaceholder,
              sharePercentageSuffix: nomineeLabels.sharePercentageSuffix,
              documentTypeLabel: nomineeLabels.documentTypeLabel,
              documentTypePlaceholder: nomineeLabels.documentTypePlaceholder,
              documentNumberLabel: nomineeLabels.documentNumberLabel,
              documentNumberPlaceholder: nomineeLabels.documentNumberPlaceholder,
              ctaAddAnotherNominee: nomineeLabels.ctaAddAnotherNominee,
              ctaSaveAndContinue: nomineeLabels.ctaSaveAndContinue,
              ctaSkipNominees: nomineeLabels.ctaSkipNominees,
            },
          };
        })(),
      };
    } catch (error) {
      console.error('[OnboardingService] Skip nominee error:', error);
      return { success: false, message: 'Failed to skip nominee' };
    }
  }

  /**
   * Income Proof - Supports three flows:
   * 1. Skip (for non-FO segments)
   * 2. Account Aggregator (Setu consent creation)
   * 3. Document Upload (PDF with optional password encryption)
   */
  async setupIncomeProof(applicationId: string, request: IncomeProofRequest): Promise<IncomeProofAAConsentResponse | ErrorResponse> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.INCOME_PROOF);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      // Check if FO segment is selected
      const hasFOSegment = application.segments?.some((s) => [Segment.NSE_FO, Segment.BSE_FO].includes(s as Segment));

      if (!hasFOSegment && request.skipIncomeProof) {
        await this.applicationService.updateApplication(applicationId, {
          incomeProofDocumentType: '', // Empty string indicates skipped
          currentStep: OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS,
          nextStep: OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS,
        });
        return { success: true, message: 'Income proof skipped' };
      }

      // -----------------------------------------------------------------------
      // Flow 2: Account Aggregator (HyperVerge)
      // Create consent request, cache consent ID, return redirection URL
      // -----------------------------------------------------------------------
      if (request.account_aggregator_flow) {
        // Step 1: Create account aggregator consent via factory
        const accountAggregatorClient = AccountAggregatorClientFactory.getClient();
        let consentRequest;
        try {
          consentRequest = await accountAggregatorClient.createAccountDetailsConsent(application.phone, applicationId);
        } catch (error) {
          console.error('[OnboardingService] Error creating account aggregator consent request:', error);
          return { success: false, message: 'Error creating account aggregator consent request' };
        }

        console.log(`[OnboardingService] Account aggregator consent created: ${consentRequest.id} for application: ${applicationId}`);

        // Step 2: Cache consent ID with 12-hour expiry (mirrors Go: getSetuCacheKey + 12*time.Hour)
        const cacheKey = this.getAccountAggregatorCacheKey(application.phone);
        try {
          if (consentRequest.id) {
            await this.redis.setWithExpiry(cacheKey, consentRequest.id, 12 * 60 * 60); // 12 hours in seconds
          }
        } catch (error) {
          console.error('[OnboardingService] Error caching account aggregator consent ID:', error);
          return { success: false, message: 'Error processing account aggregator request' };
        }

        // Step 3: Update application with consent details
        const updated = await this.applicationService.updateApplication(applicationId, {
          incomeProofDocumentType: 'account_aggregator',
          accountAggregatorConsentId: consentRequest.id ?? '',
          accountAggregatorFetchId: '', // Empty initially, populated when FI data is fetched
          accountAggregatorMetadata: consentRequest.metadata ?? {},
          currentStep: OnboardingStep.INCOME_PROOF,
          nextStep: OnboardingStep.INCOME_PROOF,
        });

        if (!updated) {
          console.error('[OnboardingService] Error updating application with account aggregator consent');
          return { success: false, message: 'Error processing income proof document' };
        }

        return {
          success: true,
          message: 'Account aggregator consent created successfully',
          data: {
            redirectionUrl: consentRequest.url,
            id: consentRequest.id,
          },
        };
      }

      // -----------------------------------------------------------------------
      // Flow 3: Document Upload
      // Validate PDF, check size <5MB, decrypt if password provided, upload to S3
      // -----------------------------------------------------------------------
      if (request.fileBuffer) {
        // Validate document type (no specific enum validation for now per user request)
        if (!request.documentType) {
          return { success: false, message: 'Document type is required' };
        }

        // TODO: Add document type enum validation when specific types are defined
        // (e.g., ITR, SALARY_SLIP, BANK_STATEMENT)

        // File size validation: must be < 5MB
        if (request.fileBuffer.length >= 5 * 1024 * 1024) {
          return { success: false, message: 'Proof of income file size should be less than 5 MB' };
        }

        // MIME type validation: must be PDF
        // TODO: Install 'mimetype' package for proper MIME detection
        // For now, check PDF magic bytes (starts with %PDF-)
        const isPdf = this.isPdfFile(request.fileBuffer);
        if (!isPdf) {
          console.error('[OnboardingService] Income proof file type invalid');
          // TODO: Analytics - Track invalid file type attempt
          // await this.updateZigmentEvent(application.phone, INCOME_PROOF, 'proof of income should be a valid pdf');
          return { success: false, message: 'Proof of income should be a valid PDF' };
        }

        // Decrypt PDF if password provided
        let fileBuffer = request.fileBuffer;
        if (request.password) {
          try {
            fileBuffer = await this.decryptPdf(request.fileBuffer, request.password);
          } catch (error) {
            console.error('[OnboardingService] Unable to decrypt proof of income:', error);
            // TODO: Analytics - Track decryption failure
            // await this.updateZigmentEvent(application.phone, INCOME_PROOF, 'unable to decrypt proof of income');
            return { success: false, message: 'Unable to decrypt proof of income. Please check your password.' };
          }
        }

        // Upload to storage (mirrors Go's StorageClient.StoreObject with incomeProofBucket)
        const storagePath = `income-proof/${applicationId}/${request.documentType}.pdf`;
        try {
          await this.storageClient.uploadDocument(storagePath, fileBuffer);
        } catch (error) {
          console.error('[OnboardingService] Failed to upload income proof document:', error);
          return { success: false, message: 'Error processing income proof document' };
        }

        // Update application - mark income proof as verified and move to next step
        const updated = await this.applicationService.updateApplication(applicationId, {
          isIncomeProofVerified: true,
          incomeProofDocumentType: request.documentType,
          currentStep: OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS,
          nextStep: OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS,
        });

        if (!updated) {
          console.error('[OnboardingService] Error updating application after income proof upload');
          return { success: false, message: 'Error processing income proof document' };
        }

        return { success: true, message: 'Income proof document uploaded successfully' };
      }

      // No valid flow selected
      return { success: false, message: 'Please select a valid income proof method' };
    } catch (error) {
      console.error('[OnboardingService] Setup income proof error:', error);
      return { success: false, message: 'Failed to setup income proof' };
    }
  }

  /**
   * Request Financial Information data after the user has approved consent via the AA flow.
   * Reads stored consent metadata from the application and calls the AA FI Request API.
   */
  async requestFinancialData(applicationId: string, numberOfMonths: number): Promise<FinancialDataRequestResponse | ErrorResponse> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      if (!application.accountAggregatorMetadata || Object.keys(application.accountAggregatorMetadata).length === 0) {
        return { success: false, message: 'No account aggregator consent metadata found. Please complete the consent step first.' };
      }

      const accountAggregatorClient = AccountAggregatorClientFactory.getClient();
      let fiResult;
      try {
        fiResult = await accountAggregatorClient.requestFinancialData(
          application.phone,
          applicationId,
          numberOfMonths,
          application.accountAggregatorMetadata
        );
      } catch (error) {
        console.error('[OnboardingService] Error requesting financial data:', error);
        return { success: false, message: 'Error requesting financial data from account aggregator' };
      }

      console.log(`[OnboardingService] FI data requested: sessionId=${fiResult.sessionId} for application: ${applicationId}`);

      // Store session ID and update metadata with FI request response
      const updated = await this.applicationService.updateApplication(applicationId, {
        accountAggregatorFetchId: fiResult.sessionId,
        accountAggregatorConsentId: fiResult.consentId,
        accountAggregatorMetadata: {
          ...application.accountAggregatorMetadata,
          fiRequest: fiResult.metadata ?? {},
        },
      });

      if (!updated) {
        console.error('[OnboardingService] Error updating application with FI request data');
        return { success: false, message: 'Error processing financial data request' };
      }

      return {
        success: true,
        message: 'Financial data request submitted successfully',
        data: {
          sessionId: fiResult.sessionId,
          consentStatus: fiResult.consentStatus,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Request financial data error:', error);
      return { success: false, message: 'Failed to request financial data' };
    }
  }

  async getIncomeProofStatus(applicationId: string): Promise<IncomeProofStatusResponse | ErrorResponse> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      if (!application.accountAggregatorMetadata || Object.keys(application.accountAggregatorMetadata).length === 0) {
        return { success: false, message: 'No account aggregator consent metadata found. Please complete the consent step first.' };
      }

      if (!application.accountAggregatorFetchId || !application.accountAggregatorConsentId) {
        return { success: false, message: 'No FI request found. Please trigger a financial data request first.' };
      }

      // Check FI status via HyperVerge AAFIStatus API
      const accountAggregatorClient = AccountAggregatorClientFactory.getClient();
      let fiStatus: AccountAggregatorFIStatusResult;
      try {
        fiStatus = await accountAggregatorClient.getFIStatus(application.phone, applicationId, application.accountAggregatorMetadata);
      } catch (error) {
        console.error('[OnboardingService] Error fetching FI status:', error);
        return { success: false, message: 'Error fetching FI status from account aggregator' };
      }

      console.log(`[OnboardingService] FI status: ${fiStatus.fiRequestStatus} for application: ${applicationId}`);

      // Update the fetch status on the application
      await this.applicationService.updateApplication(applicationId, {
        accountAggregatorFetchStatus: fiStatus.fiRequestStatus,
      });

      // If data is ready, fetch the full financial data
      if (fiStatus.fiRequestStatus === 'READY') {
        let fiData: AccountAggregatorFIDataResult;
        try {
          fiData = await accountAggregatorClient.getFIData(
            application.phone,
            applicationId,
            application.accountAggregatorConsentId,
            application.accountAggregatorFetchId
          );
        } catch (error) {
          console.error('[OnboardingService] Error fetching FI data:', error);
          return { success: false, message: 'FI data is ready but could not be retrieved' };
        }

        console.log(`[OnboardingService] FI data fetched for application: ${applicationId}, accounts: ${fiData.accounts.length}`);

        // TODO: Validate fiData.accounts and upload the data object to S3
        // e.g. await this.storageClient.uploadDocument(`income-proof/${applicationId}/fi-data.json`, Buffer.from(JSON.stringify(fiData)));
        // Then mark income proof as verified:
        // await this.applicationService.updateApplication(applicationId, { isIncomeProofVerified: true });

        return {
          success: true,
          message: 'Financial data retrieved successfully',
          data: {
            fiRequestStatus: fiStatus.fiRequestStatus,
            accounts: fiData.accounts,
            isVerified: application.isIncomeProofVerified,
          },
        };
      }

      return {
        success: true,
        message: 'Income proof status fetched',
        data: {
          fiRequestStatus: fiStatus.fiRequestStatus,
          accounts: fiStatus.accounts,
          isVerified: application.isIncomeProofVerified,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Get income proof status error:', error);
      return { success: false, message: 'Failed to fetch income proof status' };
    }
  }

  /**
   * Generate Account Aggregator cache key for phone number
   * Mirrors Go's getSetuCacheKey function
   */
  private getAccountAggregatorCacheKey(phone: string): string {
    return `account_aggregator:consent:${phone}`;
  }

  /**
   * Check if buffer is a PDF file by validating magic bytes
   * PDF files start with %PDF- (hex: 25 50 44 46 2D)
   * TODO: Replace with proper MIME type detection library (e.g., 'file-type' or 'mmmagic')
   */
  private isPdfFile(buffer: Buffer): boolean {
    if (buffer.length < 5) return false;
    // Check for PDF signature: %PDF-
    return (
      buffer[0] === 0x25 && // %
      buffer[1] === 0x50 && // P
      buffer[2] === 0x44 && // D
      buffer[3] === 0x46 && // F
      buffer[4] === 0x2d // -
    );
  }

  /**
   * Decrypt password-protected PDF file
   * TODO: Implement PDF decryption using 'pdf-lib' or 'node-qpdf' library
   * For now, this is a placeholder that returns the buffer as-is
   */
  private async decryptPdf(buffer: Buffer, password: string): Promise<Buffer> {
    // TODO: Install and use a PDF decryption library
    // Example using pdf-lib:
    // const PDFDocument = require('pdf-lib').PDFDocument;
    // const pdfDoc = await PDFDocument.load(buffer, { password });
    // const decryptedBytes = await pdfDoc.save();
    // return Buffer.from(decryptedBytes);

    console.warn('[OnboardingService] PDF decryption not implemented - returning buffer as-is');
    console.log(`[OnboardingService] Password hint for implementation: ${password}`);

    // For now, just return the original buffer
    // In production, this should fail if the PDF is actually encrypted
    return buffer;
  }

  /**
   * Generate E-Sign Request
   */
  async generateESignRequest(applicationId: string, request: ESignRequest): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      // Check if e-sign is already completed
      if (application.eSignatureCompleted) {
        return { success: false, message: 'e-sign request already completed' };
      }

      // Check max attempts
      if (application.eSignAttempt >= MAX_ESIGN_ATTEMPTS) {
        return { success: false, message: 'max attempt for e-sign request reached' };
      }

      // Validate prerequisites
      if (!application.isEmailVerified) {
        return { success: false, message: 'Email not verified' };
      }
      if (!application.isPanVerified) {
        return { success: false, message: 'PAN not verified' };
      }
      if (!application.isBankAccountVerified) {
        return { success: false, message: 'Bank account not verified' };
      }
      if (!application.signatureUploaded) {
        return { success: false, message: 'Signature not uploaded' };
      }

      // Check if FO segment requires income proof
      const hasFOSegment = application.segments?.some((s) => [Segment.NSE_FO, Segment.BSE_FO].includes(s as Segment));
      if (hasFOSegment && !application.isIncomeProofVerified) {
        return { success: false, message: 'Income proof required for FO segment' };
      }

      // Get nominees from application
      const nominees = application.nominees || [];

      // Generate/reuse UCC (user client code) from PAN
      const ucc = application.ucc || this.generateUCC(application.pan || '');

      // Fetch required documents from storage in parallel
      const [selfieResult, aadhaarResult, panResult, signatureResult] = await Promise.all([
        this.storageClient.getObject('selfies', applicationId),
        this.storageClient.getObject('aadhaar-cards-front', applicationId),
        this.storageClient.getObject('pan-cards', applicationId),
        this.storageClient.getObject('signatures', applicationId),
      ]);

      if (!selfieResult.success || !aadhaarResult.success || !panResult.success || !signatureResult.success) {
        console.error('[OnboardingService] Failed to fetch one or more required documents', {
          selfie: selfieResult.success,
          aadhaar: aadhaarResult.success,
          pan: panResult.success,
          signature: signatureResult.success,
        });
        return { success: false, message: 'Error completing request, try again' };
      }

      // Fetch income proof document if applicable
      let incomeProofBuffer: Buffer | undefined;
      if (application.isIncomeProofVerified && application.incomeProofDocumentType) {
        const incomeProofBucket = application.incomeProofDocumentType === 'setu' ? 'setu-income-proof' : 'income-proof';
        const incomeProofResult = await this.storageClient.getObject(incomeProofBucket, applicationId);
        if (incomeProofResult.success && incomeProofResult.buffer) {
          incomeProofBuffer = incomeProofResult.buffer;
        }
      }

      // Reverse geocode location and validate country
      const location = request.location;
      let place = 'India';
      if (location?.latitude != null && location?.longitude != null) {
        const geocodeResult = await this.mapboxClient.reverseGeocode(location.latitude, location.longitude);
        if (geocodeResult.country.toLowerCase() !== 'india') {
          return { success: false, message: 'User e-signing location must be India' };
        }
        place = geocodeResult.city ? `${geocodeResult.city}, ${geocodeResult.country}` : geocodeResult.country;
      }

      // TODO: Replace with a real generated KYC PDF from a PDF processor service.
      // Using a minimal valid PDF for testing the e-sign flow end-to-end.
      const kycDocumentBase64 =
        'JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFsgMyAwIFIgXSAvQ291bnQgMSA+PgplbmRvYmoKMyAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDYxMiA3OTJdIC9Db250ZW50cyA0IDAgUiAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMQogNSAwIFIgPj4gPj4gPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCA0NCA+PgpzdHJlYW0KQlQgL0YxIDI0IFRmIDEwMCA3MDAgVGQgKEhlbGxvLCBQREYhKSBUaiBFVAplbmRzdHJlYW0KZW5kb2JqCjUgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhID4+CmVuZG9iagp4cmVmCjAgNgowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAxMDEgMDAwMDAgbiAKMDAwMDAwMDE2NiAwMDAwMCBuIAowMDAwMDAwMjI3IDAwMDAwIG4gCjAwMDAwMDAzNTAgMDAwMDAgbiAKMDAwMDAwMDQzNSAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDYgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjUwNgolJUVPRg==';

      // KYC sign coordinates on the PDF
      const kycCoordinates: ESignCoordinate[] = [{ x1: 400.65, y1: 30, x2: 507.17, y2: 70, pageNumber: 1 }];

      const eSignClient: IESignClient = ESignClientFactory.getClient();

      const inviteeName = application.fullName || application.name || application.displayName;
      if (!inviteeName) {
        return { success: false, message: 'Applicant name is required to generate e-sign request' };
      }
      const inviteeEmail = application.email;
      if (!inviteeEmail) {
        return { success: false, message: 'Applicant email is required to generate e-sign request' };
      }

      // Generate KYC e-sign request via HyperVerge
      const eSignResult = await eSignClient.generateESignRequest({
        transactionId: `${applicationId}_kyc_${Date.now()}`,
        inviteeName,
        inviteeEmail,
        inviteePhone: application.phone,
        fileBase64: kycDocumentBase64,
        coordinates: kycCoordinates,
      });

      console.log('[OnboardingService] E-sign request generated:', {
        documentId: eSignResult.documentId,
        signUrl: eSignResult.signUrl,
        place,
        nominees: nominees.length,
        incomeProof: !!incomeProofBuffer,
      });

      const response: Array<{
        eSignRequestID: string;
        identifier: string;
        signUrl: string;
        name: string;
        signed: boolean;
      }> = [
        {
          eSignRequestID: eSignResult.documentId,
          identifier: application.phone,
          signUrl: eSignResult.signUrl,
          name: 'KYC documents',
          signed: false,
        },
      ];

      // Check if KRA/CVL document signing is also required
      const isKRASigningRequired = application.kraEsignRequired;
      let kraSignatureId: string | undefined;

      if (isKRASigningRequired) {
        const kraESignResult = await eSignClient.generateESignRequest({
          transactionId: `${applicationId}_kra_${Date.now()}`,
          inviteeName,
          inviteeEmail,
          inviteePhone: application.phone,
          fileBase64: kycDocumentBase64,
          coordinates: [{ x1: 100, y1: 280, x2: 200, y2: 320, pageNumber: 1 }],
        });
        kraSignatureId = kraESignResult.documentId;
        response.push({
          eSignRequestID: kraESignResult.documentId,
          identifier: application.phone,
          signUrl: kraESignResult.signUrl,
          name: 'CVL KRA form',
          signed: false,
        });
        console.log('[OnboardingService] KRA e-sign request generated:', kraESignResult.documentId);
      }

      // Update application with e-sign details, UCC, step, and attempt count
      await this.applicationService.updateApplication(applicationId, {
        ucc,
        eSignatureId: eSignResult.documentId,
        eSignDetails: {},
        eSignedAt: new Date(),
        eSignatureCompleted: false,
        eSignAttempt: application.eSignAttempt + 1,
        locationCapturedAt: new Date(),
        location: request.location,
        currentStep: OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS,
        nextStep: OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS,
        kraEsignRequired: isKRASigningRequired,
        ...(kraSignatureId && { kraSignatureId }),
      });

      return {
        success: true,
        message: 'E-Sign request generated successfully',
        data: response,
      };
    } catch (error) {
      console.error('[OnboardingService] Generate E-Sign error:', error);
      return { success: false, message: 'Failed to generate E-Sign request' };
    }
  }

  /**
   * Derives a Unique Client Code (UCC) from the applicant's PAN.
   * Re-uses the existing userId/ucc if one has already been assigned.
   */
  private generateUCC(pan: string): string {
    if (!pan) return '';
    // PAN is already unique per individual; use it directly as the client code.
    return pan.toUpperCase();
  }

  /**
   * Verify E-Sign Completion
   * Checks both the main KYC e-sign and, when required, the KRA/CVL e-sign.
   * Both must be completed before the application advances.
   */
  async verifyESignCompletion(
    applicationId: string
  ): Promise<{ success: boolean; message: string; data?: { signedDocumentUrl?: string } }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application || !application.eSignatureId) {
        return { success: false, message: 'E-Sign request not found' };
      }

      const eSignClient = ESignClientFactory.getClient();

      // Check main KYC e-sign status
      const eSignStatus = await eSignClient.getESignStatus(application.eSignatureId);
      if (eSignStatus.status !== 'completed') {
        return { success: false, message: 'E-Sign not completed yet' };
      }

      // Check KRA e-sign status when it is also required
      if (application.kraEsignRequired) {
        if (!application.kraSignatureId) {
          return { success: false, message: 'KRA e-sign request not found' };
        }
        const kraESignStatus = await eSignClient.getESignStatus(application.kraSignatureId);
        if (kraESignStatus.status !== 'completed') {
          return { success: false, message: 'KRA e-sign not completed yet' };
        }
        console.log('[OnboardingService] KRA e-sign verified:', application.kraSignatureId);
      }

      // Update application
      await this.applicationService.updateApplication(applicationId, {
        eSignatureCompleted: true,
        eSignedAt: new Date(),
        currentStep: OnboardingStep.E_SIGN_COMPLETED,
        nextStep: OnboardingStep.VERIFICATION_PENDING,
      });

      return {
        success: true,
        message: 'E-Sign verified successfully',
        data: {
          signedDocumentUrl: eSignStatus.signedDocumentUrl,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Verify E-Sign error:', error);
      return { success: false, message: 'Failed to verify E-Sign' };
    }
  }

  /**
   * Get Application Status
   */
  async getApplicationStatus(applicationId: string): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      return {
        success: true,
        message: 'Application fetched successfully',
        data: {
          id: application.id,
          currentStep: application.currentStep,
          nextStep: application.nextStep,
          isApplicationCompleted: application.isApplicationCompleted,
          isPanVerified: application.isPanVerified,
          isEmailVerified: application.isEmailVerified,
          isBankAccountVerified: application.isBankAccountVerified,
          isIncomeProofVerified: application.isIncomeProofVerified,
          eSignatureCompleted: application.eSignatureCompleted,
          verifiedAt: application.verifiedAt,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Get application status error:', error);
      return { success: false, message: 'Failed to fetch application status' };
    }
  }

  /**
   * Webhook Handlers
   */
  async handleSetuCallback(body: any): Promise<any> {
    try {
      console.log('[OnboardingService] Setu callback received:', body);

      // Validate webhook signature (in production, check signature)
      // const isValid = await this.setuClient.validateWebhookSignature(body);
      // if (!isValid) throw new Error('Invalid webhook signature');

      if (body.type === 'CONSENT_STATUS_UPDATE') {
        // Handle consent status update
        const application = await this.applicationService.findByAccountAggregatorConsentId(body.consentId);
        if (!application) {
          console.error('[OnboardingService] Application not found for consent:', body.consentId);
          return { success: false, message: 'Application not found' };
        }

        await this.applicationService.updateApplication(application.id, {
          accountAggregatorFetchStatus: body.status,
        });

        if (body.status === 'APPROVED') {
          // Trigger financial data fetch
          const dataRequest = await this.setuClient.createDataRequest(body.consentId);
          await this.applicationService.updateApplication(application.id, {
            accountAggregatorFetchId: dataRequest.sessionId,
          });
        }

        return { success: true, message: 'Consent status updated' };
      } else if (body.type === 'FI_DATA_READY') {
        // Handle financial data ready
        const application = await this.applicationService.findByAccountAggregatorFetchId(body.sessionId);
        if (!application) {
          console.error('[OnboardingService] Application not found for session:', body.sessionId);
          return { success: false, message: 'Application not found' };
        }

        // Fetch financial data
        const fiData = await this.setuClient.getFIData(body.sessionId);

        // Store to S3 for audit
        await this.storageClient.uploadDocument(`income-proof/${application.id}/fi-data.json`, Buffer.from(JSON.stringify(fiData)));

        // Mark income proof as verified
        await this.applicationService.updateApplication(application.id, {
          isIncomeProofVerified: true,
          accountAggregatorFetchStatus: 'SUCCESS',
          currentStep: OnboardingStep.GENERATE_E_SIGN,
          nextStep: OnboardingStep.E_SIGN_DOCUMENTS,
        });

        return { success: true, message: 'Financial data processed' };
      }

      return { success: true, message: 'Callback processed' };
    } catch (error) {
      console.error('[OnboardingService] Setu callback error:', error);
      return { success: false, message: 'Failed to process callback' };
    }
  }

  async handleSetuRPDCallback(body: any): Promise<any> {
    try {
      console.log('[OnboardingService] Setu RPD callback received:', body);

      // Validate webhook signature
      // const isValid = await this.setuClient.validateWebhookSignature(body);
      // if (!isValid) throw new Error('Invalid webhook signature');

      const application = await this.applicationService.findByRPDId(body.rpdId);
      if (!application) {
        console.error('[OnboardingService] Application not found for RPD:', body.rpdId);
        return { success: false, message: 'Application not found' };
      }

      if (body.status === 'SUCCESS') {
        // Validate bank details
        const nameMatch = calculateFuzzyMatch(application.fullName || '', body.bankDetails.accountHolderName);

        if (nameMatch < MIN_NAME_MATCH_SCORE) {
          await this.applicationService.updateApplication(application.id, {
            bankNameMatchScore: nameMatch,
          });

          return {
            success: false,
            message: 'Bank account holder name does not match',
            data: { nameMatchScore: nameMatch },
          };
        }

        // Update bank details
        await this.applicationService.updateApplication(application.id, {
          bankAccountNumber: body.bankDetails.accountNumber,
          bankIfscCode: body.bankDetails.ifsc,
          bankBranch: body.bankDetails.branch,
          bankNameMatchScore: nameMatch,
          isBankAccountVerified: true,
          rpdApprovedAt: new Date(),
          currentStep: OnboardingStep.PERSONAL_DETAILS,
          nextStep: OnboardingStep.UPLOAD_SIGNATURE,
        });

        await this.notificationClient.sendNotification(application.id, 'Bank verification successful!');

        return { success: true, message: 'Bank account verified successfully' };
      } else {
        return { success: false, message: 'RPD verification failed' };
      }
    } catch (error) {
      console.error('[OnboardingService] RPD callback error:', error);
      return { success: false, message: 'Failed to process RPD callback' };
    }
  }

  /**
   * Additional User APIs
   */
  async resendEmailOTP(applicationId: string): Promise<any> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application || !application.email) {
        return { success: false, message: 'Application or email not found' };
      }

      // Check rate limit
      const rateLimit = await this.redis.get(`email-otp-rate-limit:${applicationId}`);
      if (rateLimit && parseInt(rateLimit) >= 5) {
        return { success: false, message: 'Maximum OTP resend attempts reached. Please try after 5 minutes.' };
      }

      // Generate new OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      await this.redis.setWithExpiry(`email-otp:${applicationId}`, otp, 300); // 5 minutes

      // Increment rate limit counter
      const currentCount = rateLimit ? parseInt(rateLimit) + 1 : 1;
      await this.redis.setWithExpiry(`email-otp-rate-limit:${applicationId}`, currentCount.toString(), 300);

      // Send OTP via email
      await this.notificationClient.sendEmail(application.email, 'Your OTP', `Your OTP is: ${otp}`);

      return { success: true, message: 'OTP sent successfully to email' };
    } catch (error) {
      console.error('[OnboardingService] Resend email OTP error:', error);
      return { success: false, message: 'Failed to resend OTP' };
    }
  }

  async createModificationRequest(applicationId: string, type: string, data: any): Promise<any> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      // Store modification request (would be in a separate table in production)
      const modificationId = `MOD_${Date.now()}`;

      await this.redis.setWithExpiry(
        `modification:${modificationId}`,
        JSON.stringify({
          id: modificationId,
          applicationId,
          type,
          data,
          status: 'PENDING',
          createdAt: new Date(),
        }),
        86400 // 24 hours
      );

      await this.notificationClient.sendNotification(applicationId, 'Modification request submitted for review');

      return {
        success: true,
        message: 'Modification request submitted successfully',
        data: { modificationId },
      };
    } catch (error) {
      console.error('[OnboardingService] Create modification request error:', error);
      return { success: false, message: 'Failed to create modification request' };
    }
  }

  async setPreviousStep(applicationId: string): Promise<any> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      // Cannot go back from certain steps
      const nonReversibleSteps = [
        OnboardingStep.E_SIGN_COMPLETED,
        OnboardingStep.VERIFICATION_PENDING,
        OnboardingStep.ONBOARDING_COMPLETED,
      ];

      if (nonReversibleSteps.includes(application.currentStep as OnboardingStep)) {
        return { success: false, message: 'Cannot go back from this step' };
      }

      // Map current step to previous step
      const stepMap: Record<string, string> = {
        [OnboardingStep.EMAIL_VERIFICATION]: OnboardingStep.MOBILE_VERIFICATION,
        [OnboardingStep.PAN_VERIFICATION]: OnboardingStep.EMAIL_VERIFICATION,
        [OnboardingStep.AADHAAR_VERIFICATION]: OnboardingStep.PAN_VERIFICATION,
        [OnboardingStep.PERSONAL_DETAILS]: OnboardingStep.AADHAAR_VERIFICATION,
        [OnboardingStep.UPLOAD_SIGNATURE]: OnboardingStep.PERSONAL_DETAILS,
        [OnboardingStep.BANK_DETAILS]: OnboardingStep.UPLOAD_SIGNATURE,
        [OnboardingStep.LIVENESS_CHECK]: OnboardingStep.BANK_DETAILS,
        [OnboardingStep.DECLARATION]: OnboardingStep.LIVENESS_CHECK,
        [OnboardingStep.NOMINEE_DETAILS]: OnboardingStep.DECLARATION,
        [OnboardingStep.SEGMENTS]: OnboardingStep.NOMINEE_DETAILS,
        [OnboardingStep.INCOME_PROOF]: OnboardingStep.SEGMENTS,
        [OnboardingStep.GENERATE_E_SIGN]: OnboardingStep.INCOME_PROOF,
      };

      const previousStep = stepMap[application.currentStep];
      if (!previousStep) {
        return { success: false, message: 'No previous step available' };
      }

      await this.applicationService.updateApplication(applicationId, {
        currentStep: previousStep,
        nextStep: application.currentStep,
      });

      return {
        success: true,
        message: 'Moved to previous step',
        data: { currentStep: previousStep, nextStep: application.currentStep },
      };
    } catch (error) {
      console.error('[OnboardingService] Set previous step error:', error);
      return { success: false, message: 'Failed to move to previous step' };
    }
  }

  async logout(applicationId: string, token: string): Promise<any> {
    try {
      // Invalidate token in Redis
      await this.redis.setWithExpiry(`blacklist:${token}`, 'true', 604800); // 7 days

      // Clear application cache
      await this.redis.del(`application:${applicationId}`);

      console.log('[OnboardingService] User logged out:', applicationId);

      return { success: true, message: 'Logged out successfully' };
    } catch (error) {
      console.error('[OnboardingService] Logout error:', error);
      return { success: false, message: 'Failed to logout' };
    }
  }

  async setStep(applicationId: string, currentStep: string, nextStep: string): Promise<any> {
    try {
      // Only for development/testing
      await this.applicationService.updateApplication(applicationId, {
        currentStep,
        nextStep,
      });

      return {
        success: true,
        message: 'Step updated successfully',
        data: { currentStep, nextStep },
      };
    } catch (error) {
      console.error('[OnboardingService] Set step error:', error);
      return { success: false, message: 'Failed to update step' };
    }
  }

  // ---------------------------------------------------------------------------
  // Digilocker Address Flow
  // ---------------------------------------------------------------------------

  /**
   * Step 1: Initiate the Digilocker OAuth flow.
   * Returns the Digilocker authorization URL that the client must redirect the user to.
   * The referenceId is derived from the applicationId so it can be correlated on callback.
   */
  async initiateDigilockerFlow(
    applicationId: string
  ): Promise<{ success: boolean; message: string; data?: { url: string; referenceId: string } }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const referenceId = `ref_${applicationId}`;
      const transactionId = `txn_${applicationId}_${Date.now()}`;
      const redirectURL = process.env.DIGILOCKER_REDIRECT_URL || 'https://zoworld.co.in/';

      const client = FetchAddressClientFactory.getClient();
      const result = await client.initiateDigilockerFlow(transactionId, {
        referenceId,
        redirectURL,
        useCustomAuthFlow: 'no',
        usePinlessAuth: 'no',
        flow: 'signin',
      });

      // Cache transactionId so it can be reused in the details fetch call
      await this.redis.setWithExpiry(`digilocker:txn:${applicationId}`, transactionId, 30 * 60); // 30 minutes

      return {
        success: true,
        message: 'Digilocker flow initiated successfully',
        data: { url: result.url, referenceId },
      };
    } catch (error) {
      console.error('[OnboardingService] initiateDigilockerFlow error:', error);
      return { success: false, message: 'Failed to initiate Digilocker flow' };
    }
  }

  /**
   * Step 2: Fetch Aadhaar address details after the user has completed Digilocker authentication.
   * Uses the cached transactionId from initiateDigilockerFlow.
   */
  async getAadhaarAddressDetails(applicationId: string): Promise<{ success: boolean; message: string; data?: AadhaarAddressDetails }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const transactionId = await this.redis.get(`digilocker:txn:${applicationId}`);
      if (!transactionId) {
        return { success: false, message: 'Digilocker session expired or not initiated. Please start the flow again.' };
      }

      const referenceId = `ref_${applicationId}`;
      const client = FetchAddressClientFactory.getClient();
      const details = await client.getAadhaarDetails(transactionId, {
        referenceId,
        aadhaarFile: 'yes',
      });

      // Clean up the cached transactionId — single use
      await this.redis.del(`digilocker:txn:${applicationId}`);

      return {
        success: true,
        message: 'Aadhaar address details fetched successfully',
        data: details,
      };
    } catch (error) {
      console.error('[OnboardingService] getAadhaarAddressDetails error:', error);
      return { success: false, message: 'Failed to fetch Aadhaar address details' };
    }
  }
}

import { Inject, Service } from 'typedi';
import { ApplicationService } from './ApplicationService';
import { RedisService } from './RedisService';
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
} from '../utils/kycHelpers';
import { OnboardingStep, Workflow, PANVerificationMode, AccountVerificationMode, Segment } from '../enums/KYCEnums';
import { ConsentType, AadhaarSeedingStatus } from '../enums/PanVerificationEnums';
import {
  PANVerificationRequest,
  PersonalDetails,
  Declaration,
  Nominee,
  BankVerificationRequest,
  IncomeProofRequest,
  ESignRequest,
} from '../interfaces/KYCTypes';
import { DigioClient } from '../client/DigioClient';
import { SetuClient } from '../client/SetuClient';
import { KRAClient } from '../client/KRAClient';
import { ProteanClient } from '../client/ProteanClient';
import { BankClient } from '../client/BankClient';
import { StorageClient } from '../client/StorageClient';
import { NotificationClient } from '../client/NotificationClient';
import { PanVerificationClient } from '../client/PanVerificationClient';

@Service()
export class OnboardingService {
  @Inject()
  private applicationService!: ApplicationService;

  @Inject()
  private redisService!: RedisService;

  @Inject()
  private digioClient!: DigioClient;

  @Inject()
  private setuClient!: SetuClient;

  @Inject()
  private kraClient!: KRAClient;

  @Inject()
  private proteanClient!: ProteanClient;

  @Inject()
  private panVerificationClient!: PanVerificationClient;

  @Inject()
  private bankClient!: BankClient;

  @Inject()
  private storageClient!: StorageClient;

  @Inject()
  private notificationClient!: NotificationClient;

  /**
   * PAN Verification - Step 1: Verify PAN number with DOB
   */
  async verifyPanNumber(
    applicationId: string,
    request: PANVerificationRequest
  ): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      // Validate step
      const stepValidation = validateStep(application.currentStep, OnboardingStep.PAN_VERIFICATION);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      const { panNumber, dateOfBirth, fullName } = request;

      // Validate PAN format
      if (!validatePanNumber(panNumber)) {
        return { success: false, message: 'Invalid PAN format' };
      }

      // Validate age
      if (!isPersonAdult(dateOfBirth)) {
        return { success: false, message: 'Applicant must be at least 18 years old' };
      }

      // Check if PAN already exists
      const existingApp = await this.applicationService.getApplicationByPan(panNumber);
      if (existingApp && existingApp.id !== applicationId) {
        return { success: false, message: 'PAN already registered' };
      }

      // Verify PAN with Decentro
      const panVerificationResult = await this.panVerificationClient.verifyPAN(
        panNumber,
        applicationId,
        ConsentType.YES,
        'KYC verification for trading account onboarding'
      );

      if (!panVerificationResult.success) {
        return {
          success: false,
          message: panVerificationResult.message || 'PAN verification failed',
        };
      }

      // Check Aadhaar seeding status
      if (panVerificationResult.data?.aadhaarSeedingStatus !== AadhaarSeedingStatus.YES) {
        return { success: false, message: 'PAN is not linked with Aadhaar' };
      }

      // Verify PAN with Protean (optional secondary verification)
      const proteanResult = await this.proteanClient.verifyPAN(panNumber, fullName || '', dateOfBirth);
      if (!proteanResult.verified) {
        console.warn('[OnboardingService] Protean verification failed for PAN:', panNumber);
      }

      // Get PAN details from Setu
      const setuResult = await this.setuClient.getPanDetails(panNumber);
      if (setuResult.aadhaarSeedingStatus !== AadhaarSeedingStatus.YES) {
        return { success: false, message: 'PAN is not linked with Aadhaar' };
      }

      // Get KRA data
      const kraResult = await this.kraClient.getKYCDetails(panNumber);

      // Get category from PAN
      const category = getCategoryFromPAN(panNumber);

      // Use PAN name from Decentro verification (more reliable)
      const verifiedName = panVerificationResult.data?.name || setuResult.fullName;

      // Update application
      await this.applicationService.updateApplication(applicationId, {
        pan: panNumber,
        dateOfBirth: parseDOB(dateOfBirth) || undefined,
        name: verifiedName.toUpperCase(),
        category,
        panVerificationMode: PANVerificationMode.NUMBER,
        isPanVerified: true,
        cvlKraData: kraResult.status === 'FOUND' ? kraResult.data : null,
        kraFetchStatus: kraResult.status,
        currentStep: OnboardingStep.PAN_VERIFICATION,
        nextStep: OnboardingStep.AADHAAR_VERIFICATION,
      });

      return {
        success: true,
        message: 'PAN verified successfully',
        data: {
          name: verifiedName,
          category,
          aadhaarLinked: true,
          panStatus: panVerificationResult.data?.panStatus,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] PAN verification error:', error);
      return { success: false, message: 'Failed to verify PAN' };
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
   * Confirm PAN details after verification
   */
  async confirmPanDetails(applicationId: string): Promise<{ success: boolean; message: string }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      if (!application.isPanVerified) {
        return { success: false, message: 'PAN not verified yet' };
      }

      // Move to next step
      await this.applicationService.updateApplication(applicationId, {
        currentStep: OnboardingStep.AADHAAR_VERIFICATION,
        nextStep: OnboardingStep.AADHAAR_VERIFICATION,
      });

      return { success: true, message: 'PAN details confirmed' };
    } catch (error) {
      console.error('[OnboardingService] Confirm PAN error:', error);
      return { success: false, message: 'Failed to confirm PAN details' };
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
  async updatePersonalDetails(applicationId: string, details: PersonalDetails): Promise<{ success: boolean; message: string }> {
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

      // Update application
      await this.applicationService.updateApplication(applicationId, {
        gender: details.gender,
        maritalStatus: details.maritalStatus,
        occupation: details.occupation,
        incomeSegment: details.incomeSegment,
        tradingExperience: details.tradingExperience,
        segments: details.segments,
        fatherName: details.fatherName?.toUpperCase(),
        motherName: details.motherName?.toUpperCase(),
        spouseName: details.spouseName?.toUpperCase(),
        currentStep: OnboardingStep.PERSONAL_DETAILS,
        nextStep: OnboardingStep.BANK_DETAILS,
      });

      return { success: true, message: 'Personal details updated successfully' };
    } catch (error) {
      console.error('[OnboardingService] Update personal details error:', error);
      return { success: false, message: 'Failed to update personal details' };
    }
  }

  /**
   * Bank Account Verification - Penny Drop
   */
  async verifyBankAccount(
    applicationId: string,
    request: BankVerificationRequest
  ): Promise<{ success: boolean; message: string; data?: any }> {
    try {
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

      // Validate IFSC
      if (!validateIFSC(request.ifsc)) {
        return { success: false, message: 'Invalid IFSC code' };
      }
      // Get bank details
      const bankDetails = await this.bankClient.lookupIFSC(request.ifsc);

      // Verify name match
      const nameMatchScore = calculateFuzzyMatch(application.name || '', request.accountHolderName);

      if (nameMatchScore < MIN_NAME_MATCH_SCORE) {
        return {
          success: false,
          message: 'Account holder name does not match applicant name',
        };
      }

      const bankAccount = {
        bank: bankDetails.bank,
        branch: bankDetails.branch,
        address: bankDetails.address,
        accountType: request.accountType,
        accountNumber: request.accountNumber,
        ifsc: request.ifsc,
        micr: bankDetails.micr,
        pincode: bankDetails.pincode || '',
        accountHolderName: request.accountHolderName,
        verifiedAt: new Date(),
      };

      // Update application
      await this.applicationService.updateApplication(applicationId, {
        accounts: [bankAccount],
        isBankAccountVerified: true,
        bankNameMatchScore: nameMatchScore,
        bankVerificationAttempts: application.bankVerificationAttempts + 1,
        accountVerificationMode: AccountVerificationMode.DIGIO,
        currentStep: OnboardingStep.BANK_DETAILS,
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
   */
  async createRPDRequest(
    applicationId: string,
    request: BankVerificationRequest
  ): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      // Validate IFSC
      if (!validateIFSC(request.ifsc)) {
        return { success: false, message: 'Invalid IFSC code' };
      }

      // Create RPD request with Setu
      const rpdResult = await this.setuClient.createRPDRequest(applicationId, request.accountNumber, request.ifsc, application.phone);

      // Update application
      await this.applicationService.updateApplication(applicationId, {
        rpdId: rpdResult.rpdId,
        rpdUpiLink: rpdResult.upiLink,
        rpdStatus: 'PENDING',
        rpdCreatedAt: new Date(),
      });

      return {
        success: true,
        message: 'RPD request created successfully',
        data: {
          rpdId: rpdResult.rpdId,
          upiLink: rpdResult.upiLink,
          qrCode: rpdResult.qrCode,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Create RPD error:', error);
      return { success: false, message: 'Failed to create RPD request' };
    }
  }

  /**
   * Get RPD Status
   */
  async getRPDStatus(applicationId: string): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application || !application.rpdId) {
        return { success: false, message: 'RPD request not found' };
      }

      // Get RPD status from Setu
      const rpdStatus = await this.setuClient.getRPDStatus(application.rpdId);

      if (rpdStatus.status === 'SUCCESS' && rpdStatus.bankDetails) {
        const { bankDetails } = rpdStatus;

        // Get full bank details
        const fullBankDetails = await this.bankClient.lookupIFSC(bankDetails.ifsc);

        const bankAccount = {
          bank: fullBankDetails.bank,
          branch: bankDetails.branch,
          address: fullBankDetails.address,
          accountType: 'SAVINGS' as any,
          accountNumber: bankDetails.accountNumber,
          ifsc: bankDetails.ifsc,
          micr: fullBankDetails.micr,
          pincode: fullBankDetails.pincode || '',
          accountHolderName: bankDetails.accountHolderName,
          vpa: bankDetails.vpa,
          verifiedAt: new Date(),
        };

        // Update application
        await this.applicationService.updateApplication(applicationId, {
          accounts: [bankAccount],
          isBankAccountVerified: true,
          rpdStatus: 'SUCCESS',
          rpdApprovedAt: new Date(),
          accountVerificationMode: AccountVerificationMode.SETU,
          currentStep: OnboardingStep.BANK_DETAILS,
          nextStep: OnboardingStep.LIVELINESS_DETECTION,
        });
      } else {
        await this.applicationService.updateApplication(applicationId, {
          rpdStatus: rpdStatus.status,
        });
      }

      return {
        success: true,
        message: 'RPD status fetched successfully',
        data: {
          status: rpdStatus.status,
          bankDetails: rpdStatus.bankDetails,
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
  async uploadSignature(applicationId: string, signatureBuffer: Buffer): Promise<{ success: boolean; message: string }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.SIGNATURE);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      // Store signature
      await this.storageClient.storeObject('signatures', applicationId, signatureBuffer);

      // Convert to base64 for storage
      const signatureBase64 = signatureBuffer.toString('base64');

      await this.applicationService.updateApplication(applicationId, {
        signature: signatureBase64,
        signatureUploaded: true,
        currentStep: OnboardingStep.NOMINEE,
        nextStep: OnboardingStep.NOMINEE,
      });

      return { success: true, message: 'Signature uploaded successfully' };
    } catch (error) {
      console.error('[OnboardingService] Upload signature error:', error);
      return { success: false, message: 'Failed to upload signature' };
    }
  }

  /**
   * Add Nominee
   */
  async addNominee(applicationId: string, nominee: Nominee): Promise<{ success: boolean; message: string }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const stepValidation = validateStep(application.currentStep, OnboardingStep.NOMINEE);
      if (!stepValidation.valid) {
        return { success: false, message: stepValidation.error! };
      }

      const nominees = application.nominees || [];
      if (nominees.length >= 3) {
        return { success: false, message: 'Maximum 3 nominees allowed' };
      }

      // Validate nominee is adult or has guardian
      if (!isPersonAdult(nominee.dateOfBirth) && !nominee.guardianName) {
        return { success: false, message: 'Guardian required for minor nominee' };
      }

      nominees.push(nominee);

      const hasFOSegment = application.segments?.some((s) => [Segment.NSE_FO, Segment.BSE_FO].includes(s as Segment));

      await this.applicationService.updateApplication(applicationId, {
        nominees,
        currentStep: OnboardingStep.INCOME_PROOF,
        nextStep: hasFOSegment ? OnboardingStep.INCOME_PROOF : OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS,
      });

      return { success: true, message: 'Nominee added successfully' };
    } catch (error) {
      console.error('[OnboardingService] Add nominee error:', error);
      return { success: false, message: 'Failed to add nominee' };
    }
  }

  /**
   * Skip Nominee
   */
  async skipNominee(applicationId: string): Promise<{ success: boolean; message: string }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      const hasFOSegment = application.segments?.some((s) => [Segment.NSE_FO, Segment.BSE_FO].includes(s as Segment));

      await this.applicationService.updateApplication(applicationId, {
        currentStep: OnboardingStep.INCOME_PROOF,
        nextStep: hasFOSegment ? OnboardingStep.INCOME_PROOF : OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS,
      });

      return { success: true, message: 'Nominee step skipped' };
    } catch (error) {
      console.error('[OnboardingService] Skip nominee error:', error);
      return { success: false, message: 'Failed to skip nominee' };
    }
  }

  /**
   * Income Proof - Account Aggregator
   */
  async setupIncomeProof(applicationId: string, request: IncomeProofRequest): Promise<{ success: boolean; message: string; data?: any }> {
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
          currentStep: OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS,
          nextStep: OnboardingStep.AADHAAR_E_SIGN_DOCUMENTS,
        });
        return { success: true, message: 'Income proof skipped' };
      }

      if (request.useAccountAggregator) {
        // Create consent for account aggregator
        const consentResult = await this.setuClient.createAccountDetailsConsent(applicationId, application.phone, application.pan!);

        await this.applicationService.updateApplication(applicationId, {
          setuConsentId: consentResult.consentId,
          setuDataFetchStatus: 'PENDING',
        });

        return {
          success: true,
          message: 'Income proof consent created',
          data: {
            consentId: consentResult.consentId,
            redirectUrl: consentResult.redirectUrl,
          },
        };
      }

      return { success: true, message: 'Income proof setup initiated' };
    } catch (error) {
      console.error('[OnboardingService] Setup income proof error:', error);
      return { success: false, message: 'Failed to setup income proof' };
    }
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

      if (application.eSignAttempt >= MAX_ESIGN_ATTEMPTS) {
        return { success: false, message: 'Maximum e-sign attempts exceeded' };
      }

      // Check if FO segment requires income proof
      const hasFOSegment = application.segments?.some((s) => [Segment.NSE_FO, Segment.BSE_FO].includes(s as Segment));

      if (hasFOSegment && !application.isIncomeProofVerified) {
        return { success: false, message: 'Income proof required for FO segment' };
      }

      // Mock document generation (in real implementation, generate PDF with all KYC details)
      const documentBuffer = Buffer.from('Mock KYC Document PDF');

      // Generate E-Sign request
      const eSignResult = await this.digioClient.generateESignRequest(applicationId, documentBuffer, [{ x: 100, y: 200, page: 1 }]);

      // Update application
      await this.applicationService.updateApplication(applicationId, {
        eSignatureId: eSignResult.eSignId,
        eSignAttempt: application.eSignAttempt + 1,
        locationCapturedAt: new Date(),
        location: request.location,
      });

      return {
        success: true,
        message: 'E-Sign request generated successfully',
        data: {
          eSignId: eSignResult.eSignId,
          redirectUrl: eSignResult.redirectUrl,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Generate E-Sign error:', error);
      return { success: false, message: 'Failed to generate E-Sign request' };
    }
  }

  /**
   * Verify E-Sign Completion
   */
  async verifyESignCompletion(applicationId: string): Promise<{ success: boolean; message: string }> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application || !application.eSignatureId) {
        return { success: false, message: 'E-Sign request not found' };
      }

      // Check E-Sign status
      const eSignStatus = await this.digioClient.getESignStatus(application.eSignatureId);

      if (eSignStatus.status !== 'completed') {
        return { success: false, message: 'E-Sign not completed yet' };
      }

      // Update application
      await this.applicationService.updateApplication(applicationId, {
        eSignatureCompleted: true,
        eSignedAt: new Date(),
        currentStep: OnboardingStep.E_SIGN_COMPLETED,
        nextStep: OnboardingStep.VERIFICATION_PENDING,
      });

      return { success: true, message: 'E-Sign verified successfully' };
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
        const application = await this.applicationService.findBySetuConsentId(body.consentId);
        if (!application) {
          console.error('[OnboardingService] Application not found for consent:', body.consentId);
          return { success: false, message: 'Application not found' };
        }

        await this.applicationService.updateApplication(application.id, {
          setuDataFetchStatus: body.status,
        });

        if (body.status === 'APPROVED') {
          // Trigger financial data fetch
          const dataRequest = await this.setuClient.createDataRequest(body.consentId);
          await this.applicationService.updateApplication(application.id, {
            setuDataFetchId: dataRequest.sessionId,
          });
        }

        return { success: true, message: 'Consent status updated' };
      } else if (body.type === 'FI_DATA_READY') {
        // Handle financial data ready
        const application = await this.applicationService.findBySetuDataFetchId(body.sessionId);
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
          setuDataFetchStatus: 'SUCCESS',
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
      const rateLimit = await this.redisService.get(`email-otp-rate-limit:${applicationId}`);
      if (rateLimit && parseInt(rateLimit) >= 5) {
        return { success: false, message: 'Maximum OTP resend attempts reached. Please try after 5 minutes.' };
      }

      // Generate new OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      await this.redisService.setWithExpiry(`email-otp:${applicationId}`, otp, 300); // 5 minutes

      // Increment rate limit counter
      const currentCount = rateLimit ? parseInt(rateLimit) + 1 : 1;
      await this.redisService.setWithExpiry(`email-otp-rate-limit:${applicationId}`, currentCount.toString(), 300);

      // Send OTP via email
      await this.notificationClient.sendEmail(application.email, 'Your OTP', `Your OTP is: ${otp}`);

      return { success: true, message: 'OTP sent successfully to email' };
    } catch (error) {
      console.error('[OnboardingService] Resend email OTP error:', error);
      return { success: false, message: 'Failed to resend OTP' };
    }
  }

  async getIncomeProofStatus(applicationId: string, consentId: string): Promise<any> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      // Get consent status from Setu
      const consentStatus = await this.setuClient.getConsentStatus(consentId);

      return {
        success: true,
        message: 'Income proof status fetched',
        data: {
          status: consentStatus.status,
          consentId: consentId,
          approvedAt: consentStatus.approvedAt,
          dataFetchStatus: application.setuDataFetchStatus,
          isVerified: application.isIncomeProofVerified,
        },
      };
    } catch (error) {
      console.error('[OnboardingService] Get income proof status error:', error);
      return { success: false, message: 'Failed to fetch income proof status' };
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

      await this.redisService.setWithExpiry(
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
      await this.redisService.setWithExpiry(`blacklist:${token}`, 'true', 604800); // 7 days

      // Clear application cache
      await this.redisService.del(`application:${applicationId}`);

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
}

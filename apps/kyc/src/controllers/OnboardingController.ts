import { OnboardingService } from '../services/OnboardingService';
import { Get, JsonController, Post, Body, HttpCode, Param, Req, UseBefore } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { Inject, Service } from 'typedi';
import { AuthMiddleware } from '../middlewares/AuthMiddleware';
import { CurrentUser, UserPayload } from '../decorators/CurrentUser';
import {
  PANVerificationRequest,
  PersonalDetails,
  BankAccountRequest,
  FullDeclarationRequest,
  WorkflowVerificationRequest,
  EmailRequest,
  EmailVerificationRequest,
  UserResponse,
  DataResponse,
  ErrorResponse,
  RPDCreateResponse,
  RPDStatusResponse,
  IncomeProofAAConsentResponse,
  FinancialDataRequestResponse,
  IncomeProofStatusResponse,
} from '../dto/common.dto';

@Service()
@UseBefore(AuthMiddleware)
@JsonController('/user')
@OpenAPI({ security: [{ BearerAuth: [] }] })
export class OnboardingController {
  @Inject()
  private onboardingService!: OnboardingService;

  @Post('/add-email')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Add email to application',
    description: 'Associate an email address with the user application and send verification OTP',
    tags: ['User Onboarding'],
  })
  @ResponseSchema(UserResponse, { description: 'Email added and OTP sent successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid email' })
  public async addEmail(@CurrentUser() user: UserPayload, @Body() body: EmailRequest): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.addEmail(user.applicationId!, body.email);
  }

  @Post('/verify-email')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Verify email OTP',
    description: 'Verify the OTP sent to the email address',
    tags: ['User Onboarding'],
  })
  @ResponseSchema(UserResponse, { description: 'Email verified successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid OTP or email' })
  public async verifyEmailOTP(
    @CurrentUser() user: UserPayload,
    @Body() body: EmailVerificationRequest
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.verifyEmailOTP(user.applicationId!, body.email, body.otp);
  }

  @Post('/pan-number')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Verify PAN Number',
    description: 'Validates PAN card with official registry, extracts user details, and checks KRA/CKYC status',
    tags: ['User Onboarding', 'PAN Verification'],
  })
  @ResponseSchema(UserResponse, {
    description: 'PAN verified successfully',
  })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid PAN or details mismatch' })
  public async verifyPanNumber(
    @CurrentUser() user: UserPayload,
    @Body() body: PANVerificationRequest
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.verifyPanNumber(user.applicationId!, body.pan, body.dateOfBirth, body.fullName);
  }

  @Post('/pan-proof-upload')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Upload PAN card image',
    description: 'Upload PAN card image for verification',
    tags: ['User Onboarding', 'PAN Verification'],
    requestBody: {
      content: {
        'multipart/form-data': {
          schema: {
            type: 'object',
            properties: {
              pan: {
                type: 'string',
                format: 'binary',
                description: 'PAN card image file',
              },
            },
          },
        },
      },
    },
  })
  @ResponseSchema(DataResponse, { description: 'PAN image uploaded successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid or missing image' })
  public async uploadPanImage(@CurrentUser() user: UserPayload, @Req() request: any): Promise<any> {
    const files = request.files || [];

    if (!files || files.length === 0) {
      return { success: false, message: 'PAN card image is required' };
    }

    const panFile = files.find((f: any) => f.fieldname === 'pan') || files[0];

    if (!panFile) {
      return { success: false, message: 'PAN card image not found' };
    }

    return await this.onboardingService.uploadPanImage(user.applicationId!, panFile.buffer);
  }

  @Post('/confirm-pan')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Confirm PAN details',
    description: 'Confirm PAN verification details and proceed to next step',
    tags: ['User Onboarding', 'PAN Verification'],
  })
  @ResponseSchema(UserResponse, { description: 'PAN details confirmed' })
  public async confirmPanDetails(@CurrentUser() user: UserPayload): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.confirmPanDetails(user.applicationId!);
  }

  @Post('/aadhaar-card')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Verify Aadhaar card',
    description: 'Upload front and back images of Aadhaar card for verification',
    tags: ['User Onboarding', 'Aadhaar Verification'],
    requestBody: {
      content: {
        'multipart/form-data': {
          schema: {
            type: 'object',
            properties: {
              front: {
                type: 'string',
                format: 'binary',
                description: 'Aadhaar front image',
              },
              back: {
                type: 'string',
                format: 'binary',
                description: 'Aadhaar back image',
              },
            },
            required: ['front', 'back'],
          },
        },
      },
    },
  })
  @ResponseSchema(UserResponse, { description: 'Aadhaar verified successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid or missing images' })
  public async verifyAadhaarCard(@CurrentUser() user: UserPayload, @Req() request: any): Promise<UserResponse | ErrorResponse> {
    const files = request.files || [];

    if (!files || files.length < 2) {
      return { success: false, message: 'Both front and back images are required' };
    }

    // Files array will have both files - find them by fieldname
    const front = files.find((f: any) => f.fieldname === 'front');
    const back = files.find((f: any) => f.fieldname === 'back');
    if (!front || !back) {
      return { success: false, message: 'Both front and back images are required with correct field names (front, back)' };
    }

    return await this.onboardingService.verifyAadhaarCard(user.applicationId!, front.buffer, back.buffer);
  }

  @Post('/personal-details')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Update personal details',
    description: 'Update user personal information including gender, marital status, occupation, etc.',
    tags: ['User Onboarding'],
  })
  @ResponseSchema(UserResponse, { description: 'Personal details updated successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid details' })
  public async updatePersonalDetails(
    @CurrentUser() user: UserPayload,
    @Body() body: PersonalDetails
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.updatePersonalDetails(user.applicationId!, body as any);
  }

  @Post('/add-bank-account')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Add bank account',
    description: 'Verify and add bank account for trading settlements',
    tags: ['User Onboarding', 'Bank Verification'],
  })
  @ResponseSchema(UserResponse, { description: 'Bank account verified successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Bank verification failed' })
  public async verifyBankAccount(
    @CurrentUser() user: UserPayload,
    @Body() body: BankAccountRequest
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.verifyBankAccount(user.applicationId!, body);
  }

  @Post('/rpd-verification')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Create RPD request',
    description:
      'Create Rapid Penny Drop (Reverse Penny Drop) verification request. Returns a UPI link for the user to make a ₹1 payment to verify their bank account.',
    tags: ['User Onboarding', 'Bank Verification'],
  })
  @ResponseSchema(RPDCreateResponse, { description: 'RPD request created with UPI payment link' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Failed to create RPD request' })
  public async createRPDRequest(@CurrentUser() user: UserPayload): Promise<RPDCreateResponse | ErrorResponse> {
    return await this.onboardingService.createRPDRequest(user.applicationId!);
  }

  @Get('/rpd-verification')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Get RPD status',
    description:
      'Get current status of Rapid Penny Drop verification. Returns PENDING while waiting for payment, SUCCESS with bank details after successful verification, or FAILURE if verification failed.',
    tags: ['User Onboarding', 'Bank Verification'],
  })
  @ResponseSchema(RPDStatusResponse, { description: 'RPD status and bank details (if verified)' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'RPD request not found' })
  public async getRPDStatus(@CurrentUser() user: UserPayload): Promise<RPDStatusResponse | ErrorResponse> {
    return await this.onboardingService.getRPDStatus(user.applicationId!);
  }

  @Post('/initiate-workflow/:workflow')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Initiate workflow',
    description: 'Initiate a verification workflow (e.g., liveness detection, document verification)',
    tags: ['User Onboarding', 'Workflows'],
    parameters: [
      {
        in: 'path',
        name: 'workflow',
        required: true,
        schema: { type: 'string' },
        description: 'Workflow type',
      },
    ],
  })
  @ResponseSchema(UserResponse, { description: 'Workflow initiated' })
  public async initiateWorkflow(
    @CurrentUser() user: UserPayload,
    @Param('workflow') workflow: string
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.initiateWorkflow(user.applicationId!, workflow as any);
  }

  @Post('/verify-workflow/:workflow')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Verify workflow',
    description: 'Submit workflow verification result',
    tags: ['User Onboarding', 'Workflows'],
    parameters: [
      {
        in: 'path',
        name: 'workflow',
        required: true,
        schema: { type: 'string' },
        description: 'Workflow type',
      },
    ],
  })
  @ResponseSchema(UserResponse, { description: 'Workflow verified' })
  public async verifyWorkflow(
    @CurrentUser() user: UserPayload,
    @Param('workflow') workflow: string,
    @Body() body: WorkflowVerificationRequest
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.verifyWorkflow(user.applicationId!, workflow as any, body.requestId || '');
  }

  @Post('/declaration')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Update declaration',
    description: 'Submit regulatory declaration and compliance information',
    tags: ['User Onboarding'],
  })
  @ResponseSchema(UserResponse, { description: 'Declaration updated successfully' })
  public async updateDeclaration(
    @CurrentUser() user: UserPayload,
    @Body() body: FullDeclarationRequest
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.updateDeclaration(user.applicationId!, body as any);
  }

  /**
   * Signature
   */
  @Post('/add-signature')
  @HttpCode(200)
  public async uploadSignature(@CurrentUser() user: UserPayload, @Req() request: any): Promise<UserResponse | ErrorResponse> {
    const files = request.files || [];

    if (!files || files.length === 0) {
      return { success: false, message: 'Signature image is required' };
    }

    const signatureFile = files.find((f: any) => f.fieldname === 'signature') || files[0];

    if (!signatureFile) {
      return { success: false, message: 'Signature image not found' };
    }

    return await this.onboardingService.uploadSignature(user.applicationId!, signatureFile.buffer);
  }

  /**
   * Nominee
   */
  @Post('/add-nominee')
  @HttpCode(200)
  public async addNominee(
    @CurrentUser() user: UserPayload,
    @Body()
    body: { name: string; relation: string; dateOfBirth: string; percentage: number; guardianName?: string; guardianRelation?: string }
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.addNominee(user.applicationId!, body as any);
  }

  @Post('/skip-nominee')
  @HttpCode(200)
  public async skipNominee(@CurrentUser() user: UserPayload): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.skipNominee(user.applicationId!);
  }

  /**
   * Income Proof
   */
  @Post('/income-proof')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Setup income proof',
    description:
      'Handles three flows:\n' +
      '1. **Skip** – set `skipIncomeProof: true` for non-FO segments.\n' +
      '2. **Account Aggregator** – set `useAccountAggregator: true`; returns a `redirectionUrl` for the user to approve consent in the AA webview.\n' +
      '3. **Document Upload** – attach the PDF buffer via multipart with `documentType` (e.g. ITR, SALARY_SLIP, BANK_STATEMENT).',
    tags: ['User Onboarding', 'Income Proof'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              skipIncomeProof: { type: 'boolean', description: 'Skip income proof (non-FO segments only)' },
              useAccountAggregator: { type: 'boolean', description: 'Use Account Aggregator (AA) flow' },
              documentType: { type: 'string', description: 'Document type for upload flow (e.g. ITR, SALARY_SLIP)' },
            },
          },
        },
      },
    },
  })
  @ResponseSchema(IncomeProofAAConsentResponse, {
    description: 'Income proof setup successful. For AA flow, `data.redirectionUrl` contains the consent URL.',
  })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid request or unsupported flow' })
  public async setupIncomeProof(
    @CurrentUser() user: UserPayload,
    @Body() body: { documentType?: string; skipIncomeProof?: boolean; useAccountAggregator?: boolean }
  ): Promise<IncomeProofAAConsentResponse | ErrorResponse> {
    return await this.onboardingService.setupIncomeProof(user.applicationId!, body);
  }

  /**
   * Income Proof - Request Financial Data (AA flow step 2)
   * Called after the user has approved consent in the AA webview
   */
  @Post('/income-proof/financial-data')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Request AA financial data',
    description:
      'Triggers a Financial Information (FI) data fetch from the Account Aggregator after the user has approved consent in the AA webview. ' +
      'Returns the `sessionId` and `consentStatus` needed to later poll `/income-proof/status`.',
    tags: ['User Onboarding', 'Income Proof'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['numberOfMonths'],
            properties: {
              numberOfMonths: { type: 'number', description: 'Number of months of financial history to request (e.g. 6)' },
            },
          },
        },
      },
    },
  })
  @ResponseSchema(FinancialDataRequestResponse, {
    description: 'FI data request submitted. `data.sessionId` and `data.consentStatus` are returned.',
  })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Consent metadata missing or AA request failed' })
  public async requestFinancialData(
    @CurrentUser() user: UserPayload,
    @Body() body: { numberOfMonths: number }
  ): Promise<FinancialDataRequestResponse | ErrorResponse> {
    return await this.onboardingService.requestFinancialData(user.applicationId!, body.numberOfMonths);
  }

  @Get('/income-proof/status')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Get income proof / FI status',
    description:
      'Polls the HyperVerge AAFIStatus API for the current financial data request status. ' +
      'When `fiRequestStatus` is `READY`, automatically fetches the full financial data via the AAFIData API and returns the accounts. ' +
      'Possible `fiRequestStatus` values: `PENDING`, `READY`, `FAILED`.',
    tags: ['User Onboarding', 'Income Proof'],
  })
  @ResponseSchema(IncomeProofStatusResponse, {
    description:
      'Status fetched. `data.fiRequestStatus` reflects the current state. ' +
      'When READY, `data.accounts` contains the fetched financial account records.',
  })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'No FI request found or AA status fetch failed' })
  public async getIncomeProofStatus(@CurrentUser() user: UserPayload): Promise<IncomeProofStatusResponse | ErrorResponse> {
    return await this.onboardingService.getIncomeProofStatus(user.applicationId!);
  }

  /**
   * E-Sign
   */
  @Post('/e-sign-documents')
  @HttpCode(200)
  public async generateESignRequest(
    @CurrentUser() user: UserPayload,
    @Body() body: { dateOfBirth: string; location: { latitude: number; longitude: number; accuracy: number } }
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.generateESignRequest(user.applicationId!, {
      applicationId: user.applicationId!,
      dateOfBirth: body.dateOfBirth,
      location: body.location,
    });
  }

  @Post('/initiate-verification')
  @HttpCode(200)
  public async verifyESignCompletion(@CurrentUser() user: UserPayload): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.verifyESignCompletion(user.applicationId!);
  }

  /**
   * Application Status
   */
  @Get('/')
  @HttpCode(200)
  public async getCurrentApplication(@CurrentUser() user: UserPayload): Promise<any> {
    return await this.onboardingService.getApplicationStatus(user.applicationId!);
  }

  /**
   * Additional User APIs
   */
  @Post('/resend-email-otp')
  @HttpCode(200)
  public async resendEmailOTP(@CurrentUser() user: UserPayload): Promise<any> {
    return await this.onboardingService.resendEmailOTP(user.applicationId!);
  }

  @Post('/modification/details')
  @HttpCode(200)
  public async requestDetailsModification(@CurrentUser() user: UserPayload, @Body() body: any): Promise<any> {
    return await this.onboardingService.createModificationRequest(user.applicationId!, 'DETAILS', body);
  }

  @Post('/modification/document')
  @HttpCode(200)
  public async requestDocumentModification(@CurrentUser() user: UserPayload, @Req() request: any): Promise<any> {
    const files = request.files || [];
    const body = request.body || {};

    if (!files || files.length === 0) {
      return { success: false, message: 'Document file is required' };
    }

    const documentFile = files.find((f: any) => f.fieldname === 'document') || files[0];

    if (!documentFile) {
      return { success: false, message: 'Document file not found' };
    }

    return await this.onboardingService.createModificationRequest(user.applicationId!, 'DOCUMENT', { ...body, file: documentFile.buffer });
  }

  @Post('/set-previous')
  @HttpCode(200)
  public async setPreviousStep(@CurrentUser() user: UserPayload): Promise<any> {
    return await this.onboardingService.setPreviousStep(user.applicationId!);
  }

  @Post('/logout')
  @HttpCode(200)
  public async logout(@CurrentUser() user: UserPayload): Promise<any> {
    // Note: For logout, we need to pass the actual token to invalidate it
    // This is a special case where we might need to access the raw request
    return await this.onboardingService.logout(user.applicationId!, '');
  }

  @Post('/set-step')
  @HttpCode(200)
  public async setStep(@CurrentUser() user: UserPayload, @Body() body: { currentStep: string; nextStep: string }): Promise<any> {
    // Only allow in non-production environments
    if (process.env.NODE_ENV === 'production') {
      throw new Error('This endpoint is only available in development environments');
    }

    return await this.onboardingService.setStep(user.applicationId!, body.currentStep, body.nextStep);
  }
}

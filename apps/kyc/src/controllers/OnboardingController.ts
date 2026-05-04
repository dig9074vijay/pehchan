import { OnboardingService } from '../services/OnboardingService';
import { Get, JsonController, Post, Body, HttpCode, Param, Req, UseBefore } from 'routing-controllers';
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
} from '../types';

@Service()
@UseBefore(AuthMiddleware)
@JsonController('/user')
export class OnboardingController {
  @Inject()
  private onboardingService!: OnboardingService;

  /**
   * Email Verification
   */
  @Post('/add-email')
  @HttpCode(200)
  public async addEmail(@CurrentUser() user: UserPayload, @Body() body: EmailRequest): Promise<any> {
    return await this.onboardingService.addEmail(user.applicationId!, body.email);
  }

  @Post('/verify-email')
  @HttpCode(200)
  public async verifyEmailOTP(@CurrentUser() user: UserPayload, @Body() body: EmailVerificationRequest): Promise<any> {
    return await this.onboardingService.verifyEmailOTP(user.applicationId!, body.email, body.otp);
  }

  /**
   * PAN Verification Steps
   */
  @Post('/pan-number')
  @HttpCode(200)
  public async verifyPanNumber(@CurrentUser() user: UserPayload, @Body() body: PANVerificationRequest): Promise<any> {
    return await this.onboardingService.verifyPanNumber(user.applicationId!, body.pan, body.dateOfBirth, body.fullName);
  }

  @Post('/pan-proof-upload')
  @HttpCode(200)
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
  public async confirmPanDetails(@CurrentUser() user: UserPayload): Promise<any> {
    return await this.onboardingService.confirmPanDetails(user.applicationId!);
  }

  /**
   * Aadhaar Verification
   */
  @Post('/aadhaar-card')
  @HttpCode(200)
  public async verifyAadhaarCard(@CurrentUser() user: UserPayload, @Req() request: any): Promise<any> {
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

  /**
   * Personal Details
   */
  @Post('/personal-details')
  @HttpCode(200)
  public async updatePersonalDetails(@CurrentUser() user: UserPayload, @Body() body: PersonalDetails): Promise<any> {
    return await this.onboardingService.updatePersonalDetails(user.applicationId!, body as any);
  }

  /**
   * Bank Verification
   */
  @Post('/add-bank-account')
  @HttpCode(200)
  public async verifyBankAccount(@CurrentUser() user: UserPayload, @Body() body: BankAccountRequest): Promise<any> {
    return await this.onboardingService.verifyBankAccount(user.applicationId!, body as any);
  }

  @Post('/rpd-verification')
  @HttpCode(200)
  public async createRPDRequest(@CurrentUser() user: UserPayload): Promise<any> {
    return await this.onboardingService.createRPDRequest(user.applicationId!);
  }

  @Get('/rpd-verification')
  @HttpCode(200)
  public async getRPDStatus(@CurrentUser() user: UserPayload): Promise<any> {
    return await this.onboardingService.getRPDStatus(user.applicationId!);
  }

  /**
   * Workflow Management
   */
  @Post('/initiate-workflow/:workflow')
  @HttpCode(200)
  public async initiateWorkflow(@CurrentUser() user: UserPayload, @Param('workflow') workflow: string): Promise<any> {
    return await this.onboardingService.initiateWorkflow(user.applicationId!, workflow as any);
  }

  @Post('/verify-workflow/:workflow')
  @HttpCode(200)
  public async verifyWorkflow(
    @CurrentUser() user: UserPayload,
    @Param('workflow') workflow: string,
    @Body() body: WorkflowVerificationRequest
  ): Promise<any> {
    return await this.onboardingService.verifyWorkflow(user.applicationId!, workflow as any, body.requestId);
  }

  /**
   * Declaration
   */
  @Post('/declaration')
  @HttpCode(200)
  public async updateDeclaration(@CurrentUser() user: UserPayload, @Body() body: FullDeclarationRequest): Promise<any> {
    return await this.onboardingService.updateDeclaration(user.applicationId!, body as any);
  }

  /**
   * Signature
   */
  @Post('/add-signature')
  @HttpCode(200)
  public async uploadSignature(@CurrentUser() user: UserPayload, @Req() request: any): Promise<any> {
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
  ): Promise<any> {
    return await this.onboardingService.addNominee(user.applicationId!, body as any);
  }

  @Post('/skip-nominee')
  @HttpCode(200)
  public async skipNominee(@CurrentUser() user: UserPayload): Promise<any> {
    return await this.onboardingService.skipNominee(user.applicationId!);
  }

  /**
   * Income Proof
   */
  @Post('/income-proof')
  @HttpCode(200)
  public async setupIncomeProof(
    @CurrentUser() user: UserPayload,
    @Body() body: { documentType?: string; skipIncomeProof?: boolean; useAccountAggregator?: boolean }
  ): Promise<any> {
    return await this.onboardingService.setupIncomeProof(user.applicationId!, body);
  }

  /**
   * Income Proof - Request Financial Data (AA flow step 2)
   * Called after the user has approved consent in the AA webview
   */
  @Post('/income-proof/financial-data')
  @HttpCode(200)
  public async requestFinancialData(@CurrentUser() user: UserPayload, @Body() body: { numberOfMonths: number }): Promise<any> {
    return await this.onboardingService.requestFinancialData(user.applicationId!, body.numberOfMonths);
  }

  /**
   * E-Sign
   */
  @Post('/e-sign-documents')
  @HttpCode(200)
  public async generateESignRequest(
    @CurrentUser() user: UserPayload,
    @Body() body: { dateOfBirth: string; location: { latitude: number; longitude: number; accuracy: number } }
  ): Promise<any> {
    return await this.onboardingService.generateESignRequest(user.applicationId!, {
      applicationId: user.applicationId!,
      dateOfBirth: body.dateOfBirth,
      location: body.location,
    });
  }

  @Post('/initiate-verification')
  @HttpCode(200)
  public async verifyESignCompletion(@CurrentUser() user: UserPayload): Promise<any> {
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

  @Get('/income-proof/:consentId')
  @HttpCode(200)
  public async getIncomeProofStatus(@CurrentUser() user: UserPayload, @Param('consentId') consentId: string): Promise<any> {
    return await this.onboardingService.getIncomeProofStatus(user.applicationId!, consentId);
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

import { OnboardingService } from '../services/OnboardingService';
import { Get, JsonController, Post, Body, HeaderParam, HttpCode, Param, Req } from 'routing-controllers';
import { Inject, Service } from 'typedi';
import JWTUtils from '../../../../packages/jwt-utils/dist/index';

@Service()
@JsonController('/user')
export class OnboardingController {
  @Inject()
  private onboardingService!: OnboardingService;

  private extractApplicationId(token: string): string {
    const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
    const payload = jwtUtils.verifyToken(token);
    return payload.applicationId;
  }

  /**
   * PAN Verification Steps
   */
  @Post('/pan-number')
  @HttpCode(200)
  public async verifyPanNumber(
    @HeaderParam('authorization') token: string,
    @Body() body: { panNumber: string; dateOfBirth: string; fullName?: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.verifyPanNumber(applicationId, {
      panNumber: body.panNumber,
      dateOfBirth: body.dateOfBirth,
      fullName: body.fullName,
    });
  }

  @Post('/pan-proof-upload')
  @HttpCode(200)
  public async uploadPanImage(@HeaderParam('authorization') token: string, @Req() request: any): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    const files = request.files || [];

    if (!files || files.length === 0) {
      return { success: false, message: 'PAN card image is required' };
    }

    const panFile = files.find((f: any) => f.fieldname === 'pan') || files[0];

    if (!panFile) {
      return { success: false, message: 'PAN card image not found' };
    }

    return await this.onboardingService.uploadPanImage(applicationId, panFile.buffer);
  }

  @Post('/confirm-pan')
  @HttpCode(200)
  public async confirmPanDetails(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.confirmPanDetails(applicationId);
  }

  /**
   * Aadhaar Verification
   */
  @Post('/aadhaar-card')
  @HttpCode(200)
  public async verifyAadhaarCard(@HeaderParam('authorization') token: string, @Req() request: any): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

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

    return await this.onboardingService.verifyAadhaarCard(applicationId, front.buffer, back.buffer);
  }

  /**
   * Personal Details
   */
  @Post('/personal-details')
  @HttpCode(200)
  public async updatePersonalDetails(
    @HeaderParam('authorization') token: string,
    @Body()
    body: {
      gender: string;
      maritalStatus: string;
      occupation: string;
      incomeSegment: string;
      tradingExperience: string;
      segments: string[];
      fatherName?: string;
      motherName?: string;
      spouseName?: string;
    }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.updatePersonalDetails(applicationId, body as any);
  }

  /**
   * Bank Verification
   */
  @Post('/add-bank-account')
  @HttpCode(200)
  public async verifyBankAccount(
    @HeaderParam('authorization') token: string,
    @Body()
    body: {
      accountNumber: string;
      ifsc: string;
      accountHolderName: string;
      accountType: string;
    }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.verifyBankAccount(applicationId, body as any);
  }

  @Post('/rpd-verification')
  @HttpCode(200)
  public async createRPDRequest(
    @HeaderParam('authorization') token: string,
    @Body()
    body: {
      accountNumber: string;
      ifsc: string;
      accountHolderName: string;
      accountType: string;
    }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.createRPDRequest(applicationId, body as any);
  }

  @Get('/rpd-verification')
  @HttpCode(200)
  public async getRPDStatus(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.getRPDStatus(applicationId);
  }

  /**
   * Workflow Management
   */
  @Post('/initiate-workflow/:workflow')
  @HttpCode(200)
  public async initiateWorkflow(@HeaderParam('authorization') token: string, @Param('workflow') workflow: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.initiateWorkflow(applicationId, workflow as any);
  }

  @Post('/verify-workflow/:workflow')
  @HttpCode(200)
  public async verifyWorkflow(
    @HeaderParam('authorization') token: string,
    @Param('workflow') workflow: string,
    @Body() body: { requestId: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.verifyWorkflow(applicationId, workflow as any, body.requestId);
  }

  /**
   * Declaration
   */
  @Post('/declaration')
  @HttpCode(200)
  public async updateDeclaration(
    @HeaderParam('authorization') token: string,
    @Body()
    body: {
      politicallyExposed: boolean;
      nri: boolean;
      contractNotePreference: string;
      regulatoryActions: boolean;
      settlementTimeFrame: number;
    }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.updateDeclaration(applicationId, body as any);
  }

  /**
   * Signature
   */
  @Post('/add-signature')
  @HttpCode(200)
  public async uploadSignature(@HeaderParam('authorization') token: string, @Req() request: any): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    const files = request.files || [];

    if (!files || files.length === 0) {
      return { success: false, message: 'Signature image is required' };
    }

    const signatureFile = files.find((f: any) => f.fieldname === 'signature') || files[0];

    if (!signatureFile) {
      return { success: false, message: 'Signature image not found' };
    }

    return await this.onboardingService.uploadSignature(applicationId, signatureFile.buffer);
  }

  /**
   * Nominee
   */
  @Post('/add-nominee')
  @HttpCode(200)
  public async addNominee(
    @HeaderParam('authorization') token: string,
    @Body()
    body: {
      name: string;
      relation: string;
      dateOfBirth: string;
      percentage: number;
      guardianName?: string;
      guardianRelation?: string;
    }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.addNominee(applicationId, body as any);
  }

  @Post('/skip-nominee')
  @HttpCode(200)
  public async skipNominee(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.skipNominee(applicationId);
  }

  /**
   * Income Proof
   */
  @Post('/income-proof')
  @HttpCode(200)
  public async setupIncomeProof(
    @HeaderParam('authorization') token: string,
    @Body()
    body: {
      documentType?: string;
      skipIncomeProof?: boolean;
      useAccountAggregator?: boolean;
    }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.setupIncomeProof(applicationId, body);
  }

  /**
   * E-Sign
   */
  @Post('/e-sign-documents')
  @HttpCode(200)
  public async generateESignRequest(
    @HeaderParam('authorization') token: string,
    @Body()
    body: {
      dateOfBirth: string;
      location: { latitude: number; longitude: number; accuracy: number };
    }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.generateESignRequest(applicationId, {
      applicationId,
      dateOfBirth: body.dateOfBirth,
      location: body.location,
    });
  }

  @Post('/initiate-verification')
  @HttpCode(200)
  public async verifyESignCompletion(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.verifyESignCompletion(applicationId);
  }

  /**
   * Application Status
   */
  @Get('/application/:applicationId')
  @HttpCode(200)
  public async getApplicationStatus(@Param('applicationId') applicationId: string): Promise<any> {
    return await this.onboardingService.getApplicationStatus(applicationId);
  }

  @Get('/')
  @HttpCode(200)
  public async getCurrentApplication(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.getApplicationStatus(applicationId);
  }

  /**
   * Webhooks (No Auth Required)
   */
  @Post('/setu-callback')
  @HttpCode(200)
  public async setuCallback(@Body() body: any): Promise<any> {
    return await this.onboardingService.handleSetuCallback(body);
  }

  @Post('/setu-rpd-callback')
  @HttpCode(200)
  public async setuRPDCallback(@Body() body: any): Promise<any> {
    return await this.onboardingService.handleSetuRPDCallback(body);
  }

  /**
   * Additional User APIs
   */
  @Post('/user/resend-email-otp')
  @HttpCode(200)
  public async resendEmailOTP(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.resendEmailOTP(applicationId);
  }

  @Get('/user/income-proof/:consentId')
  @HttpCode(200)
  public async getIncomeProofStatus(@HeaderParam('authorization') token: string, @Param('consentId') consentId: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.getIncomeProofStatus(applicationId, consentId);
  }

  @Post('/user/modification/details')
  @HttpCode(200)
  public async requestDetailsModification(@HeaderParam('authorization') token: string, @Body() body: any): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.createModificationRequest(applicationId, 'DETAILS', body);
  }

  @Post('/user/modification/document')
  @HttpCode(200)
  public async requestDocumentModification(@HeaderParam('authorization') token: string, @Req() request: any): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    const files = request.files || [];
    const body = request.body || {};

    if (!files || files.length === 0) {
      return { success: false, message: 'Document file is required' };
    }

    const documentFile = files.find((f: any) => f.fieldname === 'document') || files[0];

    if (!documentFile) {
      return { success: false, message: 'Document file not found' };
    }

    return await this.onboardingService.createModificationRequest(applicationId, 'DOCUMENT', { ...body, file: documentFile.buffer });
  }

  @Post('/user/set-previous')
  @HttpCode(200)
  public async setPreviousStep(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.setPreviousStep(applicationId);
  }

  @Post('/logout')
  @HttpCode(200)
  public async logout(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    return await this.onboardingService.logout(applicationId, authToken);
  }

  @Post('/user/set-step')
  @HttpCode(200)
  public async setStep(@HeaderParam('authorization') token: string, @Body() body: { currentStep: string; nextStep: string }): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const applicationId = this.extractApplicationId(authToken);

    // Only allow in non-production environments
    if (process.env.NODE_ENV === 'production') {
      throw new Error('This endpoint is only available in development environments');
    }

    return await this.onboardingService.setStep(applicationId, body.currentStep, body.nextStep);
  }
}

import { Get, JsonController, Post, Patch, Body, HeaderParam, Param, QueryParam, HttpCode, UploadedFile } from 'routing-controllers';
import { Inject, Service } from 'typedi';
import { EmployeeService } from '../services/EmployeeService';
import JWTUtils from '../../../../packages/jwt-utils/dist/index';

@Service()
@JsonController('/onboarding/employee')
export class EmployeeController {
  @Inject()
  private employeeService!: EmployeeService;

  private extractEmployeeId(token: string): string {
    const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
    const payload = jwtUtils.verifyToken(token);
    return payload.employeeId;
  }

  /**
   * Employee Authentication
   */
  @Post('/login')
  @HttpCode(200)
  public async login(@Body() body: { mobile: string }): Promise<any> {
    return await this.employeeService.login(body.mobile);
  }

  @Post('/resend-otp')
  @HttpCode(200)
  public async resendOTP(@Body() body: { mobile: string }): Promise<any> {
    return await this.employeeService.resendOTP(body.mobile);
  }

  @Post('/verify/mobile-otp')
  @HttpCode(200)
  public async verifyMobileOTP(@Body() body: { mobile: string; otp: string }): Promise<any> {
    return await this.employeeService.verifyMobileOTP(body.mobile, body.otp);
  }

  @Post('/logout')
  @HttpCode(200)
  public async logout(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.logout(employeeId, authToken);
  }

  @Get('/details')
  @HttpCode(200)
  public async getEmployeeDetails(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.getEmployeeDetails(employeeId);
  }

  /**
   * Application Management
   */
  @Post('/application/update/:applicationId')
  @HttpCode(200)
  public async updateApplication(
    @HeaderParam('authorization') token: string,
    @Param('applicationId') applicationId: string,
    @Body() body: { action: string; step?: string; reason?: string; comments?: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.updateApplication(employeeId, applicationId, body);
  }

  @Patch('/application/update/:applicationId')
  @HttpCode(200)
  public async patchApplication(
    @HeaderParam('authorization') token: string,
    @Param('applicationId') applicationId: string,
    @Body() body: { updates: any; reason: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.patchApplication(employeeId, applicationId, body);
  }

  @Get('/application/search')
  @HttpCode(200)
  public async searchApplications(
    @HeaderParam('authorization') token: string,
    @QueryParam('query') query?: string,
    @QueryParam('status') status?: string,
    @QueryParam('assignedTo') assignedTo?: string,
    @QueryParam('page') page?: number,
    @QueryParam('limit') limit?: number
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.searchApplications(employeeId, {
      query,
      status,
      assignedTo,
      page: page || 1,
      limit: limit || 20,
    });
  }

  @Get('/application/:applicationId/text')
  @HttpCode(200)
  public async getApplicationText(
    @HeaderParam('authorization') token: string,
    @Param('applicationId') applicationId: string
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.getApplicationText(employeeId, applicationId);
  }

  @Get('/application/:applicationId/document/:name')
  @HttpCode(200)
  public async getApplicationDocument(
    @HeaderParam('authorization') token: string,
    @Param('applicationId') applicationId: string,
    @Param('name') name: string
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.getApplicationDocument(employeeId, applicationId, name);
  }

  @Get('/rpd-details/:applicationId/:rpdId')
  @HttpCode(200)
  public async getRPDDetails(
    @HeaderParam('authorization') token: string,
    @Param('applicationId') applicationId: string,
    @Param('rpdId') rpdId: string
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.getRPDDetails(employeeId, applicationId, rpdId);
  }

  @Post('/process-exchange-approvals/:exchange')
  @HttpCode(200)
  public async processExchangeApprovals(
    @HeaderParam('authorization') token: string,
    @Param('exchange') exchange: string,
    @Body() body: { applicationIds: string[]; segments: string[] }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.processExchangeApprovals(employeeId, exchange, body);
  }

  @Post('/resend-welcome-email')
  @HttpCode(200)
  public async resendWelcomeEmail(
    @HeaderParam('authorization') token: string,
    @Body() body: { applicationId: string; email: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.resendWelcomeEmail(employeeId, body.applicationId, body.email);
  }

  @Patch('/back-step/:applicationId')
  @HttpCode(200)
  public async backStep(
    @HeaderParam('authorization') token: string,
    @Param('applicationId') applicationId: string,
    @Body() body: { targetStep: string; reason: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.backStep(employeeId, applicationId, body);
  }

  @Patch('/update-e-sign-attempt/:applicationId')
  @HttpCode(200)
  public async updateESignAttempt(
    @HeaderParam('authorization') token: string,
    @Param('applicationId') applicationId: string,
    @Body() body: { resetAttempts: boolean; reason: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.updateESignAttempt(employeeId, applicationId, body);
  }

  @Patch('/update-bank-verification-attempt/:applicationId')
  @HttpCode(200)
  public async updateBankVerificationAttempt(
    @HeaderParam('authorization') token: string,
    @Param('applicationId') applicationId: string,
    @Body() body: { resetAttempts: boolean; reason: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.updateBankVerificationAttempt(employeeId, applicationId, body);
  }

  @Patch('/fetch-kra/:applicationId')
  @HttpCode(200)
  public async fetchKRA(@HeaderParam('authorization') token: string, @Param('applicationId') applicationId: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.fetchKRA(employeeId, applicationId);
  }

  @Get('/applications/account-status')
  @HttpCode(200)
  public async getAccountStatus(@HeaderParam('authorization') token: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.getAccountStatus(employeeId);
  }

  @Patch('/update-assignee/:applicationId')
  @HttpCode(200)
  public async updateAssignee(
    @HeaderParam('authorization') token: string,
    @Param('applicationId') applicationId: string,
    @Body() body: { newAssignee: string; reason: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.updateAssignee(employeeId, applicationId, body);
  }

  @Patch('/update-bank-dp-details/:applicationId')
  @HttpCode(200)
  public async updateBankDPDetails(
    @HeaderParam('authorization') token: string,
    @Param('applicationId') applicationId: string,
    @Body() body: any
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.updateBankDPDetails(employeeId, applicationId, body);
  }

  @Patch('/update-bank-dp-addition/:modificationId')
  @HttpCode(200)
  public async updateBankDPAddition(
    @HeaderParam('authorization') token: string,
    @Param('modificationId') modificationId: string,
    @Body() body: { status: string; comments?: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.updateBankDPAddition(employeeId, modificationId, body);
  }

  @Get('/fetch-applications')
  @HttpCode(200)
  public async fetchApplications(
    @HeaderParam('authorization') token: string,
    @QueryParam('startDate') startDate: string,
    @QueryParam('endDate') endDate: string,
    @QueryParam('status') status?: string
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.fetchApplications(employeeId, { startDate, endDate, status });
  }

  /**
   * Back Office Operations
   */
  @Post('/account-closure')
  @HttpCode(200)
  public async accountClosure(
    @HeaderParam('authorization') token: string,
    @Body() body: { applicationId: string; ucc: string; reason: string; closureDate: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.accountClosure(employeeId, body);
  }

  @Post('/generate-dp-files')
  @HttpCode(200)
  public async generateDPFiles(
    @HeaderParam('authorization') token: string,
    @Body() body: { depository: string; applicationIds: string[]; fileType: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.generateDPFiles(employeeId, body);
  }

  @Post('/insert-pregenerated-client-ids')
  @HttpCode(200)
  public async insertPregeneratedClientIds(@HeaderParam('authorization') token: string, @UploadedFile('file') file: any): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.insertPregeneratedClientIds(employeeId, file.buffer);
  }

  @Post('/insert-e-stamps')
  @HttpCode(200)
  public async insertEStamps(
    @HeaderParam('authorization') token: string,
    @Body() body: { stamps: Array<{ stampId: string; value: number; purchaseDate: string; status: string }> }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.insertEStamps(employeeId, body.stamps);
  }

  /**
   * Modification Management
   */
  @Post('/modifications')
  @HttpCode(200)
  public async searchModifications(
    @HeaderParam('authorization') token: string,
    @Body() body: { type?: string; status?: string; assignedTo?: string; page?: number; limit?: number }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.searchModifications(employeeId, body);
  }

  @Get('/modifications/:id')
  @HttpCode(200)
  public async getModificationDetails(@HeaderParam('authorization') token: string, @Param('id') id: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.getModificationDetails(employeeId, id);
  }

  @Post('/modifications/:id')
  @HttpCode(200)
  public async processModification(
    @HeaderParam('authorization') token: string,
    @Param('id') id: string,
    @Body() body: { action: string; comments?: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.processModification(employeeId, id, body);
  }

  @Get('/modifications/document/:id')
  @HttpCode(200)
  public async getModificationDocument(@HeaderParam('authorization') token: string, @Param('id') id: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const employeeId = this.extractEmployeeId(authToken);
    return await this.employeeService.getModificationDocument(employeeId, id);
  }
}

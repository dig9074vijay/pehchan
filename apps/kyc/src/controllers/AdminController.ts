import { Post, Patch, Delete, JsonController, Body, HeaderParam, Param, HttpCode, UploadedFile } from 'routing-controllers';
import { Inject, Service } from 'typedi';
import { AdminService } from '../services/AdminService';
import JWTUtils from '../../../../packages/jwt-utils/dist/index';

@Service()
@JsonController('/onboarding/admin')
export class AdminController {
  @Inject()
  private adminService!: AdminService;

  private extractEmployeeId(token: string): string {
    const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
    const payload = jwtUtils.verifyToken(token);
    return payload.employeeId;
  }

  /**
   * POST /onboarding/admin/create-employee
   * Create new employee account
   */
  @Post('/create-employee')
  @HttpCode(200)
  public async createEmployee(
    @HeaderParam('authorization') token: string,
    @Body() body: { name: string; phone: string; email: string; roles: string[]; designation: string }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const adminId = this.extractEmployeeId(authToken);

    return await this.adminService.createEmployee(adminId, body);
  }

  /**
   * PATCH /onboarding/admin/update-employee/:id
   * Update employee details
   */
  @Patch('/update-employee/:id')
  @HttpCode(200)
  public async updateEmployee(
    @HeaderParam('authorization') token: string,
    @Param('id') employeeId: string,
    @Body() body: { name?: string; phone?: string; email?: string; roles?: string[]; designation?: string; active?: boolean }
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const adminId = this.extractEmployeeId(authToken);

    return await this.adminService.updateEmployee(adminId, employeeId, body);
  }

  /**
   * PATCH /onboarding/admin/update-employee-signature/:id
   * Upload employee signature
   */
  @Patch('/update-employee-signature/:id')
  @HttpCode(200)
  public async updateEmployeeSignature(
    @HeaderParam('authorization') token: string,
    @Param('id') employeeId: string,
    @UploadedFile('signature') file: any
  ): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const adminId = this.extractEmployeeId(authToken);

    return await this.adminService.updateEmployeeSignature(adminId, employeeId, file.buffer);
  }

  /**
   * DELETE /onboarding/admin/delete-employee/:id
   * Deactivate employee
   */
  @Delete('/delete-employee/:id')
  @HttpCode(200)
  public async deleteEmployee(@HeaderParam('authorization') token: string, @Param('id') employeeId: string): Promise<any> {
    const authToken = token?.replace('Bearer ', '') || '';
    const adminId = this.extractEmployeeId(authToken);

    return await this.adminService.deleteEmployee(adminId, employeeId);
  }
}

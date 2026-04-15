import { Inject, Service } from 'typedi';
import { RedisService } from './RedisService';
import { StorageClient } from '../client/StorageClient';
import { NotificationClient } from '../client/NotificationClient';
import { EmployeeRepository } from '../repository/EmployeeRepository';

@Service()
export class AdminService {
  @Inject()
  private redisService!: RedisService;

  @Inject()
  private storageClient!: StorageClient;

  @Inject()
  private notificationClient!: NotificationClient;

  @Inject()
  private employeeRepository!: EmployeeRepository;

  async createEmployee(_adminId: string, body: any): Promise<any> {
    try {
      const employee = await this.employeeRepository.create({
        name: body.name,
        mobile: body.phone,
        email: body.email,
        roles: body.roles,
        designation: body.designation,
        active: true,
      });

      // Cache employee
      await this.redisService.setWithExpiry(`employee:${employee.id}`, JSON.stringify(employee), 2592000); // 30 days

      // Send welcome email
      await this.notificationClient.sendEmail(
        body.email,
        'Welcome to KYC Team',
        `Your account has been created. Employee ID: ${employee.id}`
      );

      return {
        success: true,
        message: 'Employee created successfully',
        data: {
          id: employee.id,
          name: employee.name,
          email: employee.email,
          roles: employee.roles,
        },
      };
    } catch (error) {
      console.error('[AdminService] Create employee error:', error);
      return { success: false, message: 'Failed to create employee' };
    }
  }

  async updateEmployee(_adminId: string, employeeId: string, body: any): Promise<any> {
    try {
      const employee = await this.employeeRepository.findById(employeeId);

      if (!employee) {
        return { success: false, message: 'Employee not found' };
      }

      const updatedEmployee = await this.employeeRepository.update(employeeId, body);

      if (!updatedEmployee) {
        return { success: false, message: 'Failed to update employee' };
      }

      await this.redisService.setWithExpiry(`employee:${employeeId}`, JSON.stringify(updatedEmployee), 2592000);

      return {
        success: true,
        message: 'Employee updated successfully',
        data: updatedEmployee,
      };
    } catch (error) {
      console.error('[AdminService] Update employee error:', error);
      return { success: false, message: 'Failed to update employee' };
    }
  }

  async updateEmployeeSignature(_adminId: string, employeeId: string, signatureBuffer: Buffer): Promise<any> {
    try {
      const employee = await this.employeeRepository.findById(employeeId);

      if (!employee) {
        return { success: false, message: 'Employee not found' };
      }

      // Upload signature to S3
      const signaturePath = `employee-signatures/${employeeId}/signature.png`;
      const signatureUrl = await this.storageClient.uploadDocument(signaturePath, signatureBuffer);

      const updatedEmployee = await this.employeeRepository.update(employeeId, { signature: signatureUrl });

      if (!updatedEmployee) {
        return { success: false, message: 'Failed to update employee signature' };
      }

      await this.redisService.setWithExpiry(`employee:${employeeId}`, JSON.stringify(updatedEmployee), 2592000);

      return {
        success: true,
        message: 'Employee signature updated successfully',
        data: { signatureUrl },
      };
    } catch (error) {
      console.error('[AdminService] Update employee signature error:', error);
      return { success: false, message: 'Failed to update employee signature' };
    }
  }

  async deleteEmployee(_adminId: string, employeeId: string): Promise<any> {
    try {
      const employee = await this.employeeRepository.findById(employeeId);

      if (!employee) {
        return { success: false, message: 'Employee not found' };
      }

      // Soft delete
      const updatedEmployee = await this.employeeRepository.update(employeeId, { active: false });

      if (!updatedEmployee) {
        return { success: false, message: 'Failed to deactivate employee' };
      }

      await this.redisService.setWithExpiry(`employee:${employeeId}`, JSON.stringify(updatedEmployee), 2592000);

      console.log('[AdminService] Employee deactivated:', employeeId);

      return {
        success: true,
        message: 'Employee deactivated successfully',
      };
    } catch (error) {
      console.error('[AdminService] Delete employee error:', error);
      return { success: false, message: 'Failed to deactivate employee' };
    }
  }
}

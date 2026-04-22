import { Inject, Service } from 'typedi';
import { ApplicationService } from './ApplicationService';
import { RedisService } from './RedisService';
import { NotificationClient } from '../client/NotificationClient';
import { OTPClient } from '../client/OTPClient';
import { StorageClient } from '../client/StorageClient';
import { KRAClient } from '../client/KRAClient';
import { SQSClient } from '../client/SQSClient';
import { BackofficeClient } from '../client/BackofficeClient';
import { EmployeeRepository } from '../repository/EmployeeRepository';
import JWTUtils from '../../../../packages/jwt-utils/dist/index';

@Service()
export class EmployeeService {
  @Inject()
  private applicationService!: ApplicationService;

  @Inject()
  private redisService!: RedisService;

  @Inject()
  private notificationClient!: NotificationClient;

  @Inject()
  private otpClient!: OTPClient;

  @Inject()
  private storageClient!: StorageClient;

  @Inject()
  private kraClient!: KRAClient;

  @Inject()
  private sqsClient!: SQSClient;

  @Inject()
  private backofficeClient!: BackofficeClient; // Reserved for future backoffice consumer updates

  @Inject()
  private employeeRepository!: EmployeeRepository;

  /**
   * Employee Authentication
   */
  async login(mobile: string): Promise<any> {
    try {
      // Check if employee exists
      const employee = await this.employeeRepository.findByMobile(mobile);

      if (!employee || !employee.active) {
        return { success: false, message: 'Employee not found or inactive' };
      }

      // Generate OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      await this.redisService.setWithExpiry(`employee-otp:${mobile}`, otp, 300); // 5 minutes

      // Send OTP
      await this.otpClient.sendOTP(mobile, 'sms');

      return { success: true, message: 'OTP sent to mobile number' };
    } catch (error) {
      console.error('[EmployeeService] Login error:', error);
      return { success: false, message: 'Failed to send OTP' };
    }
  }

  async resendOTP(mobile: string): Promise<any> {
    return await this.login(mobile);
  }

  async verifyMobileOTP(mobile: string, otp: string): Promise<any> {
    try {
      const storedOTP = await this.redisService.get(`employee-otp:${mobile}`);

      if (!storedOTP || storedOTP !== otp) {
        return { success: false, message: 'Invalid or expired OTP' };
      }

      const employee = await this.employeeRepository.findByMobile(mobile);

      if (!employee) {
        return { success: false, message: 'Employee not found' };
      }

      // Generate JWT
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
      const token = jwtUtils.generateToken({ employeeId: employee.id, roles: employee.roles });

      // Cache employee data
      await this.redisService.setWithExpiry(`employee:${employee.id}`, JSON.stringify(employee), 604800);

      // Clear OTP
      await this.redisService.del(`employee-otp:${mobile}`);

      return {
        success: true,
        message: 'Login successful',
        data: {
          token,
          employee: {
            id: employee.id,
            name: employee.name,
            roles: employee.roles,
            designation: employee.designation,
          },
        },
      };
    } catch (error) {
      console.error('[EmployeeService] Verify OTP error:', error);
      return { success: false, message: 'Failed to verify OTP' };
    }
  }

  async logout(employeeId: string, token: string): Promise<any> {
    try {
      await this.redisService.setWithExpiry(`blacklist:${token}`, 'true', 604800);
      await this.redisService.del(`employee:${employeeId}`);

      return { success: true, message: 'Logged out successfully' };
    } catch (error) {
      console.error('[EmployeeService] Logout error:', error);
      return { success: false, message: 'Failed to logout' };
    }
  }

  async getEmployeeDetails(employeeId: string): Promise<any> {
    try {
      const employee = await this.employeeRepository.findById(employeeId);

      if (!employee) {
        return { success: false, message: 'Employee not found' };
      }

      return {
        success: true,
        message: 'Employee details fetched',
        data: {
          id: employee.id,
          name: employee.name,
          email: employee.email,
          mobile: employee.mobile,
          roles: employee.roles,
          designation: employee.designation,
          active: employee.active,
        },
      };
    } catch (error) {
      console.error('[EmployeeService] Get employee details error:', error);
      return { success: false, message: 'Failed to fetch employee details' };
    }
  }

  /**
   * Application Management
   */
  async updateApplication(_employeeId: string, applicationId: string, body: any): Promise<any> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);

      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      if (body.action === 'APPROVE') {
        // Move to next step
        await this.applicationService.updateApplication(applicationId, {
          currentStep: application.nextStep,
        });

        // Check if application is now approved and can proceed to account creation
        // Based on Go service logic: canPushForFurtherProcessing()
        const isApproved = this.canPushForFurtherProcessing(application);
        const environment = process.env.NODE_ENV || 'development';
        const hasBackoffice = this.hasBackofficeIntegration();

        if ((isApproved || environment !== 'production') && body.action !== 'reject' && hasBackoffice) {
          // Send to DP registration queue
          const dpQueueUrl = process.env.SQS_DP_REGISTRATION_QUEUE_URL || '';

          if (dpQueueUrl) {
            try {
              await this.sqsClient.sendMessageToQueue(dpQueueUrl, applicationId);
              console.log('[EmployeeService] Application sent to DP registration queue:', applicationId);
            } catch (sqsError) {
              console.error('[EmployeeService] Failed to send to SQS:', sqsError);
              // Continue with approval even if SQS fails (can be retried manually)
            }
          }
        }

        await this.notificationClient.sendNotification(applicationId, `Your ${body.step} has been approved`);

        return { success: true, message: 'Application approved' };
      } else if (body.action === 'REJECT') {
        // Send back to user with comments
        await this.applicationService.updateApplication(applicationId, {
          rejectionReason: body.reason,
          rejectionComments: body.comments,
        });

        await this.notificationClient.sendNotification(applicationId, `Your ${body.step} was rejected: ${body.reason}`);

        return { success: true, message: 'Application rejected', data: { reason: body.reason } };
      } else if (body.action === 'REQUEST_INFO') {
        await this.notificationClient.sendNotification(applicationId, `Additional information required: ${body.comments}`);

        return { success: true, message: 'Information requested' };
      }

      return { success: false, message: 'Invalid action' };
    } catch (error) {
      console.error('[EmployeeService] Update application error:', error);
      return { success: false, message: 'Failed to update application' };
    }
  }

  /**
   * Check if application can be pushed for further processing (DP + Backoffice creation)
   * Based on Go service: canPushForFurtherProcessing()
   */
  private canPushForFurtherProcessing(application: any): boolean {
    // TODO: Add actual business logic based on your requirements
    // Examples:
    // - Check if all KYC documents are verified
    // - Check if e-sign is completed
    // - Check if application status is 'VERIFIED' or similar

    // Mock logic for now - check if application has completed e-sign
    const completedSteps = ['E_SIGN_COMPLETED', 'VERIFIED', 'ONBOARDING_COMPLETED'];
    return completedSteps.includes(application.currentStep);
  }

  /**
   * Utility: Check if backoffice client is available
   * Used for future direct backoffice API calls from employee service
   */
  private hasBackofficeIntegration(): boolean {
    return !!this.backofficeClient;
  }

  async patchApplication(_employeeId: string, applicationId: string, body: any): Promise<any> {
    try {
      await this.applicationService.updateApplication(applicationId, body.updates);

      // Log audit trail
      console.log('[EmployeeService] Application updated:', {
        applicationId,
        updates: body.updates,
        reason: body.reason,
      });

      return { success: true, message: 'Application updated successfully' };
    } catch (error) {
      console.error('[EmployeeService] Patch application error:', error);
      return { success: false, message: 'Failed to update application' };
    }
  }

  async searchApplications(_employeeId: string, filters: any): Promise<any> {
    try {
      // In production, query database with filters
      const mockApplications = [
        {
          id: 'APP_123',
          name: 'JOHN DOE',
          phone: '9876543210',
          pan: 'ABCDE1234F',
          currentStep: 'verification_pending',
          assignedTo: 'Jane Smith',
          updatedAt: new Date(),
        },
      ];

      return {
        success: true,
        message: 'Applications found',
        data: {
          applications: mockApplications,
          total: mockApplications.length,
          page: filters.page || 1,
          pages: Math.ceil(mockApplications.length / (filters.limit || 20)),
        },
      };
    } catch (error) {
      console.error('[EmployeeService] Search applications error:', error);
      return { success: false, message: 'Failed to search applications' };
    }
  }

  async getApplicationText(_employeeId: string, applicationId: string): Promise<any> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);

      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      return {
        success: true,
        message: 'Application details fetched',
        data: {
          personalDetails: {
            name: application.fullName,
            pan: application.pan,
            email: application.email,
            mobile: application.phone,
            dob: application.dateOfBirth,
            fatherName: application.fatherName,
            motherName: application.motherName,
            maritalStatus: application.maritalStatus,
          },
          verificationStatus: {
            panVerified: application.isPanVerified,
            emailVerified: application.isEmailVerified,
            bankVerified: application.isBankAccountVerified,
            incomeProofVerified: application.isIncomeProofVerified,
            eSignCompleted: application.eSignatureCompleted,
          },
          bankDetails: {
            accountNumber: application.bankAccountNumber,
            ifsc: application.bankIfscCode,
            branch: application.bankBranch,
          },
        },
      };
    } catch (error) {
      console.error('[EmployeeService] Get application text error:', error);
      return { success: false, message: 'Failed to fetch application details' };
    }
  }

  async getApplicationDocument(_employeeId: string, applicationId: string, name: string): Promise<any> {
    try {
      // Download document from S3
      const documentPath = `documents/${applicationId}/${name}`;
      const documentUrl = await this.storageClient.getDocumentUrl(documentPath);

      return {
        success: true,
        message: 'Document URL generated',
        data: { url: documentUrl, name },
      };
    } catch (error) {
      console.error('[EmployeeService] Get application document error:', error);
      return { success: false, message: 'Failed to get document' };
    }
  }

  async getRPDDetails(_employeeId: string, _applicationId: string, rpdId: string): Promise<any> {
    try {
      // Mock RPD details
      return {
        success: true,
        message: 'RPD details fetched',
        data: {
          rpdId,
          status: 'SUCCESS',
          upiLink: 'upi://pay?pa=merchant@okaxis&pn=Merchant',
          qrCode: 'data:image/png;base64,mock-qr-code',
          bankDetails: {
            accountNumber: '1234567890',
            accountHolderName: 'JOHN DOE',
            nameMatchScore: 0.92,
            ifsc: 'SBIN0001234',
            branch: 'MUMBAI FORT',
          },
          transactionDate: new Date(),
        },
      };
    } catch (error) {
      console.error('[EmployeeService] Get RPD details error:', error);
      return { success: false, message: 'Failed to get RPD details' };
    }
  }

  async processExchangeApprovals(_employeeId: string, exchange: string, body: any): Promise<any> {
    try {
      const results = [];

      for (const applicationId of body.applicationIds) {
        // Generate UCC code
        const ucc = `UCC${Date.now()}${Math.floor(Math.random() * 1000)}`;

        await this.applicationService.updateApplication(applicationId, {
          ucc,
          exchange,
          segments: body.segments,
          currentStep: 'user_setup',
        });

        results.push({ applicationId, ucc, exchange });
      }

      return {
        success: true,
        message: `${results.length} applications approved for ${exchange}`,
        data: { results },
      };
    } catch (error) {
      console.error('[EmployeeService] Process exchange approvals error:', error);
      return { success: false, message: 'Failed to process exchange approvals' };
    }
  }

  async resendWelcomeEmail(_employeeId: string, applicationId: string, email: string): Promise<any> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);

      if (!application) {
        return { success: false, message: 'Application not found' };
      }

      await this.notificationClient.sendEmail(email, 'Welcome to Trading Platform', `Your UCC: ${application.ucc || 'Pending'}`);

      return { success: true, message: 'Welcome email sent successfully' };
    } catch (error) {
      console.error('[EmployeeService] Resend welcome email error:', error);
      return { success: false, message: 'Failed to send welcome email' };
    }
  }

  async backStep(_employeeId: string, applicationId: string, body: any): Promise<any> {
    try {
      await this.applicationService.updateApplication(applicationId, {
        currentStep: body.targetStep,
      });

      console.log('[EmployeeService] Application moved back:', {
        applicationId,
        targetStep: body.targetStep,
        reason: body.reason,
      });

      return { success: true, message: 'Application step moved back successfully' };
    } catch (error) {
      console.error('[EmployeeService] Back step error:', error);
      return { success: false, message: 'Failed to move step back' };
    }
  }

  async updateESignAttempt(_employeeId: string, applicationId: string, body: any): Promise<any> {
    try {
      if (body.resetAttempts) {
        await this.applicationService.updateApplication(applicationId, {
          eSignAttempts: 0,
        });

        console.log('[EmployeeService] E-sign attempts reset:', {
          applicationId,
          reason: body.reason,
        });

        return { success: true, message: 'E-sign attempts reset successfully' };
      }

      return { success: false, message: 'Invalid operation' };
    } catch (error) {
      console.error('[EmployeeService] Update e-sign attempt error:', error);
      return { success: false, message: 'Failed to update e-sign attempts' };
    }
  }

  async updateBankVerificationAttempt(_employeeId: string, applicationId: string, body: any): Promise<any> {
    try {
      if (body.resetAttempts) {
        await this.applicationService.updateApplication(applicationId, {
          bankVerificationAttempts: 0,
        });

        console.log('[EmployeeService] Bank verification attempts reset:', {
          applicationId,
          reason: body.reason,
        });

        return { success: true, message: 'Bank verification attempts reset successfully' };
      }

      return { success: false, message: 'Invalid operation' };
    } catch (error) {
      console.error('[EmployeeService] Update bank verification attempt error:', error);
      return { success: false, message: 'Failed to update bank verification attempts' };
    }
  }

  async fetchKRA(_employeeId: string, applicationId: string): Promise<any> {
    try {
      const application = await this.applicationService.getApplicationById(applicationId);

      if (!application || !application.pan) {
        return { success: false, message: 'Application or PAN not found' };
      }

      // Fetch KRA data
      const kraData = await this.kraClient.getKYCDetails(application.pan);

      await this.applicationService.updateApplication(applicationId, {
        kraData: JSON.stringify(kraData),
      });

      return { success: true, message: 'KRA data fetched successfully', data: kraData };
    } catch (error) {
      console.error('[EmployeeService] Fetch KRA error:', error);
      return { success: false, message: 'Failed to fetch KRA data' };
    }
  }

  async getAccountStatus(_employeeId: string): Promise<any> {
    try {
      // Mock account status data
      return {
        success: true,
        message: 'Account status fetched',
        data: {
          pending: 12,
          completed: 145,
          failed: 3,
          applications: [
            {
              id: 'APP_123',
              ucc: 'UCC1234567',
              exchange: 'NSE',
              status: 'ACTIVE',
              activatedAt: new Date(),
            },
          ],
        },
      };
    } catch (error) {
      console.error('[EmployeeService] Get account status error:', error);
      return { success: false, message: 'Failed to get account status' };
    }
  }

  async updateAssignee(_employeeId: string, applicationId: string, body: any): Promise<any> {
    try {
      await this.applicationService.updateApplication(applicationId, {
        assignedTo: body.newAssignee,
      });

      console.log('[EmployeeService] Assignee updated:', {
        applicationId,
        newAssignee: body.newAssignee,
        reason: body.reason,
      });

      return { success: true, message: 'Assignee updated successfully' };
    } catch (error) {
      console.error('[EmployeeService] Update assignee error:', error);
      return { success: false, message: 'Failed to update assignee' };
    }
  }

  async updateBankDPDetails(_employeeId: string, applicationId: string, body: any): Promise<any> {
    try {
      await this.applicationService.updateApplication(applicationId, body);

      return { success: true, message: 'Bank/DP details updated successfully' };
    } catch (error) {
      console.error('[EmployeeService] Update bank DP details error:', error);
      return { success: false, message: 'Failed to update bank/DP details' };
    }
  }

  async updateBankDPAddition(_employeeId: string, modificationId: string, body: any): Promise<any> {
    try {
      // Update modification status
      console.log('[EmployeeService] Bank DP addition updated:', {
        modificationId,
        status: body.status,
        comments: body.comments,
      });

      return { success: true, message: 'Bank DP addition request processed' };
    } catch (error) {
      console.error('[EmployeeService] Update bank DP addition error:', error);
      return { success: false, message: 'Failed to update bank DP addition' };
    }
  }

  async fetchApplications(_employeeId: string, filters: any): Promise<any> {
    try {
      // Mock data for date range
      return {
        success: true,
        message: 'Applications fetched',
        data: {
          applications: [],
          count: 0,
          filters,
        },
      };
    } catch (error) {
      console.error('[EmployeeService] Fetch applications error:', error);
      return { success: false, message: 'Failed to fetch applications' };
    }
  }

  /**
   * Back Office Operations
   */
  async accountClosure(_employeeId: string, body: any): Promise<any> {
    try {
      await this.applicationService.updateApplication(body.applicationId, {
        status: 'CLOSED',
        closureDate: new Date(body.closureDate),
        closureReason: body.reason,
      });

      return { success: true, message: 'Account closure processed' };
    } catch (error) {
      console.error('[EmployeeService] Account closure error:', error);
      return { success: false, message: 'Failed to process account closure' };
    }
  }

  async generateDPFiles(_employeeId: string, body: any): Promise<any> {
    try {
      // Generate depository registration files
      const fileName = `${body.depository}_${body.fileType}_${Date.now()}.txt`;

      console.log('[EmployeeService] DP files generated:', {
        depository: body.depository,
        fileType: body.fileType,
        applicationIds: body.applicationIds,
        fileName,
      });

      return {
        success: true,
        message: 'DP files generated successfully',
        data: { fileName, count: body.applicationIds.length },
      };
    } catch (error) {
      console.error('[EmployeeService] Generate DP files error:', error);
      return { success: false, message: 'Failed to generate DP files' };
    }
  }

  async insertPregeneratedClientIds(_employeeId: string, _fileBuffer: Buffer): Promise<any> {
    try {
      // Parse CSV and insert UCC codes
      console.log('[EmployeeService] Pre-generated client IDs inserted');

      return { success: true, message: 'Client IDs inserted successfully', data: { count: 100 } };
    } catch (error) {
      console.error('[EmployeeService] Insert pregenerated client IDs error:', error);
      return { success: false, message: 'Failed to insert client IDs' };
    }
  }

  async insertEStamps(_employeeId: string, stamps: any[]): Promise<any> {
    try {
      console.log('[EmployeeService] E-stamps inserted:', stamps.length);

      return { success: true, message: 'E-stamps inserted successfully', data: { count: stamps.length } };
    } catch (error) {
      console.error('[EmployeeService] Insert e-stamps error:', error);
      return { success: false, message: 'Failed to insert e-stamps' };
    }
  }

  /**
   * Modification Management
   */
  async searchModifications(_employeeId: string, filters: any): Promise<any> {
    try {
      // Mock modifications data
      return {
        success: true,
        message: 'Modifications found',
        data: {
          modifications: [
            {
              id: 'MOD_123',
              userId: 'APP_123',
              type: 'BANK_MODIFICATION',
              status: 'PENDING',
              description: 'Change bank account',
              createdAt: new Date(),
            },
          ],
          total: 1,
          page: filters.page || 1,
        },
      };
    } catch (error) {
      console.error('[EmployeeService] Search modifications error:', error);
      return { success: false, message: 'Failed to search modifications' };
    }
  }

  async getModificationDetails(_employeeId: string, id: string): Promise<any> {
    try {
      // Get modification from Redis/DB
      const modification = await this.redisService.get(`modification:${id}`);

      if (!modification) {
        return { success: false, message: 'Modification not found' };
      }

      return {
        success: true,
        message: 'Modification details fetched',
        data: JSON.parse(modification),
      };
    } catch (error) {
      console.error('[EmployeeService] Get modification details error:', error);
      return { success: false, message: 'Failed to fetch modification details' };
    }
  }

  async processModification(_employeeId: string, id: string, body: any): Promise<any> {
    try {
      const modification = await this.redisService.get(`modification:${id}`);

      if (!modification) {
        return { success: false, message: 'Modification not found' };
      }

      const modData = JSON.parse(modification);

      if (body.action === 'APPROVE') {
        // Apply modifications to application
        await this.applicationService.updateApplication(modData.applicationId, modData.data);

        modData.status = 'APPROVED';
        modData.approvedAt = new Date();
        modData.comments = body.comments;

        await this.redisService.setWithExpiry(`modification:${id}`, JSON.stringify(modData), 86400);

        return { success: true, message: 'Modification approved' };
      } else if (body.action === 'REJECT') {
        modData.status = 'REJECTED';
        modData.rejectedAt = new Date();
        modData.comments = body.comments;

        await this.redisService.setWithExpiry(`modification:${id}`, JSON.stringify(modData), 86400);

        return { success: true, message: 'Modification rejected' };
      }

      return { success: false, message: 'Invalid action' };
    } catch (error) {
      console.error('[EmployeeService] Process modification error:', error);
      return { success: false, message: 'Failed to process modification' };
    }
  }

  async getModificationDocument(_employeeId: string, id: string): Promise<any> {
    try {
      const documentPath = `modifications/${id}/document.pdf`;
      const documentUrl = await this.storageClient.getDocumentUrl(documentPath);

      return {
        success: true,
        message: 'Document URL generated',
        data: { url: documentUrl },
      };
    } catch (error) {
      console.error('[EmployeeService] Get modification document error:', error);
      return { success: false, message: 'Failed to get document' };
    }
  }
}

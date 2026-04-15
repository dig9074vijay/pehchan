import JWTUtils from '../../../../packages/jwt-utils/dist/index';
import { Inject, Service } from 'typedi';
import { RateLimitError } from '../classes/RateLimitError';
import { ApplicationService } from './ApplicationService';
import { RedisService } from './RedisService';
import {
  validateEmail,
  isEmailDomainAllowed,
  validatePanNumber,
  isPersonAdult,
  parseDOB,
  maskPanNumber,
  getCategoryFromPAN,
} from '../utils/helpers';
import { LOGIN_FLOW, ONBOARDING_STEP, OTP_CHANNELS, SIGNUP_FLOW, PAN_VERIFICATION_MODE } from '../constants/AppConstants';
import { OTPClient } from '../client/OTPClient';

interface LoginCredentials {
  mobile?: string;
}

interface LoginResponse {
  success?: boolean;
  token?: string;
  applicationId?: string;
  message?: string;
  requiresOTP?: boolean;
}

@Service()
export class KYCService {
  @Inject()
  private applicationService!: ApplicationService;

  @Inject()
  private redisService!: RedisService;

  @Inject()
  private otpClient!: OTPClient;

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      const { mobile } = credentials;

      // Validate input
      if (!mobile) {
        return {
          success: false,
          message: 'Mobile number is required',
        };
      }

      let shouldCreateNewApplication = false;

      const application = await this.applicationService.getApplicationByPhone(mobile);

      if (!application) {
        console.log('No application found for mobile:', mobile);
        shouldCreateNewApplication = true;
      }

      if (shouldCreateNewApplication) {
        const flowContext = { flow: SIGNUP_FLOW };
        await this.redisService.setWithExpiry(`flow_context:${mobile}`, JSON.stringify(flowContext), 300); // Store flow context for 5 minutes
      } else {
        const id = application!.id;
        const flowContext = { id, flow: LOGIN_FLOW };
        await this.redisService.setWithExpiry(`flow_context:${mobile}`, JSON.stringify(flowContext), 300); // Store flow context for 5 minutes
      }

      // Send OTP to user's phone
      const otpResult = await this.otpClient.sendOTP(mobile, OTP_CHANNELS.SMS);

      if (!otpResult.success) {
        return {
          success: false,
          message: 'Failed to send OTP',
        };
      }

      // Store OTP requestId mapped to mobile for verification
      await this.redisService.setWithExpiry(`otp_request:${mobile}`, otpResult.requestId, 300);

      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });
      const token = jwtUtils.generateToken({ mobile }, { expiresIn: '5m' }); // Generate a temporary token for OTP verification
      return {
        token,
        message: `OTP sent to ${mobile}`,
      };
    } catch (error) {
      console.error('Login error:', error);

      // Handle rate limit errors specifically
      if (error instanceof RateLimitError) {
        return {
          success: false,
          message: error.message,
        };
      }

      return {
        success: false,
        message: 'An error occurred during login',
      };
    }
  }
  async resendMobileOTP(token: string): Promise<{ success: boolean; message: string; token?: string }> {
    try {
      // Decode token to get mobile number
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });

      let mobile: string;
      try {
        const payload = jwtUtils.verifyToken(token);
        mobile = payload.mobile;

        if (!mobile) {
          return {
            success: false,
            message: 'Invalid token: mobile number not found',
          };
        }
      } catch {
        return {
          success: false,
          message: 'Invalid or expired token',
        };
      }
      // Send new OTP
      const otpResult = await this.otpClient.sendOTP(mobile, OTP_CHANNELS.SMS);

      if (!otpResult.success) {
        return {
          success: false,
          message: 'Failed to send OTP',
        };
      }

      // Store new OTP requestId mapped to mobile for verification
      await this.redisService.setWithExpiry(`otp_request:${mobile}`, otpResult.requestId, 300);

      // Generate a new token with updated timestamp
      const newToken = jwtUtils.generateToken({ mobile }, { expiresIn: '5m' });

      return {
        success: true,
        message: `OTP resent successfully to ${mobile}`,
        token: newToken,
      };
    } catch (error) {
      console.error('Resend mobile OTP error:', error);

      // Handle rate limit errors specifically
      if (error instanceof RateLimitError) {
        return {
          success: false,
          message: error.message,
        };
      }

      return {
        success: false,
        message: 'Failed to resend OTP',
      };
    }
  }

  /**
   * Verify mobile OTP with authentication
   */
  async verifyMobileOTP(token: string, otp: string): Promise<{ success: boolean; message: string; token?: string; user?: any }> {
    try {
      // Decode token to get mobile number
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });

      let mobile: string;
      try {
        const payload = jwtUtils.verifyToken(token);
        mobile = payload.mobile;

        if (!mobile) {
          return {
            success: false,
            message: 'Invalid token: mobile number not found',
          };
        }
      } catch {
        return {
          success: false,
          message: 'Invalid or expired token',
        };
      }

      // Get OTP requestId from Redis
      const requestId = await this.redisService.get(`otp_request:${mobile}`);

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

      // Get flow context from Redis
      const flowContextStr = await this.redisService.get(`flow_context:${mobile}`);

      if (!flowContextStr) {
        return {
          success: false,
          message: 'Session expired. Please login again.',
        };
      }

      const flowContext = JSON.parse(flowContextStr);
      const { flow } = flowContext;

      let application;

      if (flow === SIGNUP_FLOW) {
        // Create new application with mobile already verified
        // Database will auto-generate UUID for id
        application = await this.applicationService.createApplication({
          phone: mobile,
          currentStep: ONBOARDING_STEP.MOBILE_VERIFICATION,
          nextStep: ONBOARDING_STEP.EMAIL_VERIFICATION,
        });
      } else {
        // Get existing application by phone
        application = await this.applicationService.getApplicationByPhone(mobile);

        if (!application) {
          return {
            success: false,
            message: 'Application not found. Please sign up.',
          };
        }
      }

      // Generate full session token (7 days)
      const sessionToken = jwtUtils.generateToken(
        {
          applicationId: application.id,
          mobile: application.phone,
        },
        { expiresIn: '7d' }
      );

      // Store application in cache
      await this.redisService.setWithExpiry(`application:${application.id}`, JSON.stringify(application), 604800); // 7 days

      // Update application step if current step is MOBILE_VERIFICATION
      if (application.currentStep === ONBOARDING_STEP.MOBILE_VERIFICATION) {
        const updatedApplication = await this.applicationService.updateApplication(application.id, {
          nextStep: ONBOARDING_STEP.EMAIL_VERIFICATION,
        });
        if (updatedApplication) {
          application = updatedApplication;
        }
      }

      // Clean up temporary data
      await this.redisService.del(`otp_request:${mobile}`);
      await this.redisService.del(`flow_context:${mobile}`);

      return {
        success: true,
        message: 'OTP verified successfully',
        token: sessionToken,
        user: {
          id: application.id,
          phone: application.phone,
          email: application.email,
          currentStep: application.currentStep,
          nextStep: application.nextStep,
          isApplicationCompleted: application.isApplicationCompleted,
        },
      };
    } catch (error) {
      console.error('Verify mobile OTP error:', error);

      return {
        success: false,
        message: 'Failed to verify OTP',
      };
    }
  }

  /**
   * Add email to user's application
   */
  async addEmail(token: string, email: string): Promise<{ success: boolean; message: string; user?: any }> {
    try {
      // Decode token to get application ID
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });

      let applicationId: string;
      try {
        const payload = jwtUtils.verifyToken(token);
        applicationId = payload.applicationId;

        if (!applicationId) {
          return {
            success: false,
            message: 'Invalid token: application ID not found',
          };
        }
      } catch {
        return {
          success: false,
          message: 'Invalid or expired token',
        };
      }

      // Get current application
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
      await this.redisService.setWithExpiry(`otp_request:${email}`, otpResult.requestId!, 600); // 10 minutes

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
      await this.redisService.setWithExpiry(`application:${updatedApplication.id}`, JSON.stringify(updatedApplication), 604800); // 7 days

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
  async verifyEmailOTP(token: string, email: string, otp: string): Promise<{ success: boolean; message: string; user?: any }> {
    try {
      // Decode token to get application ID
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });

      let applicationId: string;
      try {
        const payload = jwtUtils.verifyToken(token);
        applicationId = payload.applicationId;

        if (!applicationId) {
          return {
            success: false,
            message: 'Invalid token: application ID not found',
          };
        }
      } catch {
        return {
          success: false,
          message: 'Invalid or expired token',
        };
      }

      // Get current application
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return {
          success: false,
          message: 'Application not found',
        };
      }

      // Get OTP requestId from Redis
      const requestId = await this.redisService.get(`otp_request:${email}`);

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
      await this.redisService.setWithExpiry(`application:${updatedApplication.id}`, JSON.stringify(updatedApplication), 604800); // 7 days

      // Clean up OTP request data
      await this.redisService.del(`otp_request:${email}`);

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
   * Verify PAN number and DOB
   */
  async verifyPanNumber(
    token: string,
    panNumber: string,
    dob: string,
    fullName?: string
  ): Promise<{ success: boolean; message: string; user?: any }> {
    try {
      // Decode token to get application ID
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });

      let applicationId: string;
      try {
        const payload = jwtUtils.verifyToken(token);
        applicationId = payload.applicationId;

        if (!applicationId) {
          return {
            success: false,
            message: 'Invalid token: application ID not found',
          };
        }
      } catch {
        return {
          success: false,
          message: 'Invalid or expired token',
        };
      }

      // Get current application
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return {
          success: false,
          message: 'Application not found',
        };
      }

      // Validate step
      if (application.currentStep !== ONBOARDING_STEP.EMAIL_VERIFICATION && application.currentStep !== ONBOARDING_STEP.PAN_VERIFICATION) {
        return {
          success: false,
          message: `Invalid step. Expected ${ONBOARDING_STEP.PAN_VERIFICATION}, got ${application.currentStep}`,
        };
      }

      // Normalize and validate PAN number
      const normalizedPan = panNumber.toUpperCase().trim();
      if (!validatePanNumber(normalizedPan)) {
        console.log(`Invalid PAN number format: ${maskPanNumber(normalizedPan)}`);
        return {
          success: false,
          message: 'Invalid PAN number format',
        };
      }

      console.log(`Verifying PAN: ${maskPanNumber(normalizedPan)}`);

      // Check PAN uniqueness
      const existingApplication = await this.applicationService.getApplicationByPan(normalizedPan);

      if (existingApplication && existingApplication.id !== application.id) {
        console.log(`PAN number already in use: ${maskPanNumber(normalizedPan)}`);
        return {
          success: false,
          message: 'PAN number is already linked with another account',
        };
      }

      // Validate age (18+)
      if (!isPersonAdult(dob)) {
        console.log(`Applicant is not 18+ years old`);
        return {
          success: false,
          message: 'Currently we only support applicants above 18 years of age',
        };
      }

      // Parse DOB to Date object
      const dobDate = parseDOB(dob);
      if (!dobDate) {
        return {
          success: false,
          message: 'Invalid date of birth format. Expected DD/MM/YYYY',
        };
      }

      // TODO: Add external API integrations here:
      // - CKYC data fetch
      // - KRA data fetch
      // - Setu PAN verification
      // - Protean OPV verification
      // - Check Aadhaar linking status

      // For now, we'll just update the application with the provided data
      const updatedApplication = await this.applicationService.updateApplication(application.id, {
        pan: normalizedPan,
        name: fullName || application.name,
        dateOfBirth: dobDate,
        isPanVerified: true,
        panVerificationMode: 'pan_number',
        currentStep: ONBOARDING_STEP.AADHAAR_VERIFICATION,
        nextStep: ONBOARDING_STEP.AADHAAR_VERIFICATION,
      });

      if (!updatedApplication) {
        return {
          success: false,
          message: 'Failed to update application',
        };
      }

      // Update application in cache
      await this.redisService.setWithExpiry(`application:${updatedApplication.id}`, JSON.stringify(updatedApplication), 604800); // 7 days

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
      console.error('Verify PAN number error:', error);

      return {
        success: false,
        message: 'Failed to verify PAN number',
      };
    }
  }

  /**
   * Update declaration details
   */
  async updateDeclaration(
    token: string,
    declaration: { politicallyExposed: boolean; nri: boolean }
  ): Promise<{ success: boolean; message: string; user?: any }> {
    try {
      // Decode token to get application ID
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });

      let applicationId: string;
      try {
        const payload = jwtUtils.verifyToken(token);
        applicationId = payload.applicationId;

        if (!applicationId) {
          return {
            success: false,
            message: 'Invalid token: application ID not found',
          };
        }
      } catch {
        return {
          success: false,
          message: 'Invalid or expired token',
        };
      }

      // Get current application
      const application = await this.applicationService.getApplicationById(applicationId);
      if (!application) {
        return {
          success: false,
          message: 'Application not found',
        };
      }

      // Validate step
      if (application.currentStep !== ONBOARDING_STEP.DECLARATION) {
        return {
          success: false,
          message: `Invalid step. Expected ${ONBOARDING_STEP.DECLARATION}, got ${application.currentStep}`,
        };
      }

      // Set default values
      const contractNotePreference = 'electronic';
      const regulatoryActions = 'false';
      const settlementTimeFrame = '90';

      // Determine nationality based on NRI flag
      const nationality = declaration.nri ? 'NRI' : 'INDIAN';

      // Update application with declaration details
      const updatedApplication = await this.applicationService.updateApplication(application.id, {
        politicallyExposed: declaration.politicallyExposed,
        nonResidentialIndian: declaration.nri,
        nationality: nationality,
        contractNotePreference: contractNotePreference,
        regulatoryActions: regulatoryActions,
        settlementTimeFrame: settlementTimeFrame,
        currentStep: ONBOARDING_STEP.SIGNATURE,
        nextStep: ONBOARDING_STEP.SIGNATURE,
      });

      if (!updatedApplication) {
        return {
          success: false,
          message: 'Failed to update declaration',
        };
      }

      // Update application in cache
      await this.redisService.setWithExpiry(`application:${updatedApplication.id}`, JSON.stringify(updatedApplication), 604800); // 7 days

      return {
        success: true,
        message: 'Details updated successfully',
        user: {
          id: updatedApplication.id,
          phone: updatedApplication.phone,
          email: updatedApplication.email,
          pan: updatedApplication.pan,
          name: updatedApplication.name,
          dateOfBirth: updatedApplication.dateOfBirth,
          currentStep: updatedApplication.currentStep,
          nextStep: updatedApplication.nextStep,
          politicallyExposed: updatedApplication.politicallyExposed,
          nonResidentialIndian: updatedApplication.nonResidentialIndian,
          nationality: updatedApplication.nationality,
          contractNotePreference: updatedApplication.contractNotePreference,
          isApplicationCompleted: updatedApplication.isApplicationCompleted,
        },
      };
    } catch (error) {
      console.error('Update declaration error:', error);

      return {
        success: false,
        message: 'Failed to update declaration',
      };
    }
  }

  /**
   * Confirm PAN details with image verification flow
   * This method is called after user uploads their PAN image
   */
  async confirmPanDetails(token: string): Promise<{ success: boolean; message: string; user?: any }> {
    try {
      // Decode token to get application ID
      const jwtUtils = new JWTUtils({ secret: process.env.JWT_SECRET!, expiresIn: '7d' });

      let applicationId: string;
      try {
        const payload = jwtUtils.verifyToken(token);
        applicationId = payload.applicationId;

        if (!applicationId) {
          return {
            success: false,
            message: 'Invalid token: application ID not found',
          };
        }
      } catch {
        return {
          success: false,
          message: 'Invalid or expired token',
        };
      }

      // Get current application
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
      await this.redisService.setWithExpiry(`application:${updatedApplication.id}`, JSON.stringify(updatedApplication), 604800); // 7 days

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
}

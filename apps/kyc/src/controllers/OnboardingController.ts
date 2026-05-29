import { OnboardingService } from '../services/OnboardingService';
import { Get, JsonController, Post, Body, HttpCode, Param, Req, Res, UseBefore } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { Inject, Service } from 'typedi';
import { IdTokenMiddleware } from '../middlewares/IdTokenMiddleware';
import { CurrentUser, UserPayload } from '../decorators/CurrentUser';
import {
  PANVerificationRequest,
  PersonalDetails,
  BankAccountRequest,
  FullDeclarationRequest,
  WorkflowVerificationRequest,
  EmailRequest,
  EmailVerificationRequest,
  GoogleSSOEmailRequest,
  UserResponse,
  DataResponse,
  ErrorResponse,
  RPDCreateResponse,
  RPDStatusResponse,
  IncomeProofAAConsentResponse,
  FinancialDataRequestResponse,
  IncomeProofStatusResponse,
  NomineeRequest,
  SIGNATURE_UPLOAD_BODY,
  ADD_NOMINEE_BODY,
  DigilockerStartResponse,
  DigilockerAadhaarDetailsResponse,
} from '../dto/common.dto';

@Service()
@UseBefore(IdTokenMiddleware)
@JsonController('/user')
@OpenAPI({ security: [{ IdToken: [] }] })
export class OnboardingController {
  @Inject()
  private onboardingService!: OnboardingService;

  @Post('/add-email')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Add email to application',
    description: 'Associate an email address with the user application and send verification OTP',
    tags: ['Email Verification'],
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
    tags: ['Email Verification'],
  })
  @ResponseSchema(UserResponse, { description: 'Email verified successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid OTP or email' })
  public async verifyEmailOTP(
    @CurrentUser() user: UserPayload,
    @Body() body: EmailVerificationRequest
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.verifyEmailOTP(user.applicationId!, body.email, body.otp);
  }

  @Post('/add-email/google')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Add and verify email via Google SSO',
    description: 'Verifies a Google ID token, extracts the email, and marks it as verified on the application — skipping OTP entirely',
    tags: ['Email Verification'],
  })
  @ResponseSchema(UserResponse, { description: 'Email verified via Google SSO successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid Google ID token' })
  public async addEmailViaGoogleSSO(
    @CurrentUser() user: UserPayload,
    @Body() body: GoogleSSOEmailRequest
  ): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.addEmailViaGoogleSSO(user.applicationId!, body.idToken);
  }

  @Post('/pan-number')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Verify PAN Number',
    description: 'Validates PAN card with official registry, extracts user details, and checks KRA/CKYC status',
    tags: ['PAN Verification'],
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

  @Post('/ckyc-otp')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Verify CKYC OTP',
    description:
      'Validates the OTP sent to the mobile number registered in the CKYC registry and downloads the CKYC record. ' +
      'Call this after POST /user/pan-number returns ckycOtpSent: true. ' +
      'On success returns the verified address from the CKYC record and advances the application to the Aadhaar verification step.',
    tags: ['PAN Verification'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['otp'],
            properties: {
              otp: { type: 'string', example: '123456', description: 'OTP received on CKYC-registered mobile' },
            },
          },
        },
      },
    },
    responses: {
      200: {
        description: 'CKYC verified — address returned',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean' },
                message: { type: 'string' },
                data: {
                  type: 'object',
                  properties: {
                    address: {
                      type: 'object',
                      properties: {
                        line1: { type: 'string' },
                        line2: { type: 'string' },
                        line3: { type: 'string' },
                        city: { type: 'string' },
                        district: { type: 'string' },
                        state: { type: 'string' },
                        country: { type: 'string' },
                        pincode: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      400: { description: 'Invalid OTP or session expired' },
    },
  })
  public async verifyCkycOtp(@CurrentUser() user: UserPayload, @Body() body: { otp: string }): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.verifyCkycOtp(user.applicationId!, body.otp);
  }

  @Post('/ckyc/confirm')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Confirm CKYC address',
    description:
      'Called when the user confirms their CKYC address on the addressConfirmation screen. ' +
      'Advances the application to the selfie verification step and returns the selfie capture screen config.',
    tags: ['CKYC / Aadhaar verification'],
    responses: {
      200: {
        description: 'Address confirmed — selfie verification screen data returned',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean' },
                message: { type: 'string' },
                data: {
                  type: 'object',
                  properties: {
                    ckycFlow: {
                      type: 'object',
                      properties: {
                        selfieVerification: { type: 'object', description: 'Selfie capture screen configuration' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  })
  public async confirmCkycAddress(@CurrentUser() user: UserPayload): Promise<UserResponse | ErrorResponse> {
    return await this.onboardingService.confirmCkycAddress(user.applicationId!);
  }

  @Post('/pan-proof-upload')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Upload PAN card image',
    description: 'Upload PAN card image for verification',
    tags: ['Remaining'],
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
    tags: ['Remaining'],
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
    description:
      'Update user personal information including gender, marital status, occupation, trading experience, segments, and optional family names.',
    tags: ['Profile Details'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['gender', 'maritalStatus', 'occupation', 'incomeSegment', 'tradingExperience', 'segments'],
            properties: {
              gender: {
                type: 'string',
                example: 'Male',
                description: 'Allowed values: Male, Female, Non binary',
              },
              maritalStatus: {
                type: 'string',
                example: 'Single',
                description: 'Allowed values: Married, Single, Others',
              },
              occupation: {
                type: 'string',
                example: 'Self Employed',
                description:
                  'Allowed values: Private Sector, Public Sector, Government Service, Business, Professional, Agriculturist, Retired, Housewife, Student, Self Employed, Others',
              },
              incomeSegment: {
                type: 'string',
                example: '5-10 Lac',
                description: 'Allowed values: Below Rs 1 Lac, 1-5 Lac, 5-10 Lac, 10-25 Lac, 25 Lac-1 Cr, >1 Cr',
              },
              tradingExperience: {
                type: 'string',
                example: 'Between 1 to 2 years',
                description: 'Allowed values: No experience, Below 1 year, Between 1 to 2 years, Between 2 to 5 years, More than 5 years',
              },
              segments: {
                type: 'array',
                example: ['NSE_CM', 'NSE_FO'],
                items: {
                  type: 'string',
                  enum: ['NSE_CM', 'NSE_FO', 'NSE_CD', 'NSE_CO', 'BSE_CM', 'BSE_FO', 'BSE_CD', 'BSE_CO', 'MCX_COM'],
                },
              },
              fatherName: { type: 'string', example: 'RAMESH SHARMA' },
              motherName: { type: 'string', example: 'SUNITA SHARMA' },
              spouseName: { type: 'string', example: 'PRIYA SHARMA' },
            },
          },
          example: {
            gender: 'Male',
            maritalStatus: 'Single',
            occupation: 'Self Employed',
            incomeSegment: '5-10 Lac',
            tradingExperience: 'Between 1 to 2 years',
            segments: ['NSE_CM', 'NSE_FO'],
            fatherName: 'RAMESH SHARMA',
            motherName: 'SUNITA SHARMA',
          },
        },
      },
    },
    responses: {
      200: {
        description: 'Personal details updated successfully',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string', example: 'Details updated successfully' },
                user: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', example: 'app_12345' },
                    phone: { type: 'string', example: '9876543210' },
                    email: { type: 'string', example: 'arjun@example.com' },
                    gender: { type: 'string', example: 'Male' },
                    maritalStatus: { type: 'string', example: 'Single' },
                    occupation: { type: 'string', example: 'Self Employed' },
                    incomeSegment: { type: 'string', example: '5-10 Lac' },
                    tradingExperience: { type: 'string', example: 'Between 1 to 2 years' },
                    segments: { type: 'array', items: { type: 'string' }, example: ['NSE_CM', 'NSE_FO'] },
                    fatherName: { type: 'string', example: 'RAMESH SHARMA' },
                    motherName: { type: 'string', example: 'SUNITA SHARMA' },
                    currentStep: { type: 'string', example: 'personal_details' },
                    nextStep: { type: 'string', example: 'bank_details' },
                  },
                },
              },
            },
            example: {
              success: true,
              message: 'Details updated successfully',
              user: {
                id: 'app_12345',
                phone: '9876543210',
                email: 'arjun@example.com',
                gender: 'Male',
                maritalStatus: 'Single',
                occupation: 'Self Employed',
                incomeSegment: '5-10 Lac',
                tradingExperience: 'Between 1 to 2 years',
                segments: ['NSE_CM', 'NSE_FO'],
                fatherName: 'RAMESH SHARMA',
                motherName: 'SUNITA SHARMA',
                currentStep: 'personal_details',
                nextStep: 'bank_details',
              },
            },
          },
        },
      },
      400: {
        description: 'Invalid details',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string', example: 'Invalid gender value' },
              },
            },
            example: {
              success: false,
              message: 'Invalid gender value',
            },
          },
        },
      },
    },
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
    tags: ['Bank Verification'],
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
    tags: ['Bank Verification'],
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
    tags: ['Bank Verification'],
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
  @OpenAPI({
    summary: 'Upload signature',
    description: "Upload the user's handwritten signature image. Send as multipart/form-data with field `signature`.",
    tags: ['Profile Details'],
    requestBody: SIGNATURE_UPLOAD_BODY,
    responses: {
      200: {
        description: 'Signature uploaded successfully',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string', example: 'Signature uploaded successfully' },
                data: {
                  type: 'object',
                  properties: {
                    title: { type: 'string', example: 'Income Proof' },
                    formComponents: { type: 'array', items: { type: 'object' }, example: [] },
                    avatars: { type: 'array', items: { type: 'object' }, example: [] },
                    ctaList: { type: 'array', items: { type: 'object' }, example: [] },
                  },
                },
                user: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', example: 'app_12345' },
                    phone: { type: 'string', example: '9876543210' },
                    email: { type: 'string', example: 'arjun@example.com' },
                    signatureUploaded: { type: 'boolean', example: true },
                    currentStep: { type: 'string', example: 'nominee' },
                    nextStep: { type: 'string', example: 'nominee' },
                  },
                },
              },
            },
            example: {
              success: true,
              message: 'Signature uploaded successfully',
              data: {
                title: 'Income Proof',
                formComponents: [],
                avatars: [],
                ctaList: [],
              },
              user: {
                id: 'app_12345',
                phone: '9876543210',
                email: 'arjun@example.com',
                signatureUploaded: true,
                currentStep: 'nominee',
                nextStep: 'nominee',
              },
            },
          },
        },
      },
      400: {
        description: 'Signature image is missing or invalid',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string', example: 'Signature image is required' },
              },
            },
            example: {
              success: false,
              message: 'Signature image is required',
            },
          },
        },
      },
    },
  })
  @ResponseSchema(UserResponse, { description: 'Signature uploaded successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Signature image is missing or invalid' })
  public async uploadSignature(@CurrentUser() user: UserPayload, @Req() request: any, @Res() response: any): Promise<any> {
    const files = request.files || [];

    if (!files || files.length === 0) {
      return response.status(400).json({ success: false, message: 'Signature image is required' });
    }

    const signatureFile = files.find((f: any) => f.fieldname === 'signature') || files[0];

    if (!signatureFile) {
      return response.status(400).json({ success: false, message: 'Signature image not found' });
    }

    const result = await this.onboardingService.uploadSignature(user.applicationId!, signatureFile.buffer);

    if (!result.success && result.validationError) {
      return response.status(400).json({ success: false, message: result.message });
    }

    return response.status(200).json(result);
  }

  /**
   * Nominee
   */
  @Post('/add-nominee')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Add nominees',
    description:
      'Add one or more nominees. Share percentages across all nominees must total 100. Guardian details required for minor nominees.',
    tags: ['Profile Details'],
    requestBody: ADD_NOMINEE_BODY,
    responses: {
      200: {
        description: 'Nominees added successfully',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string', example: 'Nominee added successfully' },
                nominees: {
                  type: 'array',
                  items: { type: 'object' },
                  example: [
                    {
                      title: 'Mr',
                      firstName: 'Arjun',
                      lastName: 'Sharma',
                      phone: '9876543210',
                      email: 'arjun.nominee@example.com',
                      dateOfBirth: '1990-05-15',
                      relation: 'Spouse',
                      line1: '12 MG Road',
                      line2: 'Apartment 3B',
                      pincode: '560001',
                      city: 'Bengaluru',
                      state: 'Karnataka',
                      country: 'India',
                      sharePercentage: 100,
                      documentType: 'Aadhaar',
                      documentNumber: '1234',
                    },
                  ],
                },
                data: {
                  type: 'object',
                  properties: {
                    title: { type: 'string', example: 'Signature' },
                    formComponents: { type: 'array', items: { type: 'object' }, example: [] },
                    avatars: { type: 'array', items: { type: 'object' }, example: [] },
                    ctaList: { type: 'array', items: { type: 'object' }, example: [] },
                  },
                },
                user: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', example: 'app_12345' },
                    phone: { type: 'string', example: '9876543210' },
                    email: { type: 'string', example: 'arjun@example.com' },
                    currentStep: { type: 'string', example: 'nominee' },
                    nextStep: { type: 'string', example: 'income_proof' },
                  },
                },
              },
            },
            example: {
              success: true,
              message: 'Nominee added successfully',
              nominees: [
                {
                  title: 'Mr',
                  firstName: 'Arjun',
                  lastName: 'Sharma',
                  phone: '9876543210',
                  email: 'arjun.nominee@example.com',
                  dateOfBirth: '1990-05-15',
                  relation: 'Spouse',
                  line1: '12 MG Road',
                  line2: 'Apartment 3B',
                  pincode: '560001',
                  city: 'Bengaluru',
                  state: 'Karnataka',
                  country: 'India',
                  sharePercentage: 100,
                  documentType: 'Aadhaar',
                  documentNumber: '1234',
                },
              ],
              data: {
                title: 'Signature',
                formComponents: [],
                avatars: [],
                ctaList: [],
              },
              user: {
                id: 'app_12345',
                phone: '9876543210',
                email: 'arjun@example.com',
                currentStep: 'nominee',
                nextStep: 'income_proof',
              },
            },
          },
        },
      },
      400: {
        description: 'Invalid nominee data or share percentages do not total 100',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string', example: 'Total share percentage must equal 100%' },
              },
            },
            example: {
              success: false,
              message: 'Total share percentage must equal 100%',
            },
          },
        },
      },
    },
  })
  @ResponseSchema(UserResponse, { description: 'Nominees added successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid nominee data or share percentages do not total 100' })
  public async addNominee(@CurrentUser() user: UserPayload, @Body() body: NomineeRequest[]): Promise<any> {
    return await this.onboardingService.addNominee(user.applicationId!, body as any);
  }

  @Post('/skip-nominee')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Skip nominee step',
    description: 'Skip the nominee addition step. The application advances to the signature upload step.',
    tags: ['Profile Details'],
    responses: {
      200: {
        description: 'Nominee step skipped successfully',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string', example: 'Nominee step skipped successfully' },
                data: {
                  type: 'object',
                  properties: {
                    title: { type: 'string', example: 'Signature' },
                    formComponents: { type: 'array', items: { type: 'object' }, example: [] },
                    avatars: { type: 'array', items: { type: 'object' }, example: [] },
                    ctaList: { type: 'array', items: { type: 'object' }, example: [] },
                  },
                },
                user: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', example: 'app_12345' },
                    phone: { type: 'string', example: '9876543210' },
                    currentStep: { type: 'string', example: 'upload_signature' },
                    nextStep: { type: 'string', example: 'income_proof' },
                  },
                },
              },
            },
            example: {
              success: true,
              message: 'Nominee step skipped successfully',
              data: {
                title: 'Signature',
                formComponents: [],
                avatars: [],
                ctaList: [],
              },
              user: {
                id: 'app_12345',
                phone: '9876543210',
                currentStep: 'upload_signature',
                nextStep: 'income_proof',
              },
            },
          },
        },
      },
    },
  })
  @ResponseSchema(UserResponse, { description: 'Nominee step skipped successfully' })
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
    tags: ['Income Verification'],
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
    tags: ['Income Verification'],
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
    tags: ['Income Verification'],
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
  @OpenAPI({
    summary: 'Generate e-sign request',
    description: `Generates a HyperVerge e-sign request for the KYC document.

Prerequisites (must be completed before calling):
- Email verified
- PAN verified
- Bank account verified
- Signature uploaded
- For F&O segment: income proof uploaded

The endpoint reverse-geocodes the provided coordinates to confirm the user is in India, then generates a signed document URL via HyperVerge e-sign. If KRA e-sign is also required, a second e-sign entry is returned in the response array.

**Attempt limit**: Maximum 3 attempts allowed.`,
    tags: ['User Onboarding', 'E-Sign'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['dateOfBirth', 'location'],
            properties: {
              dateOfBirth: {
                type: 'string',
                format: 'date',
                example: '1990-01-15',
                description: 'Applicant date of birth (YYYY-MM-DD)',
              },
              location: {
                type: 'object',
                required: ['latitude', 'longitude', 'accuracy'],
                properties: {
                  latitude: { type: 'number', example: 28.6139 },
                  longitude: { type: 'number', example: 77.209 },
                  accuracy: { type: 'number', example: 10.5, description: 'GPS accuracy in metres' },
                },
              },
            },
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'E-sign request generated successfully',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string', example: 'E-Sign request generated successfully' },
                data: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      eSignRequestID: { type: 'string', example: 'app123_kyc_1714987654321' },
                      identifier: { type: 'string', example: 'KYC' },
                      signUrl: { type: 'string', example: 'https://ind-engine.thomas.hyperverge.co/esign?token=...' },
                      name: { type: 'string', example: 'John Doe' },
                      signed: { type: 'boolean', example: false },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '400': {
        description: 'Prerequisite not met or validation error',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string', example: 'Email not verified' },
              },
            },
          },
        },
      },
    },
  })
  @ResponseSchema(UserResponse, { description: 'E-sign request(s) generated' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Prerequisite not met or validation error' })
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
  @OpenAPI({
    summary: 'Verify e-sign completion',
    description: `Checks whether the HyperVerge e-sign has been completed by the applicant and, if so, marks the application as e-signed.

Call this endpoint after the user has completed signing in the HyperVerge webview (redirected back from the sign URL).

On success the response includes the pre-signed S3 URL of the signed document returned by HyperVerge.`,
    tags: ['User Onboarding', 'E-Sign'],
    responses: {
      '200': {
        description: 'E-sign status response',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string', example: 'E-Sign verified successfully' },
                data: {
                  type: 'object',
                  properties: {
                    signedDocumentUrl: {
                      type: 'string',
                      nullable: true,
                      example: 'https://prod-audit-portal-ind.s3.ap-south-1.amazonaws.com/signed.pdf?X-Amz-Signature=...',
                      description: 'Pre-signed S3 URL of the signed KYC document (only present when signing is complete)',
                    },
                  },
                },
              },
            },
          },
        },
      },
      '400': {
        description: 'E-sign not yet completed or request not found',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string', example: 'E-Sign not completed yet' },
              },
            },
          },
        },
      },
    },
  })
  @ResponseSchema(UserResponse, { description: 'E-sign verified; includes signed document URL' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'E-sign not yet completed or not found' })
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

  // ---------------------------------------------------------------------------
  // Digilocker Address Flow
  // ---------------------------------------------------------------------------

  @Post('/digilocker/start')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Initiate Digilocker flow',
    description: `Starts the Digilocker OAuth authentication flow via HyperVerge.

Returns a Digilocker authorization URL — redirect the user to this URL. After the user authenticates with Digilocker, call **GET /user/digilocker/aadhaar-details** to fetch their Aadhaar address.

The session is valid for 30 minutes.`,
    tags: ['CKYC / Aadhaar verification'],
  })
  @ResponseSchema(DigilockerStartResponse, { description: 'Digilocker flow initiated' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Application not found' })
  public async initiateDigilockerFlow(@CurrentUser() user: UserPayload): Promise<DigilockerStartResponse | ErrorResponse> {
    return await this.onboardingService.initiateDigilockerFlow(user.applicationId!);
  }

  @Get('/digilocker/aadhaar-details')
  @HttpCode(200)
  @OpenAPI({
    summary: 'Get Aadhaar address details from Digilocker',
    description: `Fetches the user's Aadhaar address details from Digilocker after they have completed the OAuth authentication flow.

Call this endpoint after the user has been redirected back from Digilocker (i.e. after calling **POST /user/digilocker/start** and the user has authenticated).

The session (transactionId) is single-use and is invalidated after a successful fetch.`,
    tags: ['CKYC / Aadhaar verification'],
  })
  @ResponseSchema(DigilockerAadhaarDetailsResponse, { description: 'Aadhaar details fetched successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Session expired or not initiated' })
  public async getAadhaarAddressDetails(@CurrentUser() user: UserPayload): Promise<DigilockerAadhaarDetailsResponse | ErrorResponse> {
    return await this.onboardingService.getAadhaarAddressDetails(user.applicationId!);
  }
}

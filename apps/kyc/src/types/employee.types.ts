/**
 * Employee-related Types
 */

export interface MobileLoginRequest {
  mobile: string;
}

export interface MobileOTPVerificationRequest {
  mobile: string;
  otp: string;
}

export interface ApplicationUpdateRequest {
  action: string;
  step?: string;
  reason?: string;
  comments?: string;
}

export interface ApplicationPatchRequest {
  updates: any;
  reason: string;
}

export interface ApplicationSearchQuery {
  query?: string;
  status?: string;
  assignedTo?: string;
  page: number;
  limit: number;
}

export interface ExchangeApprovalsRequest {
  applicationIds: string[];
  segments: string[];
}

export interface ResendWelcomeEmailRequest {
  applicationId: string;
  email: string;
}

export interface BackStepRequest {
  targetStep: string;
  reason: string;
}

export interface ResetAttemptsRequest {
  resetAttempts: boolean;
  reason: string;
}

export interface UpdateAssigneeRequest {
  newAssignee: string;
  reason: string;
}

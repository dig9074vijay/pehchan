/**
 * Admin-related Types
 */

export interface CreateEmployeeRequest {
  name: string;
  phone: string;
  email: string;
  roles: string[];
  designation: string;
}

export interface UpdateEmployeeRequest {
  name?: string;
  phone?: string;
  email?: string;
  roles?: string[];
  designation?: string;
  active?: boolean;
}

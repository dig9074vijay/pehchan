import { createParamDecorator } from 'routing-controllers';
import { AuthenticatedRequest } from '../middlewares/AuthMiddleware';

/**
 * Custom decorator to extract current user from request
 * Usage: @CurrentUser() user: UserPayload
 */
export function CurrentUser() {
  return createParamDecorator({
    required: true,
    value: (action) => {
      const request = action.request as AuthenticatedRequest;
      return request.user;
    },
  });
}

/**
 * Type definition for user payload
 */
export interface UserPayload {
  applicationId?: string;
  mobile?: string;
  employeeId?: string;
}

import { createParamDecorator } from 'routing-controllers';
import { IdTokenRequest } from '../middlewares/IdTokenMiddleware';

/**
 * Custom decorator to extract current user from request
 * Usage: @CurrentUser() user: UserPayload
 */
export function CurrentUser() {
  return createParamDecorator({
    required: true,
    value: (action) => {
      const request = action.request as IdTokenRequest;
      return request.user;
    },
  });
}

/**
 * Type definition for user payload
 */
export interface UserPayload {
  userId: string;
  applicationId?: string;
}

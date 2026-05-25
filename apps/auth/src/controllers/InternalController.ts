import { JsonController, Get, Res, HeaderParam } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { Service, Inject } from 'typedi';
import { Response } from 'express';
import { UserService } from '../services/UserService';
import { ResponseData } from '../classes/ResponseData';
import { UserDetailsResponse, ErrorResponse } from '../dto/auth.dto';
import { GET_USER_DETAILS_OPENAPI } from '../docs/internal-swagger';

@Service()
@JsonController('/internal')
export class InternalController {
  @Inject()
  private userService!: UserService;

  @Get('/user')
  @OpenAPI(GET_USER_DETAILS_OPENAPI)
  @ResponseSchema(UserDetailsResponse, { description: 'User details fetched successfully' })
  @ResponseSchema(ErrorResponse, { statusCode: 400, description: 'Invalid or missing id-token header' })
  @ResponseSchema(ErrorResponse, { statusCode: 404, description: 'User not found' })
  public async getUserDetails(@HeaderParam('id-token', { required: true }) idToken: string, @Res() res: Response): Promise<Response> {
    let userId: string;
    try {
      const decoded = Buffer.from(idToken, 'base64').toString('utf8');
      const payload = JSON.parse(decoded);
      userId = payload.userId;
      if (!userId || typeof userId !== 'string') {
        throw new Error('Missing userId');
      }
    } catch {
      const response = ResponseData.build(400, 400, 'Invalid id-token header');
      return res.status(response.httpCode).json(response);
    }

    const user = await this.userService.getUserById(userId);
    if (!user) {
      const response = ResponseData.build(404, 404, 'User not found');
      return res.status(response.httpCode).json(response);
    }

    const response = ResponseData.build<UserDetailsResponse>(200, 200, 'User details fetched successfully', user);
    return res.status(response.httpCode).json(response);
  }
}

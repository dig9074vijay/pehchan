import { JsonController, Get, Res } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { Service } from 'typedi';
import { Response } from 'express';
import { ResponseData } from '../classes/ResponseData';
import { LAUNCH_CONFIG, SPLASH_CONFIG } from '../constants/AppConfig';
import { LAUNCH_CONFIG_OPENAPI, SPLASH_CONFIG_OPENAPI } from '../docs/app-config-swagger';
import { LaunchConfigResponse, SplashConfigResponse } from '../dto/app-config.dto';

@Service()
@JsonController('/app')
export class AppConfigController {
  @Get('/launchConfig')
  @OpenAPI(LAUNCH_CONFIG_OPENAPI)
  @ResponseSchema(LaunchConfigResponse, { description: 'Launch config fetched successfully' })
  public getLaunchConfig(@Res() res: Response): Response {
    const response = ResponseData.build(200, 200, 'Launch config fetched successfully', LAUNCH_CONFIG);
    return res.status(response.httpCode).json(response);
  }

  @Get('/splashConfig')
  @OpenAPI(SPLASH_CONFIG_OPENAPI)
  @ResponseSchema(SplashConfigResponse, { description: 'Splash config fetched successfully' })
  public getSplashConfig(@Res() res: Response): Response {
    const response = ResponseData.build(200, 200, 'Splash config fetched successfully', SPLASH_CONFIG);
    return res.status(response.httpCode).json(response);
  }
}

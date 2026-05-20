import { IsArray, IsBoolean, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

// ---------------------------------------------------------------------------
// Nested classes
// ---------------------------------------------------------------------------

class NumberValidationConfigDto {
  @IsNumber({}, { each: true })
  phoneNumberLengths!: number[];

  @IsString({ each: true })
  mobileBeginWith!: string[];
}

class DefaultCountryDetailsDto {
  @ValidateNested()
  @Type(() => NumberValidationConfigDto)
  numberValidationConfig!: NumberValidationConfigDto;

  @IsString()
  name!: string;

  @IsNumber()
  countryId!: number;

  @IsString()
  countryMobileCode!: string;

  @IsString()
  iso2Code!: string;

  @IsString()
  iso3Code!: string;

  @IsString()
  flagImageUrl!: string;

  @IsBoolean()
  showFlag!: boolean;

  @IsNumber()
  id!: number;
}

class CtaButtonDto {
  @IsString()
  text!: string;
}

class SecondaryCtaDto {
  @IsString()
  text!: string;

  @IsNumber()
  resendTimerSeconds!: number;
}

class CtaDataDto {
  @ValidateNested()
  @Type(() => CtaButtonDto)
  primaryCta!: CtaButtonDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => SecondaryCtaDto)
  secondaryCta?: SecondaryCtaDto | null;
}

class InputHeadingDto {
  @IsString()
  text!: string;

  @IsOptional()
  @IsString()
  highlight?: string | null;
}

class EditDataDto {
  @IsString()
  logo!: string;

  @IsString()
  text!: string;
}

class SubHeadingDto {
  @IsOptional()
  @IsString()
  text?: string | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => EditDataDto)
  editData?: EditDataDto | null;
}

class ScreenConfigDto {
  @IsString()
  heading!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => SubHeadingDto)
  subHeading?: SubHeadingDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => InputHeadingDto)
  inputHeading?: InputHeadingDto | null;

  @IsOptional()
  @IsString()
  inputPlaceholder?: string | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => CtaDataDto)
  ctaData?: CtaDataDto | null;
}

class LocaliseScreenDataDto {
  @ValidateNested()
  @Type(() => ScreenConfigDto)
  loginScreen!: ScreenConfigDto;

  @ValidateNested()
  @Type(() => ScreenConfigDto)
  verifyOtpScreen!: ScreenConfigDto;
}

class LocaliseDataItemDto {
  @IsString()
  languageId!: string;

  @ValidateNested()
  @Type(() => LocaliseScreenDataDto)
  data!: LocaliseScreenDataDto;
}

class SoundSettingsDto {
  @IsString()
  enabledText!: string;

  @IsString()
  disabledText!: string;

  @IsArray()
  soundManager!: any[];
}

class PreSignupAnimationDto {
  @IsString()
  languageId!: string;
}

// ---------------------------------------------------------------------------
// Exported response DTOs
// ---------------------------------------------------------------------------

export class LaunchConfigResponse {
  @IsString()
  csData!: string;

  @ValidateNested()
  @Type(() => DefaultCountryDetailsDto)
  defaultCountryDetails!: DefaultCountryDetailsDto;

  @IsBoolean()
  fp!: boolean;

  @IsBoolean()
  isGlobal!: boolean;

  @IsBoolean()
  isNewUdid!: boolean;

  @ValidateNested({ each: true })
  @Type(() => LocaliseDataItemDto)
  localiseData!: LocaliseDataItemDto[];

  @IsArray()
  permissions!: any[];

  @ValidateNested()
  @Type(() => SoundSettingsDto)
  soundSettingsV2!: SoundSettingsDto;

  @IsString()
  statusBarColor!: string;

  @IsNumber()
  failureUiDuration!: number;

  @ValidateNested()
  @Type(() => PreSignupAnimationDto)
  preSignupAnimation!: PreSignupAnimationDto;

  @IsBoolean()
  allowDirectGuestLogin!: boolean;

  @IsNumber()
  userMigrationType!: number;

  @IsOptional()
  consentData!: null;

  @IsOptional()
  bannerImage!: null;
}

export class SplashConfigResponse {
  @IsString()
  mainImageUrl!: string;

  @IsString()
  logoUrl!: string;

  @IsOptional()
  @IsString()
  lottieUrl!: string | null;

  @IsNumber()
  timeDurationInMillis!: number;

  @IsString({ each: true })
  loaderText!: string[];

  @IsString()
  statusBarColor!: string;
}

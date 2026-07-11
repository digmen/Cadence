import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsIn(['en', 'ru'])
  locale?: 'en' | 'ru';

  /** Referral code from an invite link (?ref=…). Credits both the new user and the referrer. */
  @IsOptional()
  @IsString()
  @MaxLength(64)
  ref?: string;
}

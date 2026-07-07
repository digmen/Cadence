import { IsString, MaxLength, MinLength } from 'class-validator';

export class ConnectBlueskyDto {
  @IsString()
  @MinLength(3)
  @MaxLength(253)
  identifier!: string; // handle (e.g. name.bsky.social) or email

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  appPassword!: string; // Settings → App Passwords on bsky.app
}

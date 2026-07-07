import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PLATFORM_IDS } from '../../common/platforms';

export class ConnectDto {
  @IsIn(PLATFORM_IDS)
  platform!: (typeof PLATFORM_IDS)[number];

  @IsOptional()
  @IsString()
  @MaxLength(120)
  displayName?: string;
}

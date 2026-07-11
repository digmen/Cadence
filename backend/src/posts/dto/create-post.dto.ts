import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreatePostDto {
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  text!: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  connectionIds!: string[];

  /** ISO-8601. When in the future, the post is scheduled instead of published immediately. */
  @IsOptional()
  @IsISO8601()
  scheduledAt?: string;

  @IsOptional()
  @IsBoolean()
  publishNow?: boolean;

  /** Ids of previously-uploaded media (images) to attach, in display order. */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  mediaIds?: string[];
}

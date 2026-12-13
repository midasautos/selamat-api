import { IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateEruptionDto {
  @IsOptional() @IsISO8601({ strict: true })
  started_at?: string;

  @IsOptional() @IsString() @MaxLength(255)
  note?: string;
}

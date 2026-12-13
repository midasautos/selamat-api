import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateConfirmationDto {
  @IsString() @IsNotEmpty() @MaxLength(120)
  dusun: string;

  @IsString() @IsNotEmpty() @MaxLength(40)
  status: string;

  @IsOptional() @IsString() @MaxLength(1000)
  note?: string;
}

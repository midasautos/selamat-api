import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateConfirmationDto {
  /** Nama dusun, harus ada di GET /api/village. */
  @IsString() @IsNotEmpty() @MaxLength(120)
  dusun: string;

  @IsString() @IsNotEmpty() @MaxLength(40)
  status: string;

  /** Orang yang diselamatkan pada laporan ini. */
  @IsOptional() @IsInt() @Min(0) @Max(10000)
  jumlah?: number;

  @IsOptional() @IsString() @MaxLength(1000)
  note?: string;
}

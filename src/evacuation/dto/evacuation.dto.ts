import { IsIn, IsInt, IsISO8601, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, NotEquals } from 'class-validator';

const MAX = 100_000;

export class CreateLocationDto {
  @IsString() @IsNotEmpty() @MaxLength(80)
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(60)
  name: string;

  @IsIn([1, 2, 3])
  krb: number;

  @IsInt() @Min(1) @Max(MAX)
  estimatedTotal: number;
}

export class SetTotalDto {
  @IsInt() @Min(1) @Max(MAX)
  estimatedTotal: number;
}

export class CreateEntryDto {
  @IsString() @IsNotEmpty() @MaxLength(80)
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(80)
  locationId: string;

  @IsInt() @Min(-MAX) @Max(MAX) @NotEquals(0)
  delta: number;

  @IsISO8601()
  createdAt: string;

  @IsOptional() @IsIn(['tambahan-warga'])
  kind?: 'tambahan-warga';
}

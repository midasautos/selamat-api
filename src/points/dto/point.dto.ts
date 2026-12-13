import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { HAMBATAN, HambatanKind, POINT_TYPES, PointType } from '../entities/point.entity';

export const COUNT_MAX = 100_000;
export const NOTE_MAX = 140;

/** Isian titik yang boleh diubah. Aturan antar-isian diperiksa di point.rules.ts. */
export class PointPatchDto {
  @IsOptional() @IsString() @MaxLength(60)
  name?: string;

  @IsOptional() @IsNumber()
  lat?: number;

  @IsOptional() @IsNumber()
  lng?: number;

  @IsOptional() @IsInt() @Min(5) @Max(5000)
  radiusM?: number;

  @IsOptional() @IsIn(Object.keys(HAMBATAN))
  hambatanKind?: HambatanKind;

  @IsOptional() @IsString() @MaxLength(NOTE_MAX)
  note?: string;

  @IsOptional() @IsInt() @Min(1) @Max(COUNT_MAX)
  capacity?: number;

  @IsOptional() @IsInt() @Min(0) @Max(COUNT_MAX)
  occupancy?: number;

  @IsOptional() @IsInt() @Min(1) @Max(COUNT_MAX)
  estimatedTotal?: number;
}

export class CreatePointDto extends PointPatchDto {
  @IsString() @IsNotEmpty() @MaxLength(80)
  id: string;

  @IsIn(POINT_TYPES)
  type: PointType;

  @IsISO8601()
  capturedAt: string;

  @IsOptional() @IsIn(['sms'])
  source?: 'sms';
}

export class ProposalDto {
  @IsString() @IsNotEmpty() @MaxLength(80)
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(80)
  targetId: string;

  @IsIn(['ubah', 'hapus'])
  action: 'ubah' | 'hapus';

  @IsOptional() @IsObject() @ValidateNested() @Type(() => PointPatchDto)
  changes?: PointPatchDto;

  @IsOptional() @IsString() @MaxLength(NOTE_MAX)
  note?: string;

  @IsISO8601()
  capturedAt: string;
}

export class UpdatePointDto {
  @IsObject() @ValidateNested() @Type(() => PointPatchDto)
  patch: PointPatchDto;

  @IsInt()
  ifVersion: number;
}

export class VerifyPointDto {
  @IsIn(['approve', 'reject', 'merge'])
  action: 'approve' | 'reject' | 'merge';

  @IsInt()
  ifVersion: number;

  @IsOptional() @IsString() @MaxLength(NOTE_MAX)
  reason?: string;

  @IsOptional() @IsString() @MaxLength(80)
  mergeIntoId?: string;

  @IsOptional() @IsInt() @Min(1) @Max(720)
  expiresInHours?: number;
}

export class ArchivePointDto {
  @IsInt()
  ifVersion: number;
}

export class CitizenReportDto {
  @IsString() @IsNotEmpty() @MaxLength(80)
  localId: string;

  @IsIn(Object.keys(HAMBATAN))
  hambatanKind: HambatanKind;

  @IsNumber()
  lat: number;

  @IsNumber()
  lng: number;

  @IsOptional() @IsString() @MaxLength(NOTE_MAX)
  note?: string;

  @IsISO8601()
  capturedAt: string;

  /** Belum diperiksa; disiapkan frontend untuk verifikasi manusia. */
  @IsOptional() @IsString()
  humanToken?: string;
}

export class ReportStatusDto {
  @IsString({ each: true })
  localIds: string[];
}

export class SavePostDto {
  @IsOptional() @IsString() @MaxLength(60)
  name?: string;

  @IsOptional() @IsInt() @Min(1) @Max(COUNT_MAX)
  capacity?: number;

  @IsOptional() @IsInt() @Min(0) @Max(COUNT_MAX)
  occupancy?: number;

  @IsISO8601()
  changedAt: string;
}

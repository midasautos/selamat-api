import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsIn, IsInt, IsISO8601, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, MinLength, NotEquals } from 'class-validator';

const MAX_COUNT = 100_000;

export class EventDto {
  @IsString() @IsNotEmpty() @MaxLength(80) id: string;
  @IsString() @IsNotEmpty() @MaxLength(80) locationId: string;
  @IsInt() @NotEquals(0) @Min(-MAX_COUNT) @Max(MAX_COUNT) delta: number;
  @IsISO8601() capturedAt: string;
  @IsOptional() @IsString() @MaxLength(200) note?: string;
}

export class StatusDto {
  @IsIn(['belum_dicek', 'sedang_dievakuasi', 'sudah_kosong', 'butuh_bantuan']) status: string;
  @IsISO8601() capturedAt: string;
}

export class AssignmentDto {
  @IsString() @IsNotEmpty() userId: string;
  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(200) @IsString({ each: true }) locationIds: string[];
}

export class InstructionDto {
  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(200) @IsString({ each: true }) @MaxLength(60, { each: true }) toUserIds: string[];
  @IsString() @MaxLength(500) text: string;
}

export class AckDto {
  @IsIn(['terbaca', 'diterima']) state: 'terbaca' | 'diterima';
}

export class AccountPatchDto {
  @IsOptional() @IsIn(['aktif', 'nonaktif']) state?: 'aktif' | 'nonaktif';
  @IsOptional() @IsString() @MaxLength(60) area?: string;
}

export class SettingsDto {
  @IsInt() @Min(5) @Max(1440) staleMinutes: number;
  @IsInt() @Min(1) @Max(720) reportHours: number;
  @IsString() @MinLength(2) @MaxLength(60) area: string;
}

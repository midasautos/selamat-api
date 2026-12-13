import { IsLatitude, IsLatLong, IsLongitude, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateRoadblockDto {
  @IsNumber() @IsLatitude()
  lat: number;

  @IsNumber() @IsLongitude()
  lng: number;

  @IsOptional() @IsString() @MaxLength(500)
  note?: string;

  /** Posisi pelapor; kalau diisi, response langsung berisi rute baru. */
  @IsOptional() @IsLatLong({ message: 'from harus format lat,lng' })
  from?: string;

  @IsOptional() @IsLatLong({ message: 'to harus format lat,lng' })
  to?: string;
}

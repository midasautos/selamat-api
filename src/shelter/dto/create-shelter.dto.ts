import { IsInt, IsLatitude, IsLongitude, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateShelterDto {
  @IsString() @IsNotEmpty() @MaxLength(120)
  nama: string;

  @IsNumber() @IsLatitude()
  lat: number;

  @IsNumber() @IsLongitude()
  lng: number;

  @IsOptional() @IsInt() @Min(0)
  kapasitas?: number;
}

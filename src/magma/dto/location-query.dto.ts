import { IsLatitude, IsLongitude } from 'class-validator';

export class LocationQueryDto {
  @IsLatitude({ message: 'lat wajib' })
  lat: string;

  @IsLongitude({ message: 'lng wajib' })
  lng: string;
}

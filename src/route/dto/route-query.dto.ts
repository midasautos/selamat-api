import { IsLatLong } from 'class-validator';

export class RouteQueryDto {
  @IsLatLong({ message: 'from wajib, format lat,lng' })
  from: string;

  @IsLatLong({ message: 'to wajib, format lat,lng' })
  to: string;
}

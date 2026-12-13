import { IsLatLong, IsOptional } from 'class-validator';

export class RouteQueryDto {
  @IsLatLong({ message: 'from wajib, format lat,lng' })
  from: string;

  @IsOptional()
  @IsLatLong({ message: 'to harus format lat,lng' })
  to?: string;
}

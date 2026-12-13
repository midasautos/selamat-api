import { IsIn, IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Role, ROLES } from '../entities/user.entity';

export class CreateUserDto {
  @Matches(/^[a-z0-9._-]{3,60}$/, { message: 'username 3-60 karakter: huruf kecil, angka, titik, strip' })
  username: string;

  @IsString() @MinLength(8) @MaxLength(100)
  password: string;

  @IsString() @IsNotEmpty() @MaxLength(120)
  nama: string;

  @IsIn(ROLES)
  role: Role;
}

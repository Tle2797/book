import { IsEnum, IsOptional } from 'class-validator';
import { RegisterDto } from '../../auth/dto/register.dto';
import { Role } from '../../common/enums';

export class AdminCreateUserDto extends RegisterDto {
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}

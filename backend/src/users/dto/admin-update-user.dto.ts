import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { Role } from '../../common/enums';
import { UpdateProfileDto } from './update-profile.dto';

export class AdminUpdateUserDto extends UpdateProfileDto {
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

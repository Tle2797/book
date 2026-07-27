import { Role } from '../../common/enums';

export interface JwtPayload {
  sub: number;
  username: string;
  role: Role;
}

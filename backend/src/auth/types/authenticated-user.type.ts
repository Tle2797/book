import { Role } from '../../common/enums';

export interface AuthenticatedUser {
  id: number;
  name: string;
  username: string;
  email: string;
  phone: string | null;
  profileImage: string | null;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

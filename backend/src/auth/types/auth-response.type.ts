import { AuthenticatedUser } from './authenticated-user.type';

export interface RegisterResponse {
  message: string;
  user: AuthenticatedUser;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: AuthenticatedUser;
}

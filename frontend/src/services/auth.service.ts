import { api } from "@/lib/api";
import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from "@/types/auth";

export const authService = {
  async register(payload: RegisterRequest): Promise<RegisterResponse> {
    const response = await api.post<RegisterResponse>("/auth/register", payload);
    return response.data;
  },

  async login(payload: LoginRequest): Promise<LoginResponse> {
    const response = await api.post<LoginResponse>("/auth/login", payload);
    return response.data;
  },

  async me(): Promise<AuthUser> {
    const response = await api.get<AuthUser>("/auth/me");
    return response.data;
  },

  async forgotPassword(
    email: string,
  ): Promise<{ message: string; expiresIn: number }> {
    const response = await api.post<{ message: string; expiresIn: number }>(
      "/auth/forgot-password",
      { email },
    );
    return response.data;
  },

  async verifyPasswordResetOtp(
    email: string,
    otp: string,
  ): Promise<{ resetToken: string }> {
    const response = await api.post<{ resetToken: string }>(
      "/auth/verify-password-reset-otp",
      { email, otp },
    );
    return response.data;
  },

  async resetPassword(payload: {
    token: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ message: string }> {
    const response = await api.post<{ message: string }>(
      "/auth/reset-password",
      payload,
    );
    return response.data;
  },
};

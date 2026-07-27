import { api } from "@/lib/api";
import type { AuthUser } from "@/types/auth";

export const userService = {
  async getProfile(): Promise<AuthUser> {
    const response = await api.get<AuthUser>("/users/profile");
    return response.data;
  },

  async updateProfile(payload: {
    name?: string;
    email?: string;
    phone?: string;
  }): Promise<AuthUser> {
    const response = await api.patch<AuthUser>("/users/profile", payload);
    return response.data;
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ message: string }> {
    const response = await api.patch<{ message: string }>(
      "/users/change-password",
      payload,
    );
    return response.data;
  },
  async uploadProfileImage(file: File): Promise<AuthUser> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post<AuthUser>(
      "/users/profile-image",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return response.data;
  },

  async removeProfileImage(): Promise<AuthUser> {
    const response = await api.delete<AuthUser>("/users/profile-image");
    return response.data;
  },
};

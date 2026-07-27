import { api } from "@/lib/api";
import type {
  AdminUserDetail,
  AdminUserQuery,
  AdminUsersResponse,
  AdminResetUserPasswordRequest,
  AdminUpdateUserRequest,
  AdminCreateUserRequest,
} from "@/types/admin-user";
import type { AuthUser, Role } from "@/types/auth";

export const adminUserService = {
  async create(payload: AdminCreateUserRequest): Promise<AuthUser> {
    const response = await api.post<AuthUser>("/admin/users", payload);
    return response.data;
  },

  async findAll(query: AdminUserQuery): Promise<AdminUsersResponse> {
    const response = await api.get<AdminUsersResponse>("/admin/users", {
      params: query,
    });
    return response.data;
  },

  async findOne(id: number): Promise<AdminUserDetail> {
    const response = await api.get<AdminUserDetail>(`/admin/users/${id}`);
    return response.data;
  },

  async updateStatus(id: number, isActive: boolean): Promise<AuthUser> {
    const response = await api.patch<AuthUser>(`/admin/users/${id}/status`, {
      isActive,
    });
    return response.data;
  },

  async updateRole(id: number, role: Role): Promise<AuthUser> {
    const response = await api.patch<AuthUser>(`/admin/users/${id}/role`, {
      role,
    });
    return response.data;
  },

  async update(
    id: number,
    payload: AdminUpdateUserRequest,
  ): Promise<AuthUser> {
    const response = await api.patch<AuthUser>(`/admin/users/${id}`, payload);
    return response.data;
  },

  async resetPassword(
    id: number,
    payload: AdminResetUserPasswordRequest,
  ): Promise<{ message: string }> {
    const response = await api.patch<{ message: string }>(
      `/admin/users/${id}/password`,
      payload,
    );
    return response.data;
  },

  async remove(id: number): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(
      `/admin/users/${id}`,
    );
    return response.data;
  },
};

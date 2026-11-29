import { apiClient } from "./apiClient";

// Usuários que entram no dashboard pelo cliente (multi-cliente). Só o
// administrador cria e remove.
export interface ClientUser {
  id: number;
  email: string;
  name: string;
  lastLoginAt: string | null;
}

export interface NewClientUser {
  name: string;
  email: string;
  password: string;
}

export const MIN_PASSWORD_LENGTH = 12;

export const clientUsersService = {
  async list(clientId: number): Promise<ClientUser[]> {
    const response = await apiClient.get<{ data: ClientUser[] }>(
      `/api/v1/clients/${clientId}/users`,
    );

    return response.data;
  },

  create(clientId: number, user: NewClientUser): Promise<ClientUser> {
    return apiClient.post<ClientUser>(`/api/v1/clients/${clientId}/users`, user);
  },

  remove(clientId: number, userId: number): Promise<void> {
    return apiClient.delete<void>(`/api/v1/clients/${clientId}/users/${userId}`);
  },
};

import { api } from "./api";

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  dateOfBirth: string;
  nationality: string;
  phone: string;
}

export interface AuthResponse {
  userId: string;
  passportId?: string;
  accessToken: string;
  refreshToken: string;
  user: {
    userId: string;
    email: string;
    fullName: string;
    dateOfBirth: string;
    nationality: string;
    phone: string;
    isVerified: boolean;
  };
}

export const authService = {
  register: (payload: RegisterPayload) =>
    api.post<AuthResponse>("/auth/register", payload).then((r) => r.data),

  login: (email: string, password: string) =>
    api.post<AuthResponse>("/auth/login", { email, password }).then((r) => r.data),

  refresh: (refreshToken: string) =>
    api.post<{ accessToken: string }>("/auth/refresh", { refreshToken }).then((r) => r.data),

  logout: (refreshToken: string) =>
    api.post("/auth/logout", { refreshToken }),
};

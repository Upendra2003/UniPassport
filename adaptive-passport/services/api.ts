import axios, { InternalAxiosRequestConfig, AxiosResponse, AxiosError } from "axios";
import * as SecureStore from "expo-secure-store";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:5000";

export const api = axios.create({ baseURL: BASE_URL, timeout: 15000 });

// Attach Bearer token
api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await SecureStore.getItemAsync("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 401 → refresh → retry once; 422 and 429 → structured errors
api.interceptors.response.use(
  (res: AxiosResponse) => res,
  async (error: AxiosError<any>) => {
    const original = error.config as any;
    const status   = error.response?.status;

    // Refresh token on 401
    if (status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = await SecureStore.getItemAsync("refreshToken");
        const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
        await SecureStore.setItemAsync("accessToken", data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        await SecureStore.deleteItemAsync("accessToken");
        await SecureStore.deleteItemAsync("refreshToken");
      }
    }

    // Surface 422 field errors as a structured property
    if (status === 422 && error.response?.data?.errors) {
      const fieldErrors: Record<string, string> = {};
      for (const e of error.response.data.errors) {
        fieldErrors[e.field] = e.message;
      }
      (error as any).fieldErrors = fieldErrors;
    }

    // Surface 429 rate-limit info
    if (status === 429) {
      const retryAfter = error.response?.data?.retryAfter ?? 60;
      (error as any).rateLimited = true;
      (error as any).retryAfter = retryAfter;
    }

    return Promise.reject(error);
  }
);

import { api } from "./api";

export const passportService = {
  getPassport: () => api.get("/passport/me").then((r) => r.data),
  getCompliance: (code: string) => api.get(`/compliance/${code}`).then((r) => r.data),
  getQR: (passportId: string) => api.get(`/passport/qr/${passportId}`).then((r) => r.data),
};

import { create } from "zustand";
import { api } from "@/services/api";

export interface VisaDocument {
  type: string;
  url: string | null;
  verified: boolean;
  uploadedAt: string | null;
}

export interface ApprovalEvent {
  action: string;
  by: string;
  timestamp: string;
  note: string;
}

export interface Visa {
  _id: string;
  passportId: string;
  destinationCountry: string;
  countryLabel: string;
  flag: string;
  visaType: string;
  status: "pending" | "approved" | "rejected" | "expired" | "cancelled";
  issueDate: string | null;
  expiryDate: string | null;
  stayDuration: number;
  documents: VisaDocument[];
  approvalHistory: ApprovalEvent[];
  gtcsAtApplication: number;
  estimatedProcessingDays: number;
  daysRemaining: number | null;
  createdAt: string;
}

interface VisaState {
  visas: Visa[];
  currentVisa: Visa | null;
  isLoading: boolean;
  error: string | null;
  fetchVisas: () => Promise<void>;
  applyVisa: (countryCode: string, visaType: string) => Promise<string | null>;
  fetchVisaById: (id: string) => Promise<void>;
  cancelVisa: (id: string) => Promise<void>;
}

export const useVisaStore = create<VisaState>((set, get) => ({
  visas: [],
  currentVisa: null,
  isLoading: false,
  error: null,

  fetchVisas: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get("/visa/list");
      set({ visas: data, isLoading: false });
    } catch (e: any) {
      set({ error: e?.response?.data?.error ?? "Failed to load visas", isLoading: false });
    }
  },

  applyVisa: async (countryCode, visaType) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.post("/visa/apply", {
        destinationCountry: countryCode,
        visaType,
        documents: [],
      });
      set({ isLoading: false });
      get().fetchVisas();
      return data.visaId as string;
    } catch (e: any) {
      set({ error: e?.response?.data?.error ?? "Application failed", isLoading: false });
      return null;
    }
  },

  fetchVisaById: async (id) => {
    set({ isLoading: true });
    try {
      const { data } = await api.get(`/visa/${id}`);
      set({ currentVisa: data, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  cancelVisa: async (id) => {
    try {
      await api.delete(`/visa/${id}/cancel`);
      await get().fetchVisas();
    } catch (e: any) {
      set({ error: e?.response?.data?.error ?? "Cancel failed" });
    }
  },
}));

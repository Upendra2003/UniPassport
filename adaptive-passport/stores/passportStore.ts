import { create } from "zustand";
import { passportService } from "@/services/passportService";

export interface Badge {
  id: string;
  label: string;
  color: string;
}

export interface CountryTheme {
  primary: string;
  bg: string;
  text: string;
  accent: string;
}

export interface ComplianceRules {
  country: string;
  label: string;
  flag: string;
  theme: CountryTheme;
  language: string;
  verification_mode: string;
  stay_duration: number;
  required_checks: string[];
  visible_fields: string[];
  hidden_fields: string[];
  badges: Badge[];
  translations: Record<string, string>;
}

export interface PassportData {
  passportId: string;
  type: string;
  issueDate: string;
  expiryDate: string;
  status: string;
  hasFace: boolean;
  hasFingerprint: boolean;
  fullName: string;
  nationality: string;
  dateOfBirth: string;
  email: string;
}

interface PassportState {
  passport: PassportData | null;
  destinationCountry: string | null;
  complianceRules: ComplianceRules | null;
  gtcsScore: number;
  loading: boolean;
  fetchPassport: () => Promise<void>;
  setDestination: (code: string | null) => void;
  fetchCompliance: (code: string) => Promise<void>;
}

export const usePassportStore = create<PassportState>((set, get) => ({
  passport: null,
  destinationCountry: null,
  complianceRules: null,
  gtcsScore: 82,
  loading: false,

  fetchPassport: async () => {
    set({ loading: true });
    try {
      const data = await passportService.getPassport();
      set({ passport: data, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  setDestination: (code) => {
    set({ destinationCountry: code, complianceRules: null });
    if (code) get().fetchCompliance(code);
  },

  fetchCompliance: async (code) => {
    try {
      const rules = await passportService.getCompliance(code);
      set({ complianceRules: rules });
    } catch {
      set({ complianceRules: null });
    }
  },
}));

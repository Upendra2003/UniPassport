import { create } from "zustand";
import { passportService } from "@/services/passportService";
import * as SecureStore from "expo-secure-store";

const PHOTO_STORE_KEY = "profile_photo_uri";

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
  minGtcsScore: number;
  privacy_level: "standard" | "gdpr" | "minimal";
  required_checks: string[];
  visible_fields: string[];
  hidden_fields: string[];
  required_docs: string[];
  badges: Badge[];
  translations: Record<string, string>;
  entry_requirements: string;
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

export interface GtcsBreakdownItem {
  key: string;
  label: string;
  points: number;
  earned: boolean;
  sign: "+" | "-";
  actual: number;
}

export interface GtcsHistoryItem {
  date: string;
  score: number;
}

export interface GtcsData {
  score: number;
  breakdown: GtcsBreakdownItem[];
  history: GtcsHistoryItem[];
}

export interface ComplianceCheckResult {
  passed: boolean;
  score: number;
  failed: { check: string; message: string }[];
  message: string;
  minGtcsScore: number;
  countryLabel: string;
  countryFlag: string;
  privacyLevel: string;
  entryRequirements: string;
}

interface PassportState {
  passport: PassportData | null;
  destinationCountry: string | null;
  complianceRules: ComplianceRules | null;
  gtcsScore: number;
  gtcsData: GtcsData | null;
  loading: boolean;
  profilePhotoUri: string | null;
  setProfilePhotoUri: (uri: string | null) => void;
  loadProfilePhoto: () => Promise<void>;
  fetchPassport: () => Promise<void>;
  setDestination: (code: string | null) => void;
  fetchCompliance: (code: string) => Promise<void>;
  fetchGtcs: () => Promise<void>;
  checkCompliance: (country: string) => Promise<ComplianceCheckResult | null>;
}

export const usePassportStore = create<PassportState>((set, get) => ({
  passport: null,
  destinationCountry: null,
  complianceRules: null,
  gtcsScore: 82,
  gtcsData: null,
  loading: false,
  profilePhotoUri: null,
  setProfilePhotoUri: (uri) => {
    set({ profilePhotoUri: uri });
    if (uri) SecureStore.setItemAsync(PHOTO_STORE_KEY, uri).catch(() => {});
    else     SecureStore.deleteItemAsync(PHOTO_STORE_KEY).catch(() => {});
  },
  loadProfilePhoto: async () => {
    try {
      const uri = await SecureStore.getItemAsync(PHOTO_STORE_KEY);
      if (uri) set({ profilePhotoUri: uri });
    } catch {}
  },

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

  fetchGtcs: async () => {
    try {
      const data: GtcsData = await passportService.getGtcs();
      set({ gtcsData: data, gtcsScore: data.score });
    } catch {
      // keep existing score on error
    }
  },

  checkCompliance: async (country) => {
    try {
      return await passportService.checkCompliance(country) as ComplianceCheckResult;
    } catch {
      return null;
    }
  },
}));

import { api } from "./api";

export interface UserProfile {
  userId: string;
  fullName: string;
  email: string;
  dateOfBirth: string;
  nationality: string;
  phone: string;
  homeAddress: string;
}

export interface PassportProfile {
  passportId: string;
  type: string;
  status: string;
  issueDate: string;
  expiryDate: string;
  hasFace: boolean;
  hasFingerprint: boolean;
}

export interface BiometricStatus {
  faceVerified: boolean;
  fingerprintEnrolled: boolean;
  lastVerified: string | null;
}

export interface TravelEntry {
  country: string;
  countryLabel: string;
  flag: string;
  visaType: string;
  entryDate: string;
  exitDate: string;
  nightsStayed: number;
  port: string;
  status: string;
}

export interface ProfileData {
  user: UserProfile;
  passport: PassportProfile;
  biometricStatus: BiometricStatus;
  travelHistory: TravelEntry[];
}

export interface DocumentItem {
  _id: string;
  visaId: string;
  visaCountry: string;
  visaCountryCode: string;
  visaType: string;
  type: string;
  url: string | null;
  verified: boolean;
  uploadedAt: string | null;
}

export const profileService = {
  getProfile:    () => api.get("/profile/me").then((r) => r.data as ProfileData),
  updateProfile: (data: Partial<Pick<UserProfile, "fullName" | "phone" | "homeAddress">>) =>
    api.put("/profile/me", data).then((r) => r.data as UserProfile),
  getTravelHistory: () => api.get("/profile/travel-history").then((r) => r.data as TravelEntry[]),
  getDocuments:  () => api.get("/documents/list").then((r) => r.data as DocumentItem[]),
  deleteDocument:(id: string) => api.delete(`/documents/${id}`).then((r) => r.data),
};

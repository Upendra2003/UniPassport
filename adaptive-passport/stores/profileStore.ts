import { create } from "zustand";
import {
  profileService,
  type ProfileData,
  type DocumentItem,
  type UserProfile,
} from "@/services/profileService";

interface ProfileState {
  profile: ProfileData | null;
  documents: DocumentItem[];
  loading: boolean;
  fetchProfile: () => Promise<void>;
  updateProfile: (
    data: Partial<Pick<UserProfile, "fullName" | "phone" | "homeAddress">>
  ) => Promise<boolean>;
  fetchDocuments: () => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  profile: null,
  documents: [],
  loading: false,

  fetchProfile: async () => {
    set({ loading: true });
    try {
      const data = await profileService.getProfile();
      set({ profile: data, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  updateProfile: async (data) => {
    try {
      const updated = await profileService.updateProfile(data);
      set((state) => ({
        profile: state.profile
          ? { ...state.profile, user: { ...state.profile.user, ...updated } }
          : null,
      }));
      return true;
    } catch {
      return false;
    }
  },

  fetchDocuments: async () => {
    try {
      const docs = await profileService.getDocuments();
      set({ documents: docs });
    } catch {}
  },

  deleteDocument: async (id) => {
    try {
      await profileService.deleteDocument(id);
      set((state) => ({
        documents: state.documents.filter((d) => d._id !== id),
      }));
    } catch {}
  },
}));

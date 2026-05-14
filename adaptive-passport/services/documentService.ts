import * as ImagePicker from "expo-image-picker";
import { api } from "./api";

export interface UploadResult {
  url: string;
  verified: boolean;
}

export const documentService = {
  async pickFromGallery(): Promise<string | null> {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return null;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaType.Images,
      base64: true,
      quality: 0.6,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (result.canceled || !result.assets[0]?.base64) return null;
    return result.assets[0].base64;
  },

  async captureFromCamera(): Promise<string | null> {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") return null;
    const result = await ImagePicker.launchCameraAsync({
      base64: true,
      quality: 0.6,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (result.canceled || !result.assets[0]?.base64) return null;
    return result.assets[0].base64;
  },

  async uploadDocument(
    visaId: string,
    documentType: string,
    base64: string,
    onProgress: (p: number) => void
  ): Promise<UploadResult> {
    const { data } = await api.post(
      "/visa/upload-document",
      { visaId, documentType, fileBase64: base64, fileName: `${documentType.replace(/\s+/g, "_")}.jpg` },
      { onUploadProgress: (e) => { if (e.total) onProgress(Math.round((e.loaded / e.total) * 100)); } }
    );
    return data;
  },
};

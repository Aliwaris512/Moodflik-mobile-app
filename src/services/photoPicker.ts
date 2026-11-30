import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { profileService } from '@/services/repositories';

/**
 * Android may kill and restart the app while the system crop screen is open, which loses the picked
 * photo: the crop screen "goes back" and nothing is uploaded. The picker keeps the result, so we note
 * what the photo was for before opening it and finish the upload when the app comes back.
 */
const KEY = 'moodflik.pendingPhoto';

export type PhotoPurpose = 'profile photo' | 'cover photo';

export async function markPendingPhoto(purpose: PhotoPurpose) {
  if (Platform.OS !== 'android') return;
  await SecureStore.setItemAsync(KEY, purpose).catch(() => undefined);
}

export async function clearPendingPhoto() {
  if (Platform.OS !== 'android') return;
  await SecureStore.deleteItemAsync(KEY).catch(() => undefined);
}

/** Uploads a photo the picker finished while the app was gone. Resolves to what it was for, if any. */
export async function recoverPendingPhoto(userId: string): Promise<PhotoPurpose | null> {
  if (Platform.OS !== 'android') return null;
  const purpose = (await SecureStore.getItemAsync(KEY).catch(() => null)) as PhotoPurpose | null;
  if (!purpose) return null;
  await clearPendingPhoto();
  try {
    const pending = await ImagePicker.getPendingResultAsync();
    if (!pending || 'code' in pending || pending.canceled || !pending.assets?.[0]) return null;
    const asset = pending.assets[0];
    const file = { uri: asset.uri, fileName: asset.fileName, mimeType: asset.mimeType };
    if (purpose === 'cover photo') await profileService.uploadCover(userId, file);
    else await profileService.uploadAvatar(userId, file);
    return purpose;
  } catch (reason: unknown) {
    console.error('Unable to finish the photo upload', reason);
    return null;
  }
}

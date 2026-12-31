// Penyimpanan di HP (database SQLite bawaan aplikasi).
import Storage from 'expo-sqlite/kv-store';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
export const muat = () => Storage.getItemSync('data');
export const simpan = (isi: string) => Storage.setItemSync('data', isi);
export async function bagikanFile(nama: string, isi: string) {
  const f = new File(Paths.cache, nama);
  if (f.exists) f.delete();
  f.create(); f.write(isi);
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Simpan cadangan' });
}
export async function pilihFile(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return r.canceled ? null : await new File(r.assets[0].uri).text();
}

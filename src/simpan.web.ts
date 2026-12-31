// Versi browser, hanya untuk mencoba tampilan di laptop.
import * as DocumentPicker from 'expo-document-picker';
export const muat = () => localStorage.getItem('data');
export const simpan = (isi: string) => localStorage.setItem('data', isi);
export async function bagikanFile(nama: string, isi: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([isi], { type: 'application/json' })); a.download = nama; a.click();
}
export async function pilihFile(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*', base64: false });
  return r.canceled ? null : await r.assets[0].file!.text();
}

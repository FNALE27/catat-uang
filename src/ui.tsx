import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
export const W = { tua: '#00382f', aksen: '#c5f04a', lembut: '#eaf2ee', garis: '#c9d6d0', teks: '#14231f', redup: '#4c5f58', latar: '#ffffff', awas: '#a62b14' };
export const g = StyleSheet.create({
  teks: { fontSize: 16, color: W.teks }, kecil: { fontSize: 14, color: W.redup }, judul: { fontSize: 18, fontWeight: '700', color: W.teks },
  angka: { fontVariant: ['tabular-nums'] }, baris: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  isian: { minHeight: 48, borderWidth: 1, borderColor: W.redup, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: W.teks, backgroundColor: W.latar },
});
type T = { label: string; onPress: () => void; utama?: boolean; pilih?: boolean; teks?: boolean; bahaya?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; gayaTeks?: StyleProp<TextStyle>; a11y?: string };
export function Tombol({ label, onPress, utama, pilih, teks, bahaya, disabled, style, gayaTeks, a11y }: T) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} accessibilityState={{ disabled: !!disabled, selected: pilih }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 10, paddingHorizontal: teks ? 8 : 14, paddingVertical: 8, borderWidth: teks ? 0 : 1, borderColor: utama || pilih ? W.tua : W.garis, backgroundColor: utama || pilih ? W.tua : teks ? 'transparent' : W.latar, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }, style]}>
      <Text style={[{ fontSize: 15, fontWeight: '600', color: utama || pilih ? '#fff' : bahaya ? W.awas : W.tua, textAlign: 'center' }, gayaTeks]}>{label}</Text>
    </Pressable>
  );
}
// Tekan dua kali untuk tindakan yang tidak bisa dibatalkan.
export function TombolYakin({ label, yakin, onPress }: { label: string; yakin: string; onPress: () => void }) {
  const [siap, set] = useState(false);
  return <Tombol teks bahaya label={siap ? yakin : label} onPress={() => { if (siap) { set(false); onPress(); } else { set(true); setTimeout(() => set(false), 4000); } }} />;
}
export const Kecil = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => <Text style={[g.kecil, style]}>{children}</Text>;

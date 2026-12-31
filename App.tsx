import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { KOSONG, periksaData, type Data } from './src/buku.ts';
import Chat from './src/Chat';
import Laporan from './src/Laporan';
import LayarDompet from './src/LayarDompet';
import { muat, simpan } from './src/simpan';
import { W, g } from './src/ui';

const LAYAR = ['Chat', 'Dompet', 'Laporan'] as const;
type Layar = (typeof LAYAR)[number];
function awal(): { data: Data; rusak: boolean } {
  try { const s = muat(); if (!s) return { data: KOSONG, rusak: false }; const d = JSON.parse(s); return periksaData(d) ? { data: KOSONG, rusak: true } : { data: d, rusak: false }; }
  catch { return { data: KOSONG, rusak: true }; }
}

export default function App() {
  const [mulai] = useState(awal);
  const [data, setData] = useState(mulai.data);
  const [layar, setLayar] = useState<Layar>('Chat');
  const [isi, setIsi] = useState('');
  const [gagal, setGagal] = useState('');
  useEffect(() => { const s = BackHandler.addEventListener('hardwareBackPress', () => { if (layar === 'Chat') return false; setLayar('Chat'); return true; }); return () => s.remove(); }, [layar]);
  // Simpan dulu, baru tampilkan. Kalau gagal disimpan, layar tidak berubah.
  const ubahData = (d: Data) => {
    try { simpan(JSON.stringify(d)); setData(d); setGagal(''); return true; }
    catch { setGagal('Gagal menyimpan. Cek sisa memori HP, lalu coba lagi.'); return false; }
  };
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1, backgroundColor: W.tua }} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: W.latar }}>
          <View style={{ backgroundColor: W.tua, paddingHorizontal: 16, paddingVertical: 12 }}><Text accessibilityRole="header" style={{ color: W.aksen, fontSize: 18, fontWeight: '700' }}>Catat Uang</Text></View>
          {!!gagal && <Text accessibilityRole="alert" style={[g.teks, { color: '#fff', backgroundColor: W.awas, padding: 12 }]}>{gagal}</Text>}
          {mulai.rusak
            ? <View style={{ flex: 1, padding: 20 }}><Text style={g.teks}>Data tidak bisa dibuka. Aplikasi berhenti di sini supaya data lama tidak tertimpa. Tutup lalu buka lagi aplikasinya. Jangan hapus aplikasinya, karena datanya ikut hilang.</Text></View>
            : <View style={{ flex: 1 }}>
                <View style={{ flex: 1, display: layar === 'Chat' ? 'flex' : 'none' }}><Chat data={data} ubahData={ubahData} isi={isi} setIsi={setIsi} /></View>
                {layar === 'Dompet' && <LayarDompet data={data} ubahData={ubahData} keChat={s => { setIsi(s); setLayar('Chat'); }} />}
                {layar === 'Laporan' && <Laporan data={data} />}
              </View>}
          <SafeAreaView edges={['bottom']} style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: W.garis }}>
            {LAYAR.map(l => <Pressable key={l} accessibilityRole="tab" accessibilityState={{ selected: layar === l }} onPress={() => setLayar(l)} style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderTopWidth: 3, borderColor: layar === l ? W.tua : 'transparent' }}><Text style={{ fontSize: 15, fontWeight: layar === l ? '700' : '500', color: layar === l ? W.tua : W.redup }}>{l}</Text></Pressable>)}
          </SafeAreaView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

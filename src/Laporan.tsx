import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { laporan, rp, type Data, type Tx } from './buku.ts';
import { geserBulan, iso, namaBulan, tglPendek } from './tanggal.ts';
import { Kecil, Tombol, W, g } from './ui';

const Baris = ({ a, b, tebal }: { a: string; b: string; tebal?: boolean }) => <View style={g.baris}><Text style={[g.teks, { flexShrink: 1 }, tebal && { fontWeight: '700' }]}>{a}</Text><Text style={[g.teks, g.angka, tebal && { fontWeight: '700' }]}>{b}</Text></View>;
const plus = (n: number) => (n > 0 ? '+' : '') + rp(n);

function Kategori({ judul, isi, total, kosong }: { judul: string; isi: { nama: string; total: number; tx: Tx[] }[]; total: number; kosong: string }) {
  const [buka, setBuka] = useState('');
  return (
    <View style={{ gap: 4 }}>
      <Text style={g.judul}>{judul}</Text>
      {!isi.length && <Kecil>{kosong}</Kecil>}
      {isi.map(k => (
        <View key={k.nama}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: buka === k.nama }} onPress={() => setBuka(buka === k.nama ? '' : k.nama)} style={{ minHeight: 48, paddingVertical: 8, gap: 6 }}>
            <View style={g.baris}><Text style={[g.teks, { flexShrink: 1 }]}>{k.nama} {buka === k.nama ? '▴' : '▾'}</Text><Text style={[g.teks, g.angka]}>{rp(k.total)}  ({(k.total / total * 100).toFixed(1).replace('.', ',')}%)</Text></View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: W.lembut }}><View style={{ height: 6, borderRadius: 3, backgroundColor: W.tua, width: `${Math.max(1, k.total / total * 100)}%` }} /></View>
          </Pressable>
          {buka === k.nama && <View style={{ paddingLeft: 12, paddingBottom: 8, gap: 8 }}>{k.tx.map(t => <View key={t.id} style={g.baris}><View style={{ flexShrink: 1 }}><Text style={g.teks}>{t.ket}</Text><Kecil>{tglPendek(t.tgl)}</Kecil></View><Text style={[g.teks, g.angka]}>{rp(t.nominal)}</Text></View>)}</View>}
        </View>
      ))}
    </View>
  );
}

export default function Laporan({ data }: { data: Data }) {
  const ini = iso(new Date()).slice(0, 7);
  const [bulan, setBulan] = useState(ini);
  const l = useMemo(() => laporan(data, bulan), [data, bulan]);
  const kotak = { backgroundColor: W.lembut, borderRadius: 14, padding: 14, gap: 8 };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 32 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Tombol label="‹" a11y="Bulan sebelumnya" gayaTeks={{ fontSize: 22 }} onPress={() => setBulan(geserBulan(bulan, -1))} />
        <Text style={[g.judul, { fontSize: 20 }]}>{namaBulan(bulan)}</Text>
        <Tombol label="›" a11y="Bulan berikutnya" gayaTeks={{ fontSize: 22 }} disabled={bulan >= ini} onPress={() => setBulan(geserBulan(bulan, 1))} />
      </View>
      <View style={kotak}>
        <Baris a="Uang masuk" b={rp(l.masuk)} /><Baris a="Uang keluar" b={rp(l.keluar)} />
        <View style={{ height: 1, backgroundColor: W.garis }} />
        <Baris tebal a="Selisih" b={plus(l.masuk - l.keluar)} />
      </View>
      <Kategori key={'k' + bulan} judul="Uang keluar per kategori" isi={l.katKeluar} total={l.keluar} kosong="Belum ada uang keluar di bulan ini." />
      <Kategori key={'m' + bulan} judul="Uang masuk per kategori" isi={l.katMasuk} total={l.masuk} kosong="Belum ada uang masuk di bulan ini." />
      <View style={{ gap: 12 }}>
        <Text style={g.judul}>Pergerakan saldo</Text>
        {!l.dompet.length && <Kecil>Belum ada dompet di bulan ini.</Kecil>}
        {!!l.dompet.length && <View style={kotak}>
          <Text style={[g.teks, { fontWeight: '700' }]}>Semua dompet</Text>
          <Baris a="Saldo awal" b={rp(l.awal)} /><Baris a="Uang masuk" b={plus(l.masuk)} /><Baris a="Uang keluar" b={rp(-l.keluar)} />
          {!!l.pinjam && <Baris a="Pinjaman diterima" b={plus(l.pinjam)} />}{!!l.lunas && <Baris a="Pinjaman dibayar" b={rp(-l.lunas)} />}
          <Baris tebal a="Saldo akhir" b={rp(l.akhir)} />
          {l.dompet.some(r => r.d.jenis === 'cc') && <Kecil>Tagihan kartu kredit dihitung sebagai saldo negatif.</Kecil>}
        </View>}
        {l.dompet.map(r => <View key={r.d.id} style={{ gap: 4, borderBottomWidth: 1, borderColor: W.garis, paddingBottom: 12 }}>
          <Text style={[g.teks, { fontWeight: '700' }]}>{r.d.nama}</Text>
          <Baris a={r.buka ? `Saldo awal, dibuka ${tglPendek(r.d.tglAwal)}` : 'Saldo awal'} b={rp(r.awal)} />
          {!!r.masuk && <Baris a="Masuk" b={plus(r.masuk)} />}{!!r.keluar && <Baris a="Keluar" b={rp(-r.keluar)} />}{!!r.pindah && <Baris a="Pindah uang" b={plus(r.pindah)} />}{!!r.pinjaman && <Baris a="Pinjaman" b={plus(r.pinjaman)} />}
          <Baris tebal a="Saldo akhir" b={rp(r.akhir)} />
        </View>)}
      </View>
    </ScrollView>
  );
}

import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { angkaDari, tanggalDari } from './baca.ts';
import { LABEL_JENIS, kenaliNama, type Jenis } from './bank.ts';
import { bertanda, periksaData, rp, saldo, semuaTx, type Data, type Dompet } from './buku.ts';
import { bagikanFile, pilihFile } from './simpan';
import { iso, tglPendek } from './tanggal.ts';
import { Kecil, Tombol, TombolYakin, W, g } from './ui';

const tulisTgl = (t: string) => { const [y, m, d] = t.split('-').map(Number); return `${d}/${m}/${y}`; };
export default function LayarDompet({ data, ubahData, keChat }: { data: Data; ubahData: (d: Data) => boolean; keChat: (isi: string) => void }) {
  const [form, setForm] = useState<{ id?: string; nama: string; jenis: Jenis; saldo: string; tgl: string } | null>(null);
  const [salah, setSalah] = useState('');
  const [atur, setAtur] = useState(false);
  const [info, setInfo] = useState('');
  const [pulih, setPulih] = useState<Data | null>(null);
  const semua = useMemo(() => semuaTx(data), [data]);
  const total = data.dompet.filter(d => d.jenis !== 'cc').reduce((s, d) => s + saldo(d, semua), 0);
  const tagihan = data.dompet.filter(d => d.jenis === 'cc').reduce((s, d) => s - saldo(d, semua), 0) || 0;
  const dipakai = (id: string) => data.tx.some(t => t.dari === id || t.ke === id) || data.cocok.some(c => c.dompet === id);
  const kenal = form && !form.id && form.nama.trim() ? kenaliNama(form.nama, form.jenis) : null;
  const buka = (d?: Dompet) => { setSalah(''); setForm(d ? { id: d.id, nama: d.nama, jenis: d.jenis, saldo: String(d.saldoAwal), tgl: tulisTgl(d.tglAwal) } : { nama: '', jenis: 'bank', saldo: '', tgl: tulisTgl(iso(new Date())) }); };

  function simpan() {
    if (!form) return;
    const n = angkaDari(form.saldo), t = tanggalDari(form.tgl, iso(new Date()));
    const k = form.id ? { nama: form.nama.trim(), alias: [] as string[] } : kenaliNama(form.nama.trim() || (form.jenis === 'cc' || form.jenis === 'tunai' ? '' : '?'), form.jenis);
    if (!k.nama || k.nama === '?') return setSalah('Isi nama dompetnya dulu.');
    if (data.dompet.some(d => d.id !== form.id && d.nama.toLowerCase() === k.nama.toLowerCase())) return setSalah(`${k.nama} sudah ada. Beri tambahan nama, misalnya "BCA Bisnis".`);
    if (n === null) return setSalah('Saldo awal belum terbaca. Contoh: 5jt atau 5.000.000.');
    if (!t || !form.tgl.trim()) return setSalah('Tanggal belum terbaca atau belum lewat. Contoh: 10/12/2026.');
    if (form.id && (data.tx.some(x => (x.dari === form.id || x.ke === form.id) && x.tgl < t) || data.cocok.some(c => c.dompet === form.id && c.tgl < t))) return setSalah(`Dompet ini sudah punya transaksi sebelum ${tglPendek(t)}. Pilih tanggal yang lebih awal.`);
    const dompet = form.id
      ? data.dompet.map(d => (d.id === form.id ? { ...d, nama: k.nama, saldoAwal: n, tglAwal: t } : d))
      : [...data.dompet, { id: Date.now().toString(36), nama: k.nama, alias: k.alias, jenis: form.jenis, saldoAwal: n, tglAwal: t }];
    if (ubahData({ ...data, dompet })) setForm(null);
  }
  async function cadangkan() { setInfo(''); try { await bagikanFile(`catat-uang-${iso(new Date())}.json`, JSON.stringify(data)); } catch { setInfo('Cadangan belum tersimpan. Coba lagi.'); } }
  async function pulihkan() {
    setInfo(''); setPulih(null);
    try {
      const isi = await pilihFile(); if (isi === null) return;
      let d; try { d = JSON.parse(isi); } catch { return setInfo('File ini bukan cadangan Catat Uang.'); }
      const e = periksaData(d); if (e) return setInfo(e);
      setPulih(d);
    } catch { setInfo('File belum bisa dibuka. Coba lagi.'); }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <View style={[g.baris, { alignItems: 'center' }]}>
        <View><Kecil>Total uang</Kecil><Text style={[g.angka, { fontSize: 30, fontWeight: '700', color: W.teks }]}>{rp(total)}</Text>{data.dompet.some(d => d.jenis === 'cc') && <Kecil style={g.angka}>Tagihan kartu kredit {rp(tagihan)}</Kecil>}</View>
        <Tombol label="⚙ Data" a11y="Pengaturan dan cadangan data" pilih={atur} onPress={() => setAtur(!atur)} />
      </View>
      {atur && <View style={x.kotak}>
        <Text style={g.judul}>Cadangan data</Text>
        <Kecil>Data hanya tersimpan di HP ini dan ikut hilang kalau aplikasinya dihapus. Simpan cadangan ke Google Drive secara rutin.</Kecil>
        {pulih
          ? <><Text style={g.teks}>File ini berisi {pulih.dompet.length} dompet dan {pulih.tx.length} transaksi. Semua data di HP ini akan diganti.</Text><View style={x.opsi}><Tombol utama label="Ganti dengan cadangan" onPress={() => { if (ubahData(pulih)) { setPulih(null); setInfo('Cadangan sudah dipulihkan.'); } }} /><Tombol label="Batal" onPress={() => setPulih(null)} /></View></>
          : <View style={x.opsi}><Tombol utama label="Simpan cadangan" onPress={cadangkan} /><Tombol label="Pulihkan" onPress={pulihkan} /></View>}
        {!!info && <Text style={g.teks}>{info}</Text>}
      </View>}
      {data.dompet.map(d => form?.id === d.id ? null : (
        <View key={d.id} style={x.dompet}>
          <View style={g.baris}><View style={{ flex: 1, minWidth: 150 }}><Text style={[g.teks, { fontWeight: '600' }]}>{d.nama}</Text><Kecil>{LABEL_JENIS[d.jenis]}</Kecil></View><Text style={[g.teks, g.angka, { fontWeight: '700' }]}>{rp(bertanda(d, saldo(d, semua)))}</Text></View>
          <View style={[x.opsi, { gap: 0, marginLeft: -8 }]}><Tombol teks label={d.jenis === 'cc' ? 'Cocokkan tagihan' : 'Cocokkan saldo'} onPress={() => keChat(`saldo ${d.alias[0] || d.nama} sekarang `)} /><Tombol teks label="Ubah" onPress={() => buka(d)} /></View>
        </View>
      ))}
      {!form ? <Tombol utama label="Tambah dompet" onPress={() => buka()} /> : <View style={x.kotak}>
        <Text style={g.judul}>{form.id ? 'Ubah dompet' : 'Tambah dompet'}</Text>
        {!form.id && <View style={x.opsi}>{(Object.keys(LABEL_JENIS) as Jenis[]).map(j => <Tombol key={j} label={LABEL_JENIS[j]} pilih={form.jenis === j} onPress={() => setForm({ ...form, jenis: j })} />)}</View>}
        <Kecil>Nama</Kecil><TextInput accessibilityLabel="Nama dompet" style={g.isian} value={form.nama} onChangeText={nama => setForm({ ...form, nama })} placeholder={{ bank: 'BCA', ewallet: 'GoPay', tunai: 'Tunai', cc: 'BCA (boleh kosong)' }[form.jenis]} placeholderTextColor={W.redup} />
        {kenal && kenal.nama.toLowerCase() !== form.nama.trim().toLowerCase() && <Kecil>Disimpan sebagai {kenal.nama}</Kecil>}
        <Kecil>{form.jenis === 'cc' ? 'Tagihan yang belum dibayar' : 'Saldo awal'}</Kecil><TextInput accessibilityLabel="Saldo awal" style={g.isian} value={form.saldo} onChangeText={s => setForm({ ...form, saldo: s })} placeholder="5jt" placeholderTextColor={W.redup} />
        <Kecil>Per tanggal (sebelum transaksi hari itu)</Kecil><TextInput accessibilityLabel="Tanggal saldo awal" style={g.isian} value={form.tgl} onChangeText={tgl => setForm({ ...form, tgl })} placeholder="10/12/2026" placeholderTextColor={W.redup} />
        {!!salah && <Text accessibilityRole="alert" style={[g.teks, { color: W.awas }]}>{salah}</Text>}
        <View style={x.opsi}><Tombol utama label="Simpan" onPress={simpan} /><Tombol label="Batal" onPress={() => setForm(null)} />
          {form.id && !dipakai(form.id) && <TombolYakin label="Hapus dompet" yakin="Yakin hapus?" onPress={() => { if (ubahData({ ...data, dompet: data.dompet.filter(d => d.id !== form.id) })) setForm(null); }} />}</View>
      </View>}
    </ScrollView>
  );
}
const x = StyleSheet.create({
  kotak: { backgroundColor: W.lembut, borderRadius: 14, padding: 14, gap: 10 },
  dompet: { borderBottomWidth: 1, borderColor: W.garis, paddingBottom: 4, gap: 2 },
  opsi: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

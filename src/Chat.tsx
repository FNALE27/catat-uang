import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { baca, type Hasil } from './baca.ts';
import { KAT_KELUAR, KAT_MASUK, bertanda, rp, saldo, saldoTercatat, semuaTx, type Data, type Tx } from './buku.ts';
import { iso, tglPendek } from './tanggal.ts';
import { Kecil, Tombol, TombolYakin, W, g } from './ui';

export const BATAS_SELISIH = 100_000;
type Aksi = { label: string; jalan: () => void };
type Pesan = { id: string; waktu: number; aku?: boolean; teks: string; aksi?: Aksi[]; awas?: boolean };
type Tanya = { dasar: string; apa: 'nominal' | 'dompet'; prep: string; ubah?: Tx };
type Butir = { id: string; waktu: number; pesan?: Pesan; tx?: Tx };

let akhir = 0;
const kini = () => (akhir = Math.max(Date.now(), akhir + 1)); // urut dan unik
const idBaru = () => kini().toString(36) + Math.random().toString(36).slice(2, 6);

export default function Chat({ data, ubahData, isi, setIsi }: { data: Data; ubahData: (d: Data) => boolean; isi: string; setIsi: (s: string) => void }) {
  const [pesan, setPesan] = useState<Pesan[]>([]);
  const [tanya, setTanya] = useState<Tanya | null>(null);
  const [ubah, setUbah] = useState<Tx | null>(null);
  const [kat, setKat] = useState<string | null>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const daftar = useRef<FlatList>(null);
  const semua = useMemo(() => semuaTx(data), [data]);
  const butir = useMemo<Butir[]>(() => [...semua.map(tx => ({ id: tx.id, waktu: tx.dibuat, tx })), ...pesan.map(p => ({ id: p.id, waktu: p.waktu, pesan: p }))].sort((a, b) => b.waktu - a.waktu), [semua, pesan]);
  const nama = (id?: string) => data.dompet.find(d => d.id === id)?.nama || '';

  const tulis = (p: Omit<Pesan, 'id' | 'waktu'>) => setPesan(x => [...x.map(y => ({ ...y, aksi: undefined })), { ...p, id: idBaru(), waktu: kini() }]);
  const siapkan = (s: string) => { setIsi(s); setTimeout(() => input.current?.focus(), 50); };
  const selesai = () => { setTanya(null); setUbah(null); setPesan(x => x.map(y => ({ ...y, aksi: undefined }))); };

  function terapkan(h: Hasil, kalimat: string, lama?: Tx) {
    const hari = iso(new Date());
    const dasar = lama ? { ...data, tx: data.tx.filter(t => t.id !== lama.id), cocok: data.cocok.filter(c => c.id !== lama.id) } : data;
    const id = lama?.id || idBaru(), dibuat = lama?.dibuat || kini();
    if (h.tipe === 'kurang') {
      setTanya({ dasar: h.dasar, apa: h.apa, prep: h.opsi[0]?.tambah.split(' ')[0] || '', ubah: lama }); setUbah(null);
      tulis({ teks: h.tanya, aksi: h.opsi.map(o => ({ label: o.label, jalan: () => { const k = `${h.dasar} ${o.tambah}`; tulis({ aku: true, teks: o.label }); terapkan(baca(k, data, hari, lama ? iso(new Date(lama.dibuat)) : hari), k, lama); } })) });
      return;
    }
    if (h.tipe === 'salah') {
      setTanya(null);
      tulis({ teks: h.pesan, awas: true, aksi: h.isi ? [{ label: 'Tulis: ' + h.isi.trim(), jalan: () => siapkan(h.isi!) }] : undefined });
      return;
    }
    if (h.tipe === 'tx') {
      const sama = lama && lama.jenis === h.tx.jenis && lama.ket === h.tx.ket;
      if (ubahData({ ...dasar, tx: [...dasar.tx, { ...h.tx, kategori: sama ? lama.kategori : h.tx.kategori, id, dibuat }] })) { selesai(); if (lama) tulis({ teks: 'Perubahan tersimpan.' }); }
    } else if (h.tipe === 'baru') {
      if (ubahData({ ...dasar, dompet: [...dasar.dompet, { id, nama: h.nama, alias: h.alias, jenis: h.jenis, saldoAwal: h.saldo, tglAwal: h.tgl }] })) { selesai(); tulis({ teks: `${h.nama} ditambahkan. ${h.jenis === 'cc' ? 'Tagihan awal' : 'Saldo awal'} ${rp(h.saldo)} per ${tglPendek(h.tgl)}.` }); }
    } else if (h.tipe === 'awal') {
      const d = h.dompet;
      if (dasar.tx.some(t => (t.dari === d.id || t.ke === d.id) && t.tgl < h.tgl) || dasar.cocok.some(c => c.dompet === d.id && c.tgl < h.tgl)) { terapkan({ tipe: 'salah', pesan: `${d.nama} sudah punya transaksi sebelum ${tglPendek(h.tgl)}, jadi saldo awalnya tidak bisa dimajukan ke tanggal itu.` }, kalimat); return; }
      if (ubahData({ ...dasar, dompet: dasar.dompet.map(x => (x.id === d.id ? { ...x, saldoAwal: h.saldo, tglAwal: h.tgl } : x)) })) { selesai(); tulis({ teks: `Saldo awal ${d.nama} sekarang ${rp(h.saldo)} per ${tglPendek(h.tgl)}.` }); }
    } else {
      const d = h.dompet, tercatat = saldoTercatat(dasar, d, h.tgl), selisih = bertanda(d, h.saldo) - tercatat;
      const tanpa = dasar.cocok.filter(c => !(c.dompet === d.id && c.tgl === h.tgl));
      const kata = d.jenis === 'cc' ? 'Tagihan' : 'Saldo';
      if (selisih === 0) { if (ubahData({ ...dasar, cocok: tanpa })) { selesai(); tulis({ teks: `${kata} cocok: ${d.nama} ${rp(h.saldo)} per ${tglPendek(h.tgl)}.` }); } return; }
      const catat = () => { if (ubahData({ ...dasar, cocok: [...tanpa, { id, dompet: d.id, tgl: h.tgl, saldo: h.saldo, kalimat, dibuat }] })) { selesai(); setPesan(p => p.filter(y => !(y.aku && y.teks === kalimat))); if (lama) tulis({ teks: 'Perubahan tersimpan.' }); } };
      if (Math.abs(selisih) <= BATAS_SELISIH) return catat();
      setTanya(null); setUbah(null);
      tulis({ awas: true, teks: `${kata} di aplikasi ${rp(bertanda(d, tercatat))}, aslinya ${rp(h.saldo)}. Selisih ${rp(Math.abs(selisih))} cukup besar, mungkin ada transaksi yang lupa dicatat.`, aksi: [{ label: 'Tetap catat selisihnya', jalan: catat }, { label: 'Batal', jalan: () => { selesai(); tulis({ teks: 'Tidak ada yang dicatat.' }); } }] });
    }
  }

  function kirim() {
    const teks = isi.trim().replace(/\s+/g, ' ');
    if (!teks) return;
    const hari = iso(new Date());
    setIsi('');
    daftar.current?.scrollToOffset({ offset: 0, animated: false });
    if (ubah) { tulis({ aku: true, teks }); return terapkan(baca(teks, data, hari, iso(new Date(ubah.dibuat))), teks, ubah); }
    if (tanya) {
      const acuan = tanya.ubah ? iso(new Date(tanya.ubah.dibuat)) : hari;
      const angkaSaja = !teks.toLowerCase().replace(/rp|ribu|rb|k\b|juta|jt|miliar|milyar|[\d.,\s]/g, '');
      if (tanya.apa === 'nominal' ? angkaSaja : !/\d/.test(teks) && teks.split(' ').length <= 6) {
        const k = tanya.apa === 'nominal' ? `${tanya.dasar} ${teks}` : `${tanya.dasar} ${/^(dari|ke|pakai|pake|via|masuk) /i.test(teks) ? '' : tanya.prep + ' '}${teks}`;
        tulis({ aku: true, teks });
        return terapkan(baca(k, data, hari, acuan), k, tanya.ubah);
      }
    }
    const h = baca(teks, data, hari);
    if (h.tipe !== 'tx') tulis({ aku: true, teks }); // transaksi menampilkan kalimatnya sendiri
    terapkan(h, teks);
  }

  const hapus = (t: Tx) => { if (ubahData({ ...data, tx: data.tx.filter(x => x.id !== t.id), cocok: data.cocok.filter(x => x.id !== t.id) })) selesai(); };
  const terbaru = butir.find(b => b.tx)?.id;

  const kartu = (t: Tx) => {
    const plus = t.jenis === 'masuk' || t.jenis === 'pinjam', netral = t.jenis === 'pindah';
    const kena = [t.dari, t.ke].map(id => data.dompet.find(d => d.id === id)).filter(d => !!d);
    const pilihan = t.jenis === 'keluar' ? KAT_KELUAR : t.jenis === 'masuk' ? KAT_MASUK : null;
    return (
      <View style={x.app}>
        <View style={g.baris}><Text style={[g.teks, { fontWeight: '700', flexShrink: 1 }]}>{t.ket}</Text><Text style={[g.teks, g.angka, { fontWeight: '700' }]}>{netral || t.nominal === 0 ? '' : plus ? '+' : '-'}{rp(t.nominal)}</Text></View>
        <Kecil>{tglPendek(t.tgl)} · {netral ? `${nama(t.dari)} ke ${nama(t.ke)}` : nama(t.dari || t.ke)}{t.penyesuaian ? ` · ${t.kategori}` : ''}</Kecil>
        {t.id === terbaru && <View style={{ marginTop: 6 }}>{kena.map(d => <Kecil key={d.id} style={[g.angka, { color: W.teks }]}>{d.jenis === 'cc' ? 'Tagihan' : 'Saldo'} {d.nama}: {rp(bertanda(d, saldo(d, semua)))}</Kecil>)}</View>}
        {kat === t.id && pilihan
          ? <View style={x.opsi}>{pilihan.map(k => <Tombol key={k} label={k} pilih={k === t.kategori} onPress={() => { setKat(null); ubahData({ ...data, tx: data.tx.map(y => (y.id === t.id ? { ...y, kategori: k } : y)) }); }} />)}</View>
          : <View style={[x.opsi, { marginTop: 2, gap: 0, marginLeft: -8 }]}>
              {!!pilihan && !t.penyesuaian && (<Tombol teks label={`${t.kategori} ▾`} a11y={`Kategori ${t.kategori}, ganti`} onPress={() => setKat(t.id)} />)}
              <Tombol teks label="Ubah" onPress={() => { setTanya(null); setUbah(t); siapkan(t.kalimat); }} />
              <TombolYakin label="Hapus" yakin="Yakin hapus?" onPress={() => hapus(t)} />
            </View>}
      </View>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <FlatList ref={daftar} inverted data={butir} keyExtractor={b => b.id} initialNumToRender={12} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, gap: 10, flexGrow: 1 }}
        ListFooterComponent={butir.length ? undefined : <View style={x.app}><Text style={[g.teks, { marginBottom: 10 }]}>{data.dompet.length ? 'Tulis transaksi pertamamu, misalnya "beli kopi 25rb tunai".' : 'Mulai dari saldo uang tunai kamu. Setelah itu, tulis transaksi seperti sedang chat.'}</Text><Tombol utama label={data.dompet.length ? 'Coba: beli kopi 25rb tunai' : 'Isi saldo uang tunai'} onPress={() => siapkan(data.dompet.length ? 'beli kopi 25rb tunai' : 'tambah tunai saldo ')} /></View>}
        renderItem={({ item: b }) => b.tx
          ? <View style={{ gap: 6 }}><View style={x.aku}><Text style={x.akuTeks}>{b.tx.kalimat}</Text></View>{kartu(b.tx)}</View>
          : <View style={b.pesan!.aku ? x.aku : x.app}><Text style={b.pesan!.aku ? x.akuTeks : g.teks}>{b.pesan!.teks}</Text>
              {!!b.pesan!.aksi?.length && <View style={x.opsi}>{b.pesan!.aksi.map((a: Aksi) => <Tombol key={a.label} label={a.label} onPress={a.jalan} style={{ flexShrink: 1 }} />)}</View>}</View>} />
      {ubah && <View style={x.ubah}><Text style={[g.kecil, { color: W.tua, flex: 1 }]}>Perbaiki kalimatnya, lalu kirim</Text><Tombol teks label="Batal" onPress={() => { setUbah(null); setIsi(''); }} /></View>}
      <View style={x.bawah}>
        <TextInput ref={input} autoFocus value={isi} onChangeText={setIsi} onSubmitEditing={kirim} submitBehavior="submit" returnKeyType="send" placeholder="beli kopi 25rb tunai" placeholderTextColor={W.redup} accessibilityLabel="Tulis transaksi" style={[g.isian, { flex: 1 }]} />
        <Tombol utama label="Kirim" onPress={kirim} />
      </View>
    </View>
  );
}
const x = StyleSheet.create({
  aku: { alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: W.tua, borderRadius: 14, borderBottomRightRadius: 3, paddingHorizontal: 14, paddingVertical: 9 },
  akuTeks: { fontSize: 16, color: '#fff' },
  app: { alignSelf: 'flex-start', width: '92%', backgroundColor: W.lembut, borderRadius: 14, borderBottomLeftRadius: 3, padding: 14 },
  opsi: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  bawah: { flexDirection: 'row', gap: 8, padding: 10, borderTopWidth: 1, borderColor: W.garis, backgroundColor: W.latar },
  ubah: { flexDirection: 'row', alignItems: 'center', backgroundColor: W.aksen, paddingLeft: 14 },
});

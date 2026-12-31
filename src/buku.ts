// Perhitungan saldo, penyesuaian, dan laporan. Saldo tidak pernah disimpan, selalu dihitung.
import type { Jenis } from './bank.ts';
import { geser } from './tanggal.ts';

export type JenisTx = 'keluar' | 'masuk' | 'pindah' | 'pinjam' | 'lunas';
export type Dompet = { id: string; nama: string; alias: string[]; jenis: Jenis; saldoAwal: number; tglAwal: string };
export type Tx = {
  id: string; tgl: string; jenis: JenisTx; nominal: number; dari?: string; ke?: string;
  kategori?: string; ket: string; orang?: string; kalimat: string; dibuat: number; penyesuaian?: boolean;
};
export type Cocok = { id: string; dompet: string; tgl: string; saldo: number; kalimat: string; dibuat: number };
export type Data = { v: 1; dompet: Dompet[]; tx: Tx[]; cocok: Cocok[] };
export const KOSONG: Data = { v: 1, dompet: [], tx: [], cocok: [] };

export const KAT_KELUAR = ['Makan & minum', 'Transportasi', 'Belanja', 'Tagihan', 'Kesehatan', 'Hiburan', 'Keluarga', 'Pajak & admin bank', 'Lainnya'];
export const KAT_MASUK = ['Gaji', 'Usaha', 'Bunga', 'Hadiah', 'Lainnya'];

export const rp = (n: number) => (n < 0 ? '-' : '') + 'Rp' + String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, '.');
// Tagihan kartu kredit dihitung sebagai saldo negatif.
export const bertanda = (d: Dompet, n: number) => (d.jenis === 'cc' ? -n : n) || 0;

const efek = (t: Tx, id: string) => (t.ke === id ? t.nominal : 0) - (t.dari === id ? t.nominal : 0);

// Transaksi asli + penyesuaian hasil hitungan dari saldo asli yang dicocokkan.
export function semuaTx(data: Data): Tx[] {
  const hasil = [...data.tx];
  for (const d of data.dompet) {
    const cocok = data.cocok.filter(c => c.dompet === d.id).sort((a, b) => (a.tgl < b.tgl ? -1 : 1));
    if (!cocok.length) continue;
    const milik = data.tx.filter(t => t.dari === d.id || t.ke === d.id).sort((a, b) => (a.tgl < b.tgl ? -1 : a.tgl > b.tgl ? 1 : 0));
    let saldo = bertanda(d, d.saldoAwal), i = 0;
    for (const c of cocok) {
      while (i < milik.length && milik[i].tgl <= c.tgl) saldo += efek(milik[i++], d.id);
      const target = bertanda(d, c.saldo), selisih = target - saldo;
      saldo = target;
      const naik = selisih > 0;
      const kategori = d.jenis === 'tunai' ? 'Lainnya' : !naik ? 'Pajak & admin bank' : d.jenis === 'cc' ? 'Lainnya' : 'Bunga';
      hasil.push({
        id: c.id, tgl: c.tgl, jenis: naik ? 'masuk' : 'keluar', nominal: Math.abs(selisih), [naik ? 'ke' : 'dari']: d.id,
        kategori, ket: 'Penyesuaian saldo', kalimat: c.kalimat, dibuat: c.dibuat, penyesuaian: true,
      });
    }
  }
  return hasil;
}

export function saldo(d: Dompet, semua: Tx[], sampai = '9999-12-31') {
  if (d.tglAwal > sampai) return 0;
  let s = bertanda(d, d.saldoAwal);
  for (const t of semua) if (t.tgl <= sampai) s += efek(t, d.id);
  return s;
}

// Saldo pada akhir tanggal itu TANPA pencocokan di tanggal yang sama (yang akan digantikan).
export const saldoTercatat = (data: Data, d: Dompet, tgl: string) =>
  saldo(d, semuaTx({ ...data, cocok: data.cocok.filter(c => !(c.dompet === d.id && c.tgl === tgl)) }), tgl);

export type BarisDompet = { d: Dompet; buka: boolean; awal: number; masuk: number; keluar: number; pindah: number; pinjaman: number; akhir: number };
export function laporan(data: Data, bulan: string) {
  const mulai = `${bulan}-01`, akhir = `${bulan}-31`;
  const semua = semuaTx(data);
  const isi = semua.filter(t => t.tgl >= mulai && t.tgl <= akhir && t.nominal > 0).sort((a, b) => (a.tgl === b.tgl ? b.dibuat - a.dibuat : a.tgl < b.tgl ? 1 : -1));
  const jml = (j: JenisTx) => isi.reduce((s, t) => s + (t.jenis === j ? t.nominal : 0), 0);
  const perKat = (j: JenisTx) => {
    const m = new Map<string, Tx[]>();
    for (const t of isi) if (t.jenis === j) m.set(t.kategori || 'Lainnya', [...(m.get(t.kategori || 'Lainnya') || []), t]);
    return [...m].map(([nama, tx]) => ({ nama, tx, total: tx.reduce((s, t) => s + t.nominal, 0) })).sort((a, b) => b.total - a.total);
  };
  const dompet: BarisDompet[] = data.dompet.filter(d => d.tglAwal <= akhir).map(d => {
    const buka = d.tglAwal >= mulai;
    const r = { d, buka, awal: buka ? bertanda(d, d.saldoAwal) : saldo(d, semua, geser(mulai, -1)), masuk: 0, keluar: 0, pindah: 0, pinjaman: 0, akhir: saldo(d, semua, akhir) };
    for (const t of isi) {
      const e = efek(t, d.id);
      if (t.jenis === 'masuk') r.masuk += e; else if (t.jenis === 'keluar') r.keluar -= e; else if (t.jenis === 'pindah') r.pindah += e; else r.pinjaman += e;
    }
    return r;
  });
  return {
    masuk: jml('masuk'), keluar: jml('keluar'), pinjam: jml('pinjam'), lunas: jml('lunas'),
    katKeluar: perKat('keluar'), katMasuk: perKat('masuk'), dompet, jumlah: isi.length,
    awal: dompet.reduce((s, r) => s + r.awal, 0), akhir: dompet.reduce((s, r) => s + r.akhir, 0),
  };
}

// Dipakai saat memulihkan cadangan dan membuka data. Mengembalikan pesan salah, atau null kalau baik.
export function periksaData(x: any): string | null {
  const tgl = (t: any) => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t);
  const angka = (n: any) => Number.isSafeInteger(n);
  if (!x || x.v !== 1 || !Array.isArray(x.dompet) || !Array.isArray(x.tx) || !Array.isArray(x.cocok)) return 'File ini bukan cadangan Catat Uang.';
  const id = new Set(x.dompet.map((d: any) => d?.id));
  if (!x.dompet.every((d: any) => d?.id && typeof d.nama === 'string' && Array.isArray(d.alias) && ['bank', 'ewallet', 'tunai', 'cc'].includes(d.jenis) && angka(d.saldoAwal) && tgl(d.tglAwal))) return 'Data dompet di file ini rusak.';
  if (!x.tx.every((t: any) => t?.id && tgl(t.tgl) && ['keluar', 'masuk', 'pindah', 'pinjam', 'lunas'].includes(t.jenis) && angka(t.nominal) && t.nominal > 0 && typeof t.ket === 'string' && typeof t.kalimat === 'string' && angka(t.dibuat) && (t.dari || t.ke) && (!t.dari || id.has(t.dari)) && (!t.ke || id.has(t.ke)))) return 'Data transaksi di file ini rusak.';
  if (!x.cocok.every((c: any) => c?.id && id.has(c.dompet) && tgl(c.tgl) && angka(c.saldo) && typeof c.kalimat === 'string' && angka(c.dibuat))) return 'Data pencocokan di file ini rusak.';
  return null;
}

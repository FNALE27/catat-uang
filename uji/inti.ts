import assert from 'node:assert/strict';
import { baca, type Hasil } from '../src/baca.ts';
import { kenaliNama } from '../src/bank.ts';
import { KOSONG, laporan, periksaData, saldo, semuaTx, type Data, type Dompet } from '../src/buku.ts';
const H = '2026-12-31';
let gagal = 0, n = 0;
const cek = (nama: string, f: () => void) => { n++; try { f(); } catch (e: any) { gagal++; console.log('GAGAL', nama, '\n   ', e.message.split('\n').slice(0, 14).join('\n    ')); } };
const D = (nm: string, jenis?: any, saldoAwal = 0): Dompet => { const k = kenaliNama(nm, jenis); return { id: nm, nama: k.nama, alias: k.alias, jenis: k.jenis!, saldoAwal, tglAwal: '2026-12-10' }; };
const d0: Data = { ...KOSONG, dompet: [D('bca', undefined, 5e6), D('tunai', undefined, 3e5), D('gopay'), D('cc')] };
const d1: Data = { ...d0, dompet: [...d0.dompet, D('mandiri'), D('dana')].map(d => ({ ...d, tglAwal: '2025-01-01' })) };

// kalimat -> jenis nominal dari ke tgl kategori ket
const K: [string, string][] = [
  ['beli kopi 25rb tunai', 'keluar 25000 tunai - 2026-12-31 Makan & minum|Beli kopi'],
  ['Beli kopi 25k pakai uang tunai', 'keluar 25000 tunai - 2026-12-31 Makan & minum|Beli kopi'],
  ['hari ini beli kopi Rp25.000, menggunakan tunai', 'keluar 25000 tunai - 2026-12-31 Makan & minum|Beli kopi'],
  ['kopi 25000 cash', 'keluar 25000 tunai - 2026-12-31 Makan & minum|Kopi'],
  ['beli 2 kopi 50rb tunai', 'keluar 50000 tunai - 2026-12-31 Makan & minum|Beli 2 kopi'],
  ['kemarin bayar listrik 350rb pakai BCA', 'keluar 350000 bca - 2026-12-30 Tagihan|Bayar listrik'],
  ['bayar tagihan listrik 350rb pakai cc', 'keluar 350000 cc - 2026-12-31 Tagihan|Bayar tagihan listrik'],
  ['12 Des gaji 10jt masuk BCA', 'masuk 10000000 - bca 2026-12-12 Gaji|Gaji'],
  ['gaji 10jt ke bank BCA', 'masuk 10000000 - bca 2026-12-31 Gaji|Gaji'],
  ['uang makan 500rb masuk BCA', 'masuk 500000 - bca 2026-12-31 Gaji|Uang makan'],
  ['tiket masuk 20rb tunai', 'keluar 20000 tunai - 2026-12-31 Lainnya|Tiket masuk'],
  ['beli bensin 100rb cc', 'keluar 100000 cc - 2026-12-31 Transportasi|Beli bensin'],
  ['bayar tagihan cc 100rb dari BCA', 'pindah 100000 bca cc 2026-12-31 -|Bayar tagihan kartu kredit'],
  ['bayar cc 1,5jt dari BCA', 'pindah 1500000 bca cc 2026-12-31 -|Bayar tagihan kartu kredit'],
  ['bayar kartu kredit 1.5 juta pakai mandiri', 'pindah 1500000 mandiri cc 2026-12-31 -|Bayar tagihan kartu kredit'],
  ['bayar makan 50rb cc', 'keluar 50000 cc - 2026-12-31 Makan & minum|Bayar makan'],
  ['topup GoPay 100rb dari BCA', 'pindah 100000 bca gopay 2026-12-31 -|Pindah uang'],
  ['top up dana 100rb dari mandiri', 'pindah 100000 mandiri dana 2026-12-31 -|Pindah uang'],
  ['topup game 50rb pakai gopay', 'keluar 50000 gopay - 2026-12-31 Hiburan|Topup game'],
  ['transfer 500rb dari BCA ke Mandiri', 'pindah 500000 bca mandiri 2026-12-31 -|Pindah uang'],
  ['transfer ke ibu 500rb dari BCA', 'keluar 500000 bca - 2026-12-31 Keluarga|Transfer ke ibu'],
  ['tarik tunai 500rb dari BCA', 'pindah 500000 bca tunai 2026-12-31 -|Pindah uang'],
  ['ambil uang 300rb dari BCA', 'pindah 300000 bca tunai 2026-12-31 -|Pindah uang'],
  ['setor tunai 1jt ke BCA', 'pindah 1000000 tunai bca 2026-12-31 -|Pindah uang'],
  ['minjam 500rb dari Budi tunai', 'pinjam 500000 - tunai 2026-12-31 -|Pinjam dari Budi'],
  ['minjam 500rb dari Budi masuk BCA', 'pinjam 500000 - bca 2026-12-31 -|Pinjam dari Budi'],
  ['melunasi Budi 200rb tunai', 'lunas 200000 tunai - 2026-12-31 -|Bayar pinjaman ke Budi'],
  ['bayar utang ke Pak Budi 200rb dari BCA', 'lunas 200000 bca - 2026-12-31 -|Bayar pinjaman ke Pak Budi'],
  ['biaya admin BCA 15rb', 'keluar 15000 bca - 2026-12-31 Pajak & admin bank|Biaya admin'],
  ['bunga BCA 10rb', 'masuk 10000 - bca 2026-12-31 Bunga|Bunga'],
  ['beli bunga 75rb tunai', 'keluar 75000 tunai - 2026-12-31 Belanja|Beli bunga'],
  ['tanggal 5 beli bakso 15rb tunai', 'keluar 15000 tunai - 2026-12-05 Makan & minum|Beli bakso'],
  ['5/12/2026 beli bakso 15rb tunai', 'keluar 15000 tunai - 2026-12-05 Makan & minum|Beli bakso'],
  ['5/12 beli bakso 15rb tunai', 'keluar 15000 tunai - 2026-12-05 Makan & minum|Beli bakso'],
  ['beli bakso 15rb tunai 5 Desember 2026', 'keluar 15000 tunai - 2026-12-05 Makan & minum|Beli bakso'],
  ['beli laptop 1 juta 500 ribu BCA', 'keluar 1500000 bca - 2026-12-31 Lainnya|Beli laptop'],
  ['jual baju 200rb masuk dana', 'masuk 200000 - dana 2026-12-31 Usaha|Jual baju'],
  ['cicilan motor 900rb mandiri', 'keluar 900000 mandiri - 2026-12-31 Tagihan|Cicilan motor'],
  ['beli token 100kwh 150rb gopay', 'keluar 150000 gopay - 2026-12-31 Tagihan|Beli token 100kwh'],
  ['refund 80rb masuk gopay', 'masuk 80000 - gopay 2026-12-31 Lainnya|Refund'],
  ['beli kopi 25rb pakai PT Bank Central Asia Tbk', 'keluar 25000 bca - 2026-12-31 Makan & minum|Beli kopi'],
];
for (const [k, mau] of K) cek(k, () => {
  const h = baca(k, d1, H); assert.equal(h.tipe, 'tx', JSON.stringify(h));
  const x = (h as any).tx; assert.equal(`${x.jenis} ${x.nominal} ${x.dari || '-'} ${x.ke || '-'} ${x.tgl} ${x.kategori || '-'}|${x.ket}`, mau);
});
const tipe = (k: string, mau: string, dd = d1) => cek(k, () => { const h: any = baca(k, dd, H); assert.equal(h.tipe + (h.apa ? ' ' + h.apa + ' ' + h.opsi.map((o: any) => o.label).join(',') : ''), mau, JSON.stringify(h)); });
tipe('beli kopi 25', 'kurang nominal Rp25.000,Rp25');
tipe('beli kopi tunai', 'kurang nominal ');
tipe('beli kopi 25rb', 'kurang dompet ' + d1.dompet.map(d => d.nama).join(','));
tipe('beli kopi 25rb pakai bank', 'kurang dompet PT Bank Central Asia Tbk,PT Bank Mandiri (Persero) Tbk');
tipe('beli kopi 25rb pakai bank', 'tx', d0 && { ...d0, dompet: d0.dompet });
tipe('topup gopay 100rb', 'kurang dompet PT Bank Central Asia Tbk,Tunai,PT Bank Mandiri (Persero) Tbk,DANA');
tipe('halo', 'salah'); tipe('25rb tunai', 'salah'); tipe('5/1/2027 beli kopi 25rb tunai', 'salah'); tipe('31/2/2026 beli kopi 25rb tunai', 'salah');
tipe('Budi pinjam 100rb tunai', 'salah'); tipe('meminjamkan Budi 100rb tunai', 'salah'); tipe('beli kopi 25rb pakai BNI', 'salah'); tipe('beli kopi 25rb ovo', 'salah');
tipe('1 Des beli kopi 25rb tunai', 'salah', d0); tipe('beli kopi 25rb tunai', 'salah', KOSONG);
// jawaban atas pertanyaan
const sambung = (k: string, i: number) => { const h: any = baca(k, d1, H); return baca(`${h.dasar} ${h.opsi[i].tambah}`, d1, H) as any; };
cek('jawab dompet', () => assert.equal(sambung('beli kopi 25rb', 1).tx.dari, 'tunai'));
cek('jawab bank mandiri', () => assert.equal(sambung('beli kopi 25rb pakai bank', 1).tx.dari, 'mandiri'));
cek('jawab nominal', () => { const h: any = baca('beli kopi 25', d1, H); const j: any = baca(h.dasar + ' ' + h.opsi[0].tambah + ' tunai', d1, H); assert.equal(j.tx.nominal, 25000); assert.equal(j.tx.ket, 'Beli kopi'); });
cek('jawab asal topup', () => { const x = sambung('topup gopay 100rb', 0).tx; assert.deepEqual([x.jenis, x.dari, x.ke], ['pindah', 'bca', 'gopay']); });
cek('jawab pinjam', () => { const x = sambung('minjam 500rb dari Budi', 1).tx; assert.deepEqual([x.jenis, x.ke, x.orang], ['pinjam', 'tunai', 'Budi']); });
// dompet
const baru = (k: string, mau: any[]) => cek(k, () => { const h: any = baca(k, KOSONG, H); assert.deepEqual([h.tipe, h.nama, h.jenis, h.saldo, h.tgl], ['baru', ...mau], JSON.stringify(h)); });
baru('tambah bank BCA saldo 5jt per 10 Des', ['PT Bank Central Asia Tbk', 'bank', 5e6, '2026-12-10']);
baru('tambah BSI saldo 2.500.000', ['PT Bank Syariah Indonesia (Persero) Tbk', 'bank', 2.5e6, H]);
baru('tambah GoPay saldo 0 per 10 Des', ['GoPay', 'ewallet', 0, '2026-12-10']);
baru('tambah tunai saldo 300rb per 10 Des', ['Tunai', 'tunai', 3e5, '2026-12-10']);
baru('tambah kartu kredit saldo 0 per 10 Des', ['Kartu kredit', 'cc', 0, '2026-12-10']);
baru('tambah cc BCA tagihan 200rb', ['Kartu kredit BCA', 'cc', 2e5, H]);
baru('tambah bank Sinarmas saldo 1jt', ['Sinarmas', 'bank', 1e6, H]);
cek('cc BCA vs BCA', () => { const dd = { ...KOSONG, dompet: [D('bca'), D('BCA', 'cc')] }; const h: any = baca('beli bensin 100rb cc bca', dd, H); assert.equal(h.tx.dari, 'BCA'); const g: any = baca('bayar tagihan cc BCA 100rb dari BCA', dd, H); assert.deepEqual([g.tx.dari, g.tx.ke], ['bca', 'BCA']); });

// --- uji angka PRD
let data: Data = { ...KOSONG };
let id = 0;
const kirim = (k: string) => { const h: Hasil = baca(k, data, H); id++;
  if (h.tipe === 'tx') data = { ...data, tx: [...data.tx, { ...h.tx, id: 't' + id, dibuat: id }] };
  else if (h.tipe === 'baru') data = { ...data, dompet: [...data.dompet, { id: 'd' + id, nama: h.nama, alias: h.alias, jenis: h.jenis, saldoAwal: h.saldo, tglAwal: h.tgl }] };
  else if (h.tipe === 'cocok') data = { ...data, cocok: [...data.cocok.filter(c => !(c.dompet === h.dompet.id && c.tgl === h.tgl)), { id: 'c' + id, dompet: h.dompet.id, tgl: h.tgl, saldo: h.saldo, kalimat: k, dibuat: id }] };
  else throw new Error(k + ' -> ' + JSON.stringify(h)); };
const S = (a: string) => saldo(data.dompet.find(d => d.alias.includes(a))!, semuaTx(data));
for (const k of ['tambah bank BCA saldo 5jt per 10 Des 2026', 'tambah tunai saldo 300rb per 10 Des 2026', 'tambah GoPay saldo 0 per 10 Des 2026', 'tambah kartu kredit saldo 0 per 10 Des 2026']) kirim(k);
const P: [string, Record<string, number>][] = [
  ['10 Des beli kopi 25rb tunai', { tunai: 275000 }], ['12 Des gaji 10jt masuk BCA', { bca: 15e6 }], ['13 Des bayar listrik 350rb pakai BCA', { bca: 14650000 }],
  ['14 Des topup GoPay 100rb dari BCA', { bca: 14550000, gopay: 100000 }], ['15 Des beli bensin 100rb cc', { cc: -100000 }], ['20 Des minjam 500rb dari Budi tunai', { tunai: 775000 }],
  ['25 Des bayar tagihan cc 100rb dari BCA', { bca: 14450000, cc: 0 }], ['28 Des melunasi Budi 200rb tunai', { tunai: 575000 }], ['saldo BCA per 31 Des 14.437.500', { bca: 14437500 }],
];
for (const [k, s] of P) cek('PRD: ' + k, () => { kirim(k); for (const a in s) assert.equal(S(a), s[a], a); });
const L = () => { const l = laporan(data, '2026-12'); return [l.awal, l.masuk, l.keluar, l.pinjam, l.lunas, l.akhir]; };
const mau = [5300000, 10000000, 487500, 500000, 200000, 15112500];
cek('PRD: laporan', () => assert.deepEqual(L(), mau));
cek('PRD: transaksi susulan', () => { kirim('29 Des beli pulsa 10rb pakai BCA'); assert.equal(semuaTx(data).find(t => t.penyesuaian)!.nominal, 2500); assert.equal(S('bca'), 14437500); assert.deepEqual(L(), mau); });
cek('laporan Januari meneruskan saldo', () => { const l = laporan(data, '2027-01'); assert.deepEqual([l.awal, l.akhir, l.keluar], [15112500, 15112500, 0]); });
cek('baris dompet cocok', () => { for (const b of ['2026-12', '2027-01']) for (const r of laporan(data, b).dompet) assert.equal(r.awal + r.masuk - r.keluar + r.pindah + r.pinjaman, r.akhir, r.d.nama); });
cek('cadangan', () => { assert.equal(periksaData(JSON.parse(JSON.stringify(data))), null); assert.ok(periksaData({ v: 1 })); assert.ok(periksaData({ ...data, dompet: [] })); });
console.log(`${n - gagal} dari ${n} uji lulus`); if (gagal) process.exit(1);

// Membaca satu kalimat chat menjadi transaksi, memakai aturan kata kunci (bukan AI).
import { KATALOG, kenaliNama, type Jenis } from './bank.ts';
import type { Data, Dompet, JenisTx, Tx } from './buku.ts';
import { buatTanggal, geser } from './tanggal.ts';

export type Hasil =
  | { tipe: 'tx'; tx: Omit<Tx, 'id' | 'dibuat'> }
  | { tipe: 'cocok'; dompet: Dompet; tgl: string; saldo: number }
  | { tipe: 'awal'; dompet: Dompet; tgl: string; saldo: number }
  | { tipe: 'baru'; nama: string; alias: string[]; jenis: Jenis; tgl: string; saldo: number }
  // dasar + jawaban = kalimat lengkap yang dibaca ulang
  | { tipe: 'kurang'; apa: 'nominal' | 'dompet'; tanya: string; dasar: string; opsi: { label: string; tambah: string }[] }
  | { tipe: 'salah'; pesan: string; isi?: string };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const BLN = ['jan(?:uari)?', 'feb(?:ruari)?', 'mar(?:et)?', 'apr(?:il)?', 'mei', 'juni?', 'juli?', 'agu(?:stus)?|agt|ags', 'sept?(?:ember)?', 'okt(?:ober)?', 'nov(?:ember)?', 'des(?:ember)?'];
const PREP = 'masuk ke|masuk|dari|ke|pakai|pake|menggunakan|gunakan|via|lewat|dengan|di';
const RANCU = new Set(['dana', 'mega', 'permata', 'jago', 'blu', 'mandiri', 'livin']); // juga kata sehari-hari
const CONTOH = 'Contoh: "beli kopi 25rb tunai".';

const ANGKA = /(?<![\w.,])(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+(?:,00)?|\d+(?:[.,]\d+)?)\s*(ribu|rb|k|juta|jt|miliar|milyar)?(?![\w]|[.,]\d)/g;
type Angka = { nilai: number; kuat: boolean; i: number; n: number };
export function cariAngka(s: string): Angka[] {
  const out: (Angka & { satuan?: string })[] = [];
  for (const m of s.matchAll(ANGKA)) {
    let t = m[1].replace(/,00$/, '');
    const ribuan = /^\d{1,3}([.,]\d{3})+$/.test(t);
    const kali = !m[2] ? 1 : /^(ribu|rb|k)$/.test(m[2]) ? 1e3 : /^(juta|jt)$/.test(m[2]) ? 1e6 : 1e9;
    const x = ribuan && !(m[2] && kali > 1e3) ? Number(t.replace(/[.,]/g, '')) : Number(t.replace(',', '.'));
    const nilai = Math.round(x * kali);
    const akhir = out[out.length - 1];
    // "1 juta 500 ribu" = satu nominal
    if (akhir && kali === 1e3 && /^(juta|jt)$/.test(akhir.satuan || '') && !s.slice(akhir.i + akhir.n, m.index).trim()) {
      akhir.nilai += nilai; akhir.n = m.index! + m[0].length - akhir.i; akhir.satuan = 'x'; continue;
    }
    out.push({ nilai, kuat: !!m[2] || /^rp/.test(m[0]) || nilai >= 1000, i: m.index!, n: m[0].length, satuan: m[2] });
  }
  return out;
}

const SELA = '\u0001';
const tanpaSela = (s: string) => s.replace(/\u0001/g, ' ');
class Teks {
  s: string; asli: string;
  constructor(asli: string) { this.asli = asli; this.s = asli.toLowerCase(); if (this.s.length !== asli.length) this.asli = this.s; }
  hapus(i: number, n: number, isi = ' ') { const sp = isi.repeat(n); this.s = this.s.slice(0, i) + sp + this.s.slice(i + n); this.asli = this.asli.slice(0, i) + sp + this.asli.slice(i + n); }
  ambil(re: RegExp) { const m = re.exec(this.s); if (m) this.hapus(m.index, m[0].length); return m; }
}

function bacaTanggal(t: Teks, acuan: string, hariIni: string): { tgl: string } | { salah: string } {
  const [ty, tm] = acuan.split('-').map(Number);
  const cek = (y: number | null, m: number, d: number) => {
    let r = buatTanggal(y ?? ty, m, d);
    if (y === null && (!r || r > acuan)) r = buatTanggal(ty - 1, m, d);
    return !r ? { salah: 'Tanggal itu tidak ada di kalender. Cek lagi tanggalnya.' } : r > hariIni ? { salah: 'Tanggalnya belum lewat. Catat transaksi yang sudah terjadi saja.' } : { tgl: r };
  };
  const th = (x?: string) => (x ? Number(x.length === 2 ? '20' + x : x) : null);
  let m;
  if ((m = t.ambil(/\bkemarin (?:lusa|dulu)\b/))) return { tgl: geser(acuan, -2) };
  if ((m = t.ambil(/\bkemarin\b/))) return { tgl: geser(acuan, -1) };
  if ((m = t.ambil(/\b(?:(?:per|pada|tanggal|tgl)\s+)*(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})\b/))) return cek(th(m[3]), +m[2], +m[1]);
  if ((m = t.ambil(new RegExp(`\\b(?:(?:per|pada|tanggal|tgl)\\s+)*(\\d{1,2})\\s+(${BLN.join('|')})\\b(?:\\s+(\\d{4})\\b)?`)))) {
    const b = m[2]; return cek(th(m[3]), BLN.findIndex(x => new RegExp(`^(?:${x})$`).test(b)) + 1, +m[1]);
  }
  if ((m = t.ambil(/(?:^\s*|\b(?:per|pada|tanggal|tgl)\s+)(\d{1,2})[/-](\d{1,2})(?![\w/-])/))) return cek(null, +m[2], +m[1]);
  if ((m = t.ambil(/\b(?:(?:per|pada)\s+)?(?:tanggal|tgl)\s*(\d{1,2})\b/))) {
    const d = +m[1];
    for (let i = 0; i < 12; i++) { const x = new Date(ty, tm - 1 - i, 1); const r = buatTanggal(x.getFullYear(), x.getMonth() + 1, d); if (r && r <= acuan) return { tgl: r }; }
    return { salah: 'Tanggal itu tidak ada di kalender. Cek lagi tanggalnya.' };
  }
  t.ambil(/\b(?:hari ini|barusan|tadi (?:pagi|siang|sore)|tadi)\b/);
  return { tgl: acuan };
}

type Sebut = { d?: Dompet; umum?: Jenis; prep: string; i: number; sebelum: string };
function cariDompet(t: Teks, dompet: Dompet[]): Sebut[] {
  const calon: { a: string; d?: Dompet; umum?: Jenis }[] = [];
  for (const d of dompet) for (const a of new Set([d.nama.toLowerCase(), ...d.alias])) calon.push({ a, d });
  const umum: [string, Jenis][] = [['uang tunai', 'tunai'], ['tunai', 'tunai'], ['cash', 'tunai'], ['kontan', 'tunai'], ['rekening bank', 'bank'], ['rekening', 'bank'], ['bank', 'bank'], ['e-wallet', 'ewallet'], ['ewallet', 'ewallet'], ['kartu kredit', 'cc'], ['credit card', 'cc'], ['cc', 'cc']];
  for (const [a, j] of umum) {
    const punya = dompet.filter(d => d.jenis === j);
    calon.push(punya.length === 1 ? { a, d: punya[0] } : { a, umum: j });
  }
  calon.sort((x, y) => y.a.length - x.a.length || (x.d ? -1 : 1));
  const out: Sebut[] = [];
  for (const c of calon) {
    if (!c.a) continue;
    const inti = c.umum === 'bank' || c.umum === undefined ? `(?:(?:bank|rekening)\\s+)?${esc(c.a)}` : esc(c.a);
    const re = new RegExp(`(?<![\\w])(?:(${PREP})\\s+)?${inti}(?![\\w])`, 'g');
    let m;
    while ((m = re.exec(t.s))) {
      const ekor = tanpaSela(t.s.slice(m.index + m[0].length)).trim(), awal = tanpaSela(t.s.slice(0, m.index));
      if (RANCU.has(c.a) && !m[1] && ekor && !/(top ?up|saldo|transfer|bank|tambah|bunga|admin)\s*$/.test(awal)) continue;
      if (c.umum === 'bank' && /(admin|biaya)\s*$/.test(awal)) continue; // "biaya admin bank" bukan sumber uang
      out.push({ d: c.d, umum: c.umum, prep: m[1] || '', i: m.index, sebelum: (awal.trim().match(/(\S+)$/) || [])[1] || '' });
      t.hapus(m.index, m[0].length);
    }
  }
  out.sort((a, b) => a.i - b.i);
  // kata umum ("bank") sudah terjawab kalau ada dompet sejenis yang disebut namanya
  return out.filter(x => !x.umum || !out.some(y => y.d?.jenis === x.umum));
}

const KATA: [string, RegExp][] = [
  ['Pajak & admin bank', /\b(admin|administrasi|pajak bunga|pajak tabungan|biaya (transfer|bank|bulanan))\b/],
  ['Kesehatan', /\b(obat|dokter|rumah sakit|rs|klinik|apotek|vitamin|bpjs|periksa|lab|gigi)\b/],
  ['Tagihan', /\b(listrik|pln|pdam|internet|wifi|indihome|pulsa|paket data|kuota|tagihan|cicilan|angsuran|kos|kost|kontrakan|sewa|asuransi|pajak|pbb|iuran|telepon|token)\b/],
  ['Transportasi', /\b(bensin|pertalite|pertamax|solar|parkir|tol|gojek|grab|ojek|ojol|taksi|taxi|krl|kereta|mrt|lrt|bus|busway|angkot|tiket (pesawat|kereta|bus)|pesawat|servis|bengkel|oli|ban)\b/],
  ['Keluarga', /\b(ibu|ayah|bapak|mama|papa|anak|istri|suami|adik|kakak|nenek|kakek|orang ?tua|susu|popok|sekolah|spp|les)\b/],
  ['Hiburan', /\b(nonton|bioskop|film|netflix|spotify|youtube|game|konser|liburan|hotel|wisata|karaoke|rekreasi)\b/],
  ['Makan & minum', /\b(makan|makanan|minum|minuman|kopi|teh|nasi|mie|mi|bakso|soto|sate|ayam|sarapan|jajan|snack|roti|kue|es|jus|restoran|warteg|warung|gofood|grabfood|galon|martabak|gorengan|seblak|boba|buah)\b/],
  ['Belanja', /\b(baju|celana|sepatu|tas|sandal|belanja|sabun|sampo|shampoo|skincare|indomaret|alfamart|supermarket|pasar|sayur|beras|minyak|telur|shopee|tokopedia|lazada|buku|alat|bunga|kado|hadiah|charger|perabot)\b/],
];
const KATA_MASUK: [string, RegExp][] = [
  ['Gaji', /\b(gaji|gajian|thr|bonus|uang makan|tunjangan|lembur)\b/], ['Bunga', /\b(bunga|dividen|bagi hasil)\b/],
  ['Hadiah', /\b(hadiah|dikasih|angpao|cashback|kado)\b/], ['Usaha', /\b(jual|jualan|penjualan|honor|fee|klien|proyek|jasa|usaha|omzet|omset)\b/],
];
const tebak = (s: string, k: [string, RegExp][]) => (k.find(([, re]) => re.test(s)) || ['Lainnya'])[0] as string;

const V_MASUK = /\b(gaji|gajian|terima|menerima|diterima|dapat|dapet|bonus|thr|honor|fee|bunga|cashback|refund|pendapatan|pemasukan|penjualan|jual|jualan|uang masuk|dikasih|dividen|bagi hasil)\b/;
const V_KELUAR = /\b(beli|membeli|bayar|membayar|belanja|biaya|pajak|jajan|makan|minum|isi|ongkos|ongkir|parkir|tiket|sewa|kirim|sedekah|donasi|zakat|infak|servis|admin|langganan|kasih|traktir|keluar|pengeluaran)\b/;
const pos = (s: string, re: RegExp) => { const m = re.exec(s); return m ? m.index : Infinity; };
const rapi = (s: string) => {
  let x = tanpaSela(s).replace(/\s+/g, ' ').trim(), y;
  do { y = x; x = x.replace(new RegExp(`^(?:dari|ke|pakai|pake|via|uang(?! makan)|sebesar|untuk|,|\\.)\\s+`, 'i'), '').replace(new RegExp(`\\s*(?:\\b(?:${PREP.replace('masuk ke|masuk|', '')}|per|pada|sebesar|seharga|senilai|sejumlah|uang|saldo|sekarang)|[,.:=-]+)$`, 'i'), '').trim(); } while (x !== y);
  return x;
};
const besar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function baca(kalimat: string, data: Data, hariIni: string, acuan = hariIni): Hasil {
  const bersih = kalimat.trim().replace(/\s+/g, ' ');
  if (!bersih) return { tipe: 'salah', pesan: `Tulis transaksinya dulu. ${CONTOH}` };
  const penuh = bersih.toLowerCase();
  if (/\b(meminjamkan|pinjamkan|minjamkan|minjemin|minjamin|pinjamin|pinjami|piutang)\b/.test(penuh) || /^(?!saya |aku |gue |gw )[a-z]+ (pinjam|minjam|bayar (utang|hutang)|melunasi)\b/.test(penuh.replace(/^(hari ini|kemarin|(tanggal|tgl) \d+|\d+ [a-z]+) /, '')))
    return { tipe: 'salah', pesan: 'Uang yang dipinjam orang lain dari kamu belum bisa dicatat di versi 1. Belum ada yang disimpan.' };

  const t = new Teks(bersih);
  const hr = bacaTanggal(t, acuan, hariIni);
  if ('salah' in hr) return { tipe: 'salah', pesan: hr.salah };
  const tgl = hr.tgl;

  // --- nominal
  const semua = cariAngka(t.s), kuat = semua.filter(a => a.kuat);
  // jawaban atas pertanyaan ditambahkan di belakang, jadi buang nominal lama kalau perlu bertanya lagi
  const tanpa = (list: Angka[]) => { let x = bersih; const beda = bersih.length === t.asli.length; if (beda) for (const a of [...list].sort((p, q) => q.i - p.i)) x = x.slice(0, a.i) + x.slice(a.i + a.n); return x.replace(/\s+/g, ' ').trim(); };
  let nominal: number | null = null, dasarNominal = bersih, opsiNominal: { label: string; tambah: string }[] = [], tanyaNominal = 'Berapa nominalnya?';
  const tulis = (n: number) => ({ label: 'Rp' + String(n).replace(/\B(?=(\d{3})+$)/g, '.'), tambah: 'rp' + n });
  if (kuat.length === 1) nominal = kuat[0].nilai;
  else if (kuat.length > 1) { dasarNominal = tanpa(kuat); opsiNominal = kuat.map(a => tulis(a.nilai)); tanyaNominal = 'Ada beberapa nominal. Yang mana?'; }
  else if (semua.length) {
    const a = semua[semua.length - 1];
    if (a.nilai > 0) { dasarNominal = tanpa([a]); opsiNominal = [tulis(a.nilai * 1000), tulis(a.nilai)]; tanyaNominal = 'Nominalnya berapa?'; }
  }
  if (nominal !== null && nominal > 1e12) return { tipe: 'salah', pesan: 'Nominalnya terlalu besar. Cek lagi angkanya.' };
  for (const a of kuat) t.hapus(a.i, a.n, SELA); // penanda, supaya kata di kiri dan kanannya tidak dianggap berdampingan
  const kurangNominal = (): Hasil => ({ tipe: 'kurang', apa: 'nominal', tanya: tanyaNominal, dasar: dasarNominal, opsi: opsiNominal });

  // --- tambah dompet
  let m = t.ambil(/^\s*(?:tambah|tambahkan|buat|daftarkan)\s+(?=\S)/);
  if (m) {
    const jm = t.ambil(/^\s*(dompet|bank|rekening|e-?wallet|kartu kredit|cc)\b/);
    const j = jm?.[1]; t.ambil(/\b(?:dengan\s+)?(?:saldo(?: awal)?|tagihan)\b(?:\s*(?:rp\s*)?(?:0|nol)\b)?/);
    const sisa = rapi(t.asli);
    const jenis: Jenis | undefined = j === 'bank' || j === 'rekening' ? 'bank' : j === 'cc' || j === 'kartu kredit' ? 'cc' : j && /wallet/.test(j) ? 'ewallet' : undefined;
    if (!sisa && jenis !== 'cc') return { tipe: 'salah', pesan: 'Sebutkan nama dompetnya. Contoh: "tambah bank BCA saldo 5jt per 10 Des".' };
    const k = kenaliNama(sisa, jenis);
    if (!k.jenis) return { tipe: 'salah', pesan: `"${sisa}" belum dikenali. Tulis jenisnya, misalnya "tambah bank ${sisa} saldo 5jt", atau tambahkan lewat layar Dompet.` };
    if (nominal === null && !/\b(saldo|tagihan)?\s*(0|nol)\b/.test(penuh)) return { ...kurangNominal(), tanya: 'Berapa saldo awalnya?' } as Hasil;
    if (data.dompet.some(d => d.nama.toLowerCase() === k.nama.toLowerCase())) return { tipe: 'salah', pesan: `${k.nama} sudah ada di daftar dompet.` };
    return { tipe: 'baru', nama: k.nama, alias: k.alias, jenis: k.jenis, tgl, saldo: nominal ?? 0 };
  }

  const sebut = cariDompet(t, data.dompet);
  const siap = (j?: (d: Dompet) => boolean) => data.dompet.filter(d => !j || j(d));
  const pendek = (d: Dompet) => d.alias[0] || d.nama.toLowerCase();
  const tanyaDompet = (tanya: string, prep: string, list: Dompet[]): Hasil => ({ tipe: 'kurang', apa: 'dompet', tanya, dasar: bersih, opsi: list.map(d => ({ label: d.nama, tambah: `${prep} ${pendek(d)}` })) });

  // dompet yang disebut tetapi belum didaftarkan
  for (const k of KATALOG) for (const a of k.alias) {
    const mm = new RegExp(`(?:\\b(?:${PREP}|topup|top up|bank|saldo|saldo awal)\\s+)${esc(a)}(?![\\w])`).exec(t.s) || (!RANCU.has(a) && k.jenis === 'ewallet' ? new RegExp(`(?<!\\w)${esc(a)}\\s*$`).exec(t.s) : null);
    if (mm && !(RANCU.has(a) && /\bdana (darurat|sosial|pensiun)/.test(t.s)))
      return { tipe: 'salah', pesan: `${k.nama} belum ada di daftar dompet. Tambahkan dulu beserta saldo awalnya, lalu kirim lagi transaksinya.`, isi: `tambah ${k.jenis === 'bank' ? 'bank ' : ''}${a === k.nama.toLowerCase() || k.jenis === 'ewallet' ? k.nama : a.toUpperCase()} saldo ` };
  }
  if (!data.dompet.length) return { tipe: 'salah', pesan: 'Belum ada dompet. Mulai dengan saldo uang tunai kamu.', isi: 'tambah tunai saldo ' };

  // --- saldo awal / cocokkan saldo
  if (/^\s*(?:cocokkan |cek )?(?:saldo|tagihan)\b/.test(t.s) && !/\b(bayar|beli)\b/.test(t.s) && sebut.length) {
    const s0 = sebut[0], awal = /\bsaldo awal\b/.test(penuh);
    if (!s0.d) return tanyaDompet('Dompet yang mana?', '', siap(d => d.jenis === s0.umum));
    const nol = /\b(0|nol)\b/.test(t.s);
    if (nominal === null && !nol) return { ...kurangNominal(), tanya: s0.d.jenis === 'cc' ? 'Berapa tagihannya?' : 'Berapa saldonya?' } as Hasil;
    if (!awal && tgl < s0.d.tglAwal) return sebelumAwal(s0.d, tgl);
    return { tipe: awal ? 'awal' : 'cocok', dompet: s0.d, tgl, saldo: nominal ?? 0 };
  }

  // --- jenis transaksi
  const s = t.s;
  const ada = (x: Sebut) => !!(x.d || x.umum);
  const jenisDari = (x: Sebut) => x.d?.jenis || x.umum;
  let jenis: JenisTx, dari: Sebut | undefined, ke: Sebut | undefined, orang: string | undefined;
  const ccObjek = sebut.find(x => jenisDari(x) === 'cc' && !x.prep && /^(tagihan|bayar|membayar|lunasi|melunasi|pelunasan)$/.test(x.sebelum) && (x.sebelum !== 'bayar' || sebut.length > 1 || !rapi(s.replace(/\bbayar\b/, ''))));
  const vPindah = /\b(top ?up|isi (?:ulang )?saldo|transfer|tf|trf|pindah|pindahkan|pindahin|tarik|setor|ambil)\b/.exec(s)?.[1];
  const cari = (re: RegExp) => sebut.find(x => re.test(x.prep));
  const tunaiSatu = siap(d => d.jenis === 'tunai');

  if (ccObjek) {
    jenis = 'pindah'; ke = ccObjek; dari = sebut.find(x => x !== ccObjek);
  } else if (/\b(minjam|pinjam|minjem|meminjam|ngutang|berutang)\b/.test(s) || /^\s*(utang|hutang)\b/.test(s)) {
    jenis = 'pinjam'; ke = sebut[0];
  } else if (/\b(melunasi|lunasi|pelunasan|bayar (?:utang|hutang|pinjaman)|balikin|mengembalikan)\b/.test(s)) {
    jenis = 'lunas'; dari = sebut[0];
  } else if (vPindah && (() => {
    const tarik = /^(tarik|ambil)$/.test(vPindah), setor = vPindah === 'setor';
    const satu = tunaiSatu.length === 1 ? { d: tunaiSatu[0], prep: '', i: 0, sebelum: '' } : { umum: 'tunai' as Jenis, prep: '', i: 0, sebelum: '' };
    const bukanTunai = sebut.filter(x => jenisDari(x) !== 'tunai');
    if (tarik && bukanTunai.length) { dari = bukanTunai[0]; ke = sebut.find(x => x !== dari) || satu; return true; }
    if (tarik && sebut.length) { ke = sebut[0]; return true; }
    if (setor && bukanTunai.length) { ke = bukanTunai[0]; dari = sebut.find(x => x !== ke) || satu; return true; }
    ke = cari(/^(ke|masuk ke|masuk)$/);
    dari = cari(/^(dari|pakai|pake|via|lewat|menggunakan|gunakan|dengan)$/);
    if (!ke) ke = sebut.find(x => x !== dari && !x.prep);
    if (!dari) dari = sebut.find(x => x !== ke);
    return !!ke; // tanpa dompet tujuan = kirim ke orang lain, jadi pengeluaran
  })()) {
    jenis = 'pindah';
  } else {
    const masukKe = cari(/^masuk/), pm = pos(s, V_MASUK), pk = pos(s, V_KELUAR);
    const masuk = (masukKe && !/\b(beli|bayar)\b/.test(s)) || pm < pk;
    jenis = masuk ? 'masuk' : 'keluar';
    const pilih = masuk ? masukKe || cari(/^(ke|di)$/) || sebut[0] : cari(/^(pakai|pake|via|lewat|menggunakan|gunakan|dengan)$/) || cari(/^dari$/) || sebut[sebut.length - 1];
    if (masuk) ke = pilih; else dari = pilih;
  }

  const sisa = rapi(t.asli);
  const kata = sisa.replace(/\b(beli|bayar|membayar|membeli)\b/gi, '').replace(/[\d\s.,]+/g, ' ').trim();
  if ((jenis === 'keluar' || jenis === 'masuk') && !kata) return { tipe: 'salah', pesan: `Belum terbaca untuk apa. ${CONTOH}` };
  if (nominal === null && !semua.length && !sebut.some(ada) && pos(s, V_MASUK) === Infinity && pos(s, V_KELUAR) === Infinity && !/^(pindah|pinjam|lunas)$/.test(jenis))
    return { tipe: 'salah', pesan: `Belum terbaca, jadi tidak ada yang disimpan. ${CONTOH}` };
  if (nominal === null || nominal <= 0) return kurangNominal();

  const butuhDari = jenis !== 'masuk' && jenis !== 'pinjam', butuhKe = jenis !== 'keluar' && jenis !== 'lunas';
  if (butuhDari && !dari?.d) return tanyaDompet(jenis === 'pindah' ? 'Uangnya dari dompet mana?' : 'Bayarnya dari dompet mana?', jenis === 'pindah' ? 'dari' : 'pakai', siap(d => (!dari?.umum || d.jenis === dari.umum) && d.id !== ke?.d?.id && (jenis === 'keluar' || d.jenis !== 'cc')));
  if (butuhKe && !ke?.d) return tanyaDompet('Masuk ke dompet mana?', jenis === 'pindah' ? 'ke' : 'masuk', siap(d => (!ke?.umum || d.jenis === ke.umum) && d.id !== dari?.d?.id));
  if (jenis === 'pindah' && dari!.d!.id === ke!.d!.id) return { tipe: 'salah', pesan: 'Dompet asal dan tujuannya sama. Cek lagi kalimatnya.' };
  for (const x of [butuhDari && dari!.d!, butuhKe && ke!.d!]) if (x && tgl < x.tglAwal) return sebelumAwal(x, tgl);

  if (jenis === 'pinjam' || jenis === 'lunas') {
    orang = besar(rapi(t.asli.replace(/\b(minjam|pinjam|minjem|meminjam|ngutang|berutang|utang|hutang|pinjaman|melunasi|lunasi|pelunasan|bayar|balikin|mengembalikan|uang|saya|aku|sama|kepada|dari|ke|kpd)\b/gi, ' '))) || undefined;
  }
  let ket = besar(sisa);
  if (jenis === 'pindah') ket = ccObjek ? 'Bayar tagihan kartu kredit' : 'Pindah uang';
  if (jenis === 'pinjam') ket = orang ? `Pinjam dari ${orang}` : 'Pinjam uang';
  if (jenis === 'lunas') ket = orang ? `Bayar pinjaman ke ${orang}` : 'Bayar pinjaman';
  return { tipe: 'tx', tx: {
    tgl, jenis, nominal, ...(butuhDari ? { dari: dari!.d!.id } : {}), ...(butuhKe ? { ke: ke!.d!.id } : {}),
    ...(jenis === 'keluar' ? { kategori: tebak(s, KATA) } : jenis === 'masuk' ? { kategori: tebak(s, KATA_MASUK) } : {}),
    ket, ...(orang ? { orang } : {}), kalimat: bersih,
  } };
}

function sebelumAwal(d: Dompet, tgl: string): Hasil {
  const [y, m, h] = tgl.split('-').map(Number);
  return { tipe: 'salah', pesan: `Saldo awal ${d.nama} baru dimulai setelah tanggal itu. Mundurkan dulu saldo awalnya, lalu kirim lagi transaksinya.`, isi: `saldo awal ${d.alias[0] || d.nama} per ${h}/${m}/${y} ` };
}

// Untuk isian tanggal di formulir dompet: "10/12/2026", "10 Des", "kemarin".
export function tanggalDari(teks: string, hariIni: string): string | null {
  const t = new Teks(teks.trim()), r = bacaTanggal(t, hariIni, hariIni);
  return 'tgl' in r && !t.s.trim() ? r.tgl : null;
}
export const angkaDari = (teks: string) => { const a = cariAngka(teks.toLowerCase().trim()); return a.length === 1 && !(teks.slice(0, a[0].i) + teks.slice(a[0].i + a[0].n)).trim() ? a[0].nilai : null; };

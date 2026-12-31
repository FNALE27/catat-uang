// Nama bank memakai nama resmi PT, e-wallet memakai nama merek.
// Tambah bank baru: cukup tambah satu baris [nama, singkatan yang diketik di chat].
export type Jenis = 'bank' | 'ewallet' | 'tunai' | 'cc';

const BANK: [string, string[]][] = [
  ['PT Bank Central Asia Tbk', ['bca']],
  ['PT Bank Mandiri (Persero) Tbk', ['mandiri', 'livin']],
  ['PT Bank Rakyat Indonesia (Persero) Tbk', ['bri', 'brimo']],
  ['PT Bank Negara Indonesia (Persero) Tbk', ['bni', 'wondr']],
  ['PT Bank Tabungan Negara (Persero) Tbk', ['btn']],
  ['PT Bank Syariah Indonesia (Persero) Tbk', ['bsi']],
  ['PT Bank CIMB Niaga Tbk', ['cimb niaga', 'cimb']],
  ['PT Bank Permata Tbk', ['permata']],
  ['PT Bank Danamon Indonesia Tbk', ['danamon']],
  ['PT Bank OCBC NISP Tbk', ['ocbc nisp', 'ocbc']],
  ['PT Bank Pan Indonesia Tbk', ['panin']],
  ['PT Bank Maybank Indonesia Tbk', ['maybank']],
  ['PT Bank Mega Tbk', ['mega']],
  ['PT Bank SMBC Indonesia Tbk', ['smbc', 'jenius', 'btpn']],
  ['PT Bank Jago Tbk', ['jago']],
  ['PT Bank Seabank Indonesia', ['seabank']],
  ['PT Bank Digital BCA', ['blu']],
  ['PT Bank Neo Commerce Tbk', ['neobank', 'bnc']],
  ['PT Bank Muamalat Indonesia Tbk', ['muamalat']],
];
const EWALLET: [string, string[]][] = [
  ['GoPay', ['gopay', 'go-pay']], ['OVO', ['ovo']], ['DANA', ['dana']],
  ['ShopeePay', ['shopeepay', 'shopee pay', 'spay']], ['LinkAja', ['linkaja', 'link aja']],
  ['AstraPay', ['astrapay']], ['i.saku', ['i.saku', 'isaku']],
];
export const KATALOG = [
  ...BANK.map(([nama, alias]) => ({ nama, alias, jenis: 'bank' as Jenis })),
  ...EWALLET.map(([nama, alias]) => ({ nama, alias, jenis: 'ewallet' as Jenis })),
];

export const LABEL_JENIS: Record<Jenis, string> = {
  bank: 'Bank', ewallet: 'E-wallet', tunai: 'Tunai', cc: 'Kartu kredit',
};

// "BCA" -> PT Bank Central Asia Tbk; "BCA Bisnis" -> PT Bank Central Asia Tbk (Bisnis)
export function kenaliNama(teks: string, jenis?: Jenis) {
  const asli = teks.trim().replace(/\s+/g, ' ');
  const t = asli.toLowerCase();
  if (jenis === 'cc' || (!jenis && /^(cc|kartu kredit)\b/.test(t))) {
    const sisa = asli.replace(/^(cc|kartu kredit)\s*/i, '');
    const l = sisa.toLowerCase();
    return { jenis: 'cc' as Jenis, nama: sisa ? `Kartu kredit ${sisa}` : 'Kartu kredit', alias: sisa ? [`cc ${l}`, `kartu kredit ${l}`] : ['cc', 'kartu kredit'] };
  }
  if (jenis === 'tunai' || (!jenis && /^(uang )?(tunai|cash)$/.test(t)))
    return { jenis: 'tunai' as Jenis, nama: /^(uang )?(tunai|cash)?$/.test(t) ? 'Tunai' : asli, alias: /^(uang )?(tunai|cash)?$/.test(t) ? ['tunai', 'cash'] : [t] };
  for (const k of KATALOG) {
    if (jenis && jenis !== k.jenis) continue;
    if (k.nama.toLowerCase() === t) return { jenis: k.jenis, nama: k.nama, alias: [...k.alias, t] };
    for (const a of [...k.alias].sort((x, y) => y.length - x.length)) {
      if (t === a) return { jenis: k.jenis, nama: k.nama, alias: [...k.alias, k.nama.toLowerCase()] };
      if (t.startsWith(a + ' ')) return { jenis: k.jenis, nama: `${k.nama} (${asli.slice(a.length + 1)})`, alias: [t] };
    }
  }
  return { jenis: jenis ?? null, nama: asli, alias: [t] };
}

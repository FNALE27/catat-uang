// Semua tanggal disimpan sebagai teks "2026-12-31" sesuai jam HP.
const p2 = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const buatTanggal = (y: number, m: number, d: number) => {
  const x = new Date(y, m - 1, d);
  return x.getMonth() === m - 1 && x.getDate() === d ? iso(x) : null;
};
export const geser = (t: string, hari: number) => {
  const [y, m, d] = t.split('-').map(Number);
  return iso(new Date(y, m - 1, d + hari));
};
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const SINGKAT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const tglPendek = (t: string) => { const [y, m, d] = t.split('-').map(Number); return `${d} ${SINGKAT[m - 1]} ${y}`; };
export const namaBulan = (b: string) => { const [y, m] = b.split('-').map(Number); return `${BULAN[m - 1]} ${y}`; };
export const geserBulan = (b: string, n: number) => { const [y, m] = b.split('-').map(Number); return iso(new Date(y, m - 1 + n, 1)).slice(0, 7); };

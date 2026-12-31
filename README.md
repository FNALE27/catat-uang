# Catat Uang

Aplikasi Android untuk mencatat keuangan pribadi lewat chat. Kebutuhan lengkapnya ada di PRD Catat Uang.

## Membuat APK
Setiap perubahan di cabang `main` membuat APK baru secara otomatis. Lihat prosesnya di tab **Actions**, lalu unduh `catat-uang.apk` dari **Releases**.

## Isi folder
| File | Isi |
| --- | --- |
| `src/baca.ts` | Aturan membaca kalimat |
| `src/bank.ts` | Daftar nama bank dan e-wallet |
| `src/buku.ts` | Saldo, penyesuaian, laporan |
| `src/Chat.tsx`, `src/LayarDompet.tsx`, `src/Laporan.tsx` | Tiga layar aplikasi |
| `src/simpan.ts` | Penyimpanan di HP dan cadangan |
| `uji/inti.ts` | Uji kalimat dan uji angka dari PRD |

## Mencoba di laptop (butuh Node.js 22)
`npm install`, lalu `npm run uji` untuk uji hitungan atau `npm run web` untuk melihat tampilannya di browser.

Jangan mengunggah file cadangan (`catat-uang-*.json`) ke GitHub, karena isinya catatan keuangan kamu.

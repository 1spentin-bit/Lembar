# Lembar • Rak Buku Digital

Aplikasi web pribadi untuk membaca PDF, EPUB berbasis teks, dan TXT. Koleksi, lemari, penanda, dan posisi baca mengikuti akun. Salinan untuk penggunaan offline disimpan hanya di peramban yang dipilih.

**[Buka aplikasi privat](https://lembar-baca-naringgul.swoonymimosa32.chatgpt.site)**

## Mulai membaca

1. Gunakan tautan di atas dan masuk dengan akun ChatGPT pemilik.
2. Buka Koleksi, pilih lemari atau buat lemari baru. Pilih Impor dan pilih berkas. Berkas asli dari APK perlu diimpor satu kali. Data lokal APK lama tidak otomatis disalin.
3. Tunggu sampai ikon awan menunjukkan Tersinkron. Pada perangkat lain buka tautan yang sama dan gunakan akun yang sama. Tekan ikon awan dan pilih Sinkronkan sekarang bila perlu.
4. Untuk offline, pilih menu tiga titik buku lalu Simpan di perangkat. Periksa kesiapan pembaca offline melalui ikon awan. Data situs dapat hilang jika penyimpanan peramban dibersihkan. Gunakan perangkat pribadi dan simpan berkas asli.
5. Gunakan menu peramban untuk menambahkan Lembar ke layar utama. Di iPhone gunakan menu Bagikan pada Safari. Buka alamat aplikasi privat, bukan halaman pengantar GitHub Pages.

PDF dan EPUB tanpa sandi maksimal 50 MB per berkas. TXT UTF-8 maksimal 5 MB. Tata letak EPUB dikonversi menjadi teks. Format EPUB berbasis gambar tidak didukung.

## Untuk GitHub

Ekstrak ZIP. Simpan seluruh isi di repositori pribadi jika hanya pemilik yang membutuhkan kode. Jangan sertakan dokumen pribadi, data akun, atau kunci akses.

Folder **docs** berisi halaman masuk statis untuk GitHub Pages. Halaman ini hanya membuka alamat Lembar privat. Untuk menerbitkannya, pilih sumber Pages dari cabang main dan folder /docs bila tersedia di akun Anda. Alamat situs privat terlihat di halaman ini. Pengunjung tetap harus mendapatkan akses pada aplikasi asli. Jangan aktifkan Pages jika ingin merahasiakan alamat itu.

GitHub Pages tidak menjalankan API atau menyimpan file akun. Mengubah salinan kode GitHub tidak memperbarui aplikasi yang sudah dihosting secara otomatis. Kode aplikasi di luar folder docs memerlukan lingkungan server, D1, R2, serta integrasi identitas yang tepercaya. Salinan ini tidak berisi identitas proyek produksi, data pengguna, atau kredensial.

## Pengembangan

- Gunakan Node.js 24, npm ci, lalu npm run build. Informasi teknis ada di BUILD.md.
- npm run dev menjalankan pratinjau pengembangan. Ikuti petunjuk migrasi lokal D1 dan simulasi masuk di BUILD.md untuk lingkungan portabel.
- node tests/cloud.mjs memeriksa revisi bersamaan dan pemisahan akun dengan SQLite dalam memori serta penyimpanan objek tiruan.
- app/route.ts menyajikan halaman utama. public/offline.html berisi salinan kerangka halaman. Sesuaikan keduanya jika struktur antarmuka berubah dan perbarui nomor cache di public/sw.js.
- public/main.js menangani lemari dan pembaca. public/sync.js menangani antrean perubahan, penyimpanan lokal, dan koneksi server.
- app/api/library menggunakan D1 untuk katalog per akun. app/api/books menggunakan R2 untuk buku dan gambar sampul. Sediakan autentikasi terverifikasi dari penyedia hosting sebelum menjalankan API. Jangan menerima header identitas yang ditentukan pengunjung secara langsung.
- Lisensi PDF.js dan fflate tersedia di public/vendor.

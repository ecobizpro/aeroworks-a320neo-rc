# AeroWorks A320neo · CAD & CFD Workbench (RC 1:36 Twin 40 mm EDF)

Workbench rekayasa interaktif berbasis web untuk pembelajaran, perancangan awal (*preliminary design*), dan dokumentasi teknis pesawat **RC 1:36 Airbus A320neo Twin 40 mm Brushless EDF** — lengkap dengan model CAD 3D prosedural, gambar kerja 2D/3D per komponen, kalkulator aerodinamika & CFD, simulator remote control, skema kelistrikan & mikrokontroler, layout PCB 2-layer, serta firmware C++ siap *flash*.

- **Live Demo (GitHub Pages):** https://ecobizpro.github.io/aeroworks-a320neo-rc/
- **Repositori:** https://github.com/ecobizpro/aeroworks-a320neo-rc
- **Pembuat:** Eko Sungkowo ([facebook.com/eko.dzanuri](https://www.facebook.com/eko.dzanuri))

---

## Spesifikasi Referensi (Skala 1:36 RC)

| Parameter | Nilai |
| --- | --- |
| Rentang Sayap (*Wingspan*) | **994 mm** |
| Panjang Badan (*Length*) | **1.044 mm** |
| Bobot Kosong / AUW | **640 g** / **650 g** |
| Propulsi | **2× 40 mm Brushless EDF** (rotor 11-bilah, 4.300 KV) |
| ESC | **2× 25 A Brushless ESC** (kabel merah BEC dilepas) |
| Baterai Utama | **LiPo 3S 11,1 V** (1800 / 2200 mAh, XT60 16 AWG) |
| Bus Daya Kontrol | **UBEC Eksternal 5 V / 3–5 A** |
| Aktuator | **9× Servo Mikro 5 g** + **3× Electric Worm-Drive Retract** |

---

## Struktur Navigasi & Fitur Utama

Navigasi atas disusun ke dalam **4 kelompok**:

### 1. Desain
- **CAD** — Perakitan 3D lengkap Airbus A320neo (Three.js), pohon komponen, mode tampilan (`Shaded`, `Composite`, `X-Ray`), *cutaway*, dan kamera preset termasuk *close-up* roda depan.
- **Part 2D/3D** — Lembar gambar kerja **2D proyeksi (Depan / Atas / Samping)** dan **pratinjau 3D interaktif per komponen** untuk 29 sub-rakitan, lengkap dengan mekanisme animasi dan tombol fokus makro untuk:
  - Roda pendarat depan & **motorizer retract** (*open-frame worm-drive*)
  - **Hub & poros kipas EDF 40 mm** (*hollow spinner*, *split-collet*, 11 bilah)
  - **Rudder** (`DETAIL H` engsel pin dua-daun & pushrod)
  - **Elevator** (`DETAIL E` engsel pin & U-wire joiner baja Ø1,5 mm)
  - **Spoiler / Airbrake** (`DETAIL S` *torque rod* Ø1,5 mm, 4 bearing, crank arm & 5 panel/sayap)
  - **Aileron kiri & kanan** (`DETAIL A` servo 5 g *flat-mount*, dual clevis & 3 engsel pin)
  - **Flap Fowler kiri & kanan** (`DETAIL F` 3 rel Fowler track CNC, *dual roller*, gerak *slide* mundur-turun `0°–40°`)
- **Desain RC** — Kalkulator perancangan awal pesawat RC (beban sayap, *thrust-to-weight*, ukuran baterai, estimasi durasi terbang).

### 2. Analisis
- **CFD** — Visualisasi *streamline*, vektor gaya angkat/hambat/dorong, dan kontur kecepatan/tekanan.
- **Aero** — Kalkulator aerodinamika interaktif dengan persamaan LaTeX (MathJax offline).
- **Polar** — Grafik kurva polar `CL/CD`, sudut serang, dan *speed sweep*.
- **EDF 40mm** — Analisis performa propulsi *twin ducted fan*.

### 3. Kontrol
- **Remote RC** — Dek simulator pemancar RC virtual (gimbal, throttle kembar, flap, spoiler, retract gear, dan *spoiler/airbrake*).
- **HMI** — Panel kendali fase terbang dan telemetri secara langsung.

### 4. Listrik
- **Wiring** — Skema kelistrikan penuh (`LiPo 3S → Dual ESC 25 A → UBEC 5 V → RX/Gyro → Aktuator`), ringkasan anggaran arus/massa, tabel spesifikasi 7 kolom, serta sub-tab **Mainboard MCU (STM32F405)** dan **Remote TX (ESP32-S3)** lengkap dengan pinout & BOM.
- **Skema PCB** — Layout **PCB 2-Layer interaktif** (`F.Cu`, `B.Cu`, `F.SilkS`, `Dimensi`) dengan fitur **Unduh SVG** dan aturan desain KiCad / EasyEDA:
  - **Mainboard `A320-FCU v1.0`** — `36 × 36 mm` (pola baut `30,5 × 30,5 mm`, tembaga 2 oz, `STM32F405RGT6`)
  - **Remote TX `A320-TX v1.0`** — `72 × 48 mm` (`64 × 40 mm` M3, tembaga 1 oz, `ESP32-S3-WROOM-1`)
- **Firmware** — Kode sumber C++ Arduino / PlatformIO siap *Salin* atau *Unduh `.ino`*:
  - `A320_Mainboard_STM32F405.ino` (12× hardware timer 50 Hz, IMU stabilizer 250 Hz, failsafe 400 ms, *slow flap transit*, *gear-locked NWS mix*, interlock ARM/disarm, telemetri tegangan 3S)
  - `A320_RemoteTX_ESP32S3.ino` (6× ADC1, cubic expo, OLED telemetri SSD1306, radio NRF24L01+ PA/LNA + CRC-8 & ACK payload, *boot throttle safety check*)

---

## Teknologi yang Digunakan

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide Icons
- **3D Engine:** Three.js (`OrbitControls`, `RoomEnvironment`)
- **Matematika:** `mathjax-full` (`/public/vendor/mathjax-tex-svg.js`)
- **Font:** Plus Jakarta Sans & IBM Plex Mono (SIL OFL)
- **Target Hardware Firmware:** `STM32F405RGT6` & `ESP32-S3-WROOM-1` (`RF24`, `Adafruit MPU6050`, `Adafruit GFX`, `Adafruit SSD1306`, `STM32duino`, `ESP32 Arduino Core`)

---

## Menjalankan Secara Lokal

Prasyarat: **Node.js 22+**

```bash
# 1. Clone repositori
git clone https://github.com/ecobizpro/aeroworks-a320neo-rc.git
cd aeroworks-a320neo-rc

# 2. Install dependensi
npm install --legacy-peer-deps

# 3. Jalankan server pengembangan (port 3000)
npm run dev

# 4. Type-check & build produksi
npm run lint
npm run build
```

---

## Deploy Otomatis (GitHub Pages)

Repositori ini sudah dilengkapi workflow `.github/workflows/deploy.yml` menggunakan **Node.js 22**, `npm install --legacy-peer-deps`, dan `npm run build` (`base: './'` di `vite.config.ts`). Setiap *push* ke branch `main` akan otomatis membangun folder `dist/` dan menerbitkannya ke GitHub Pages.

---

## Lisensi, Atribusi & Disclaimer

- Aplikasi ini dibuat oleh **Eko Sungkowo** ([facebook.com/eko.dzanuri](https://www.facebook.com/eko.dzanuri)) menggunakan **Gemini** sebagai **bahan belajar** di bidang aerodinamika, mekanika aktuator, kelistrikan, serta desain pesawat RC.
- **Kode sumber proyek ini bersifat *open source* di bawah lisensi MIT** (lihat file [`LICENSE`](./LICENSE)) — mencakup kode aplikasi, model prosedural 3D/2D, skema kelistrikan & mainboard/TX, layout PCB, serta contoh firmware C++. Silakan digunakan, dipelajari, dibagikan, dan dikembangkan lebih lanjut dengan tetap mencantumkan atribusi pembuat serta menghormati **Google & Gemini** sebagai **AI Developer / AI Provider**.
- **Pihak Ketiga & Layanan AI:** Pustaka web yang digunakan (React, Three.js, Vite, Tailwind CSS, Lucide, Express, TypeScript, esbuild, `@google/genai`, dan MathJax) tetap tunduk pada lisensi **MIT / Apache-2.0** masing-masing; font menggunakan **SIL OFL**; pustaka firmware yang dirujuk mengikuti lisensi terbuka masing-masing. Layanan dan model **Google & Gemini** sendiri bersifat *proprietary* (bukan open source).
- **Merek Dagang:** Nama **Airbus** dan **A320neo** adalah merek dagang terdaftar milik **Airbus S.A.S.** Proyek ini merupakan model skala edukasi tidak resmi (*unofficial educational model*) dan tidak berafiliasi dengan maupun disponsori oleh Airbus.
- **Keselamatan:** Seluruh perhitungan, grafik, simulasi CFD/3D, skema kelistrikan/PCB, dan contoh firmware ditujukan untuk pembelajaran dan perancangan awal (*preliminary design*). Sebelum perakitan dan penerbangan pesawat RC secara nyata, wajib lakukan *bench test* fisik (kalibrasi ESC, arah gerak bidang kendali, uji *failsafe*, dan keamanan baterai LiPo) serta patuhi standar keselamatan penerbangan model yang berlaku.

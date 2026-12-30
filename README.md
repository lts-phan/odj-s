# ODJ-S

Açık kaynak, 4 kanallı DJ kontrolcüsü projesi. Bu depoda cihazın çalan 3B simülatörü var: DJ'liğe başlamak için gerçek bir cihaz gerekmez.

[English below](#english)

## İndir ve kur
Kodlama bilmen gerekmez. [Son sürüm sayfasından](../../releases/latest) bilgisayarına uygun dosyayı indir:

| Bilgisayar | Dosya |
|---|---|
| Windows 10 ve üstü | `ODJ-S-Windows.exe` |
| Mac | `ODJ-S-Mac.dmg` |

**Windows:** Dosyaya çift tıkla. "Windows bilgisayarınızı korudu" uyarısı çıkarsa *Ek bilgi*, ardından *Yine de çalıştır* seç.

**Mac:** Dosyayı aç, ODJ-S'i Uygulamalar klasörüne sürükle ve aç. Mac ilk açılışı engellerse *Sistem Ayarları > Gizlilik ve Güvenlik* sayfasının altından *Yine de Aç* seç.

Uyarıların nedeni, uygulamanın henüz ücretli geliştirici sertifikasıyla imzalanmamış olması.

## Neler var
- 4 deck, 4 kanal mikser, dört bantlı EQ (HI, MID, LOW, SUB), 16 beat efekti
- Scratch, tempo, sync, loop, slip
- 8 pad, dört pad modu: hot cue, beat (4 atlama, 4 loop), stems (vokal, melodi, bas, davul), key shift
- Miksini WAV olarak kaydetme
- Beatmatch'ten efektle çıkışa yedi ders
- Bilgisayarındaki parçalarla, rekordbox USB'siyle ve rekordbox XML'iyle çalışır
- Türkçe ve İngilizce

Stem ayırma bilgisayarında, yapay zekâ modeli olmadan çalışır. Kabaca ayırır, vokal her parçada temiz çıkmaz.

Açtığın müzikler bilgisayarından çıkmaz. Uygulama internetsiz çalışır.

## Kendi müziğinle çal
| Kaynak | Nasıl açılır | Neler gelir |
|---|---|---|
| **Bilgisayarındaki parçalar** | *Kendi parçalarını ekle* | MP3, WAV, FLAC, M4A, OGG. BPM ve grid otomatik bulunur |
| **Rekordbox USB'si** | *Rekordbox USB'sini aç*, sonra belleğin en üst klasörü | Playlist, BPM, grid ve hot cue |
| **Rekordbox XML** | *Rekordbox XML dosyasını aç*, sonra müzik klasörün | Playlist, BPM, grid ve hot cue |

- USB'yi rekordbox'ta **Device Library** olarak dışa aktar. Yalnızca OneLibrary (Device Library Plus) içeren USB'de playlist'ler okunamaz, parçalar tek liste olarak açılır.
- XML için rekordbox'ta *Dosya* menüsünden koleksiyonu XML olarak dışa aktar.
- Rekordbox'ın bilgisayardaki kendi kitaplığı şifreli olduğu için doğrudan okunamaz.

## Geliştirmek için
Node.js 22 gerekir.

```
npm install
npm start
```

- `web/`: simülatör (`app.js` arabirim, `engine.js` ses motoru, `stems.js` stem ayırma, `rb.js` rekordbox okuyucu, `lang.js` metinler)
- `desktop/`: masaüstü penceresi (Electron)
- `.github/workflows/release.yml`: kurulum dosyalarını üretir

Yeni sürüm çıkarmak için `package.json` içindeki `version` değerini artırıp main'e gönder. Dosyalar kendiliğinden Releases'a eklenir.

## Lisans
Kod ve model [MIT](LICENSE). Örnek parçalar ve bileşenler kendi lisanslarıyla gelir: [CREDITS.md](CREDITS.md).

Rekordbox, AlphaTheta'nın markasıdır. Bu proje AlphaTheta ile bağlantılı değildir.

---

## English
Open-source 4-channel DJ controller project. This repository holds its playable 3D simulator, so you can start learning to DJ without a real device.

### Download
No coding needed. Get the file for your computer from the [latest release](../../releases/latest): `ODJ-S-Windows.exe` or `ODJ-S-Mac.dmg`.

**Windows:** double-click it. If Windows shows a warning, choose *More info*, then *Run anyway*.

**Mac:** open it, drag ODJ-S to Applications and open it. If macOS blocks the first launch, go to *System Settings > Privacy & Security* and choose *Open Anyway*.

The warnings appear because the app is not signed with a paid developer certificate yet.

### Features
- 4 decks, 4-channel mixer, four-band EQ, 16 beat effects
- Scratch, tempo, sync, loops, slip
- 8 pads with four modes: hot cue, beat, stems, key shift
- Record your mix as WAV
- Seven lessons, from your first track to echo out
- Turkish and English, works offline

### Play your own music
| Source | How to open it | What you get |
|---|---|---|
| **Tracks on your computer** | *Add your own tracks* | MP3, WAV, FLAC, M4A, OGG. BPM and grid are detected |
| **Rekordbox USB** | *Open a rekordbox USB*, then the top folder of the stick | Playlists, BPM, grid and hot cues |
| **Rekordbox XML** | *Open a rekordbox XML*, then your music folder | Playlists, BPM, grid and hot cues |

- Export the USB from rekordbox as **Device Library**. If it only has OneLibrary (Device Library Plus), playlists can't be read and the tracks open as a single list.
- For XML, export your collection from the *File* menu in rekordbox.
- The rekordbox library on your computer is encrypted and can't be read directly.

### Development
Node.js 22. Run `npm install`, then `npm start`. To release, raise `version` in `package.json` and push to main.

Code and model are [MIT](LICENSE). Sample tracks and components keep their own licenses, see [CREDITS.md](CREDITS.md). Rekordbox is a trademark of AlphaTheta. This project is not affiliated with AlphaTheta.

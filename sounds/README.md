# sounds/ — ses ve müzik dosyaları

Uygulama hiçbir dosya olmadan da çalışır. Dosya yoksa tarayıcı sentetik ses kullanır, hata vermez.

Kendi MP3 dosyalarını koyarken adı birebir aşağıdaki gibi olmalı.

## Fon müziği (sayfa bazlı, döngü halinde çalar)
| Dosya adı | Hangi sayfalarda | Tarz önerisi |
|---|---|---|
| `giris.mp3` | Kapak, Sayfa 1, Sayfa 13 (imza) | Neşeli, merak uyandıran açılış teması |
| `orman_neseli.mp3` | Sayfa 2, Sayfa 6, Sayfa 9 | Ormanda tempo artan, kuşlu, neşeli |
| `yol_ayrimi_gizem.mp3` | Sayfa 3, Sayfa 4 | Gizemli, hafif gergin, karar anı |
| `kurtarma.mp3` | Sayfa 5, Sayfa 7 | Cesaret ve kurtarma duygusu, yükselen |
| `kopru_oyun.mp3` | Sayfa 8 (köprü oyunu) | Oyun ruhunda, ritmik, dokunaklı |
| `bilge_agac_final.mp3` | Sayfa 10, 11, 12 | Sihirli, duygusal, tatlı bir final |

Not: Buradaki "Sayfa N", ekrandaki sayfa göstergesinin numarasıdır.

## Yedek atmosfer dosyaları (isteğe bağlı)
Adı geçen ana müzik bulunamazsa önce bunlar aranır:
`amb-calm.mp3`, `amb-forest.mp3`, `amb-wind.mp3`, `amb-cave.mp3`,
`amb-water.mp3`, `amb-star.mp3`

## Efekt sesleri
| Dosya | Ne zaman çalar |
|---|---|
| `click.mp3` | Butona basılınca |
| `page-turn.mp3` | Sayfa çevrilince |
| `wood-place.mp3` | Tahta köprüye yerleşince |
| `success.mp3` | Köprü tamamlandı melodisi |
| `fanfare.mp3` | Doğru yol ve karşıya geçiş |
| `sparkle.mp3` | Sihirli parıltı, parmak izi bırakma |
| `applause.mp3` | Kutlama alkışı |
| `soft-no.mp3` | Güneşli yol seçildiğinde kibar uyarı |

## Kurallar
- Biçim: MP3, mümkünse 128-192 kbps.
- Müzikler döngüye alınır; baş ve son sese hazır olsun.
- Müzik/efekt dengesi üst bardaki ses ayarından da ayarlanabilir.
- Yayınlarken (Vercel/GitHub Pages) bu klasörle birlikte yüklenir.

## Şu an koyulan dosyalar (kaynak bilgisi)
Yedi fon müziği arşivden indirildi: J.S. Bach — "Open Goldberg Variations",
piyano: Kimiko Ishizaka. Bu kayıtlar kamu malıdır (CC0 / public domain);
kaynak: archive.org öğesi `OpenGoldbergVariations`. Serbestçe kullanılabilir.

| Dosya | Eser / bölüm |
|---|---|
| `giris.mp3` | Variatio 5 (canlı) |
| `orman_neseli.mp3` | Variatio 19 (hafif, dans gibi) |
| `yol_ayrimi_gizem.mp3` | Variatio 15 (yumuşak, gizemli) |
| `kurtarma.mp3` | Variatio 25 (yavaş, sıcak) |
| `kopru_oyun.mp3` | Variatio 7 (ritmik giga) |
| `bilge_agac_final.mp3` | Aria da capo (huzurlu kapanış) |
| `imza_sayfasi.mp3` | Aria (açılış teması, tatlı) |

Efekt sesleri için dosya yok; tarayıcıda sentetik üretilir.

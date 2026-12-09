# Haber Portalı

Yönetim panelinden tamamen yönetilebilen, mobil uyumlu haber portalı.
Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Prisma 6 · PostgreSQL · Redis (isteğe bağlı) · S3 uyumlu depolama.

## Hızlı kurulum

```bash
cp .env.example .env            # değerleri düzenleyin
npm install
npx prisma migrate deploy       # tabloları oluşturur
npm run db:seed                 # roller, ilk yönetici, kategoriler, menü, ana sayfa düzeni, sabit sayfalar
npm run db:sample               # (isteğe bağlı) ÖRNEK içerik ekler
npm run build && npm start      # http://localhost:3000  ·  panel: /admin
```

Docker ile: `.env` dosyasını hazırlayıp `docker compose up -d --build`.

İlk yönetici `ADMIN_EMAIL` / `ADMIN_PASSWORD` ile oluşur (verilmezse parola konsola yazılır). İlk girişten sonra
**Profilim** ekranından parolanızı değiştirip iki aşamalı doğrulamayı açın.

## Örnek veriler ve gerçek içerik

`npm run db:sample` ile eklenen her kayıt `isSample = true` olarak işaretlenir; panelde "Örnek veri" rozetiyle görünür.
**Site Ayarları › Örnek veriler** ekranındaki tek düğmeyle tamamı silinir. Gerçek içerikler etkilenmez.
Örnek videolar, Blender Foundation'ın açık lisanslı (CC-BY) filmlerinin resmi YouTube gömmeleridir.

## Yönetim panelinden yönetilenler

| Ekran | Neler yapılır |
|---|---|
| Site Ayarları | Site adı, logo, favicon, slogan, iletişim; renkler ve tasarım; SEO varsayılanları; GA4, Search Console, Bing/Yandex doğrulama, AdSense, Ad Manager; sosyal medya; manşet modu; son dakika bandı; yorum filtresi; bülten; çerez bildirimi; özel head/body kodu |
| Ana Sayfa Düzeni | Bölümleri ekle/sil, sırala, gizle/göster; içerik sayısı, yerleşim (ızgara, solda büyük, liste, numaralı, kaydırmalı), arka plan ve vurgu rengi; kategori blokları; reklam ve özel HTML bölümleri |
| Menüler | Üst menü, alt bilgi menüsü ve mobil sabit alt menü; alt menüler, sıralama, vurgulu öğe |
| Kategoriler | Kategori ve alt kategori, görsel, renk, sıralama, SEO başlık/açıklama |
| Haberler | Taslak, incelemede, planlandı, yayında, arşivde; ileri tarihli otomatik yayın; toplu işlemler; filtreler; ek fotoğraflar; video bağlantısı; SEO ve sosyal medya alanları; kayıt geçmişi (oluşturan, düzenleyen, onaylayan, yayınlayan) |
| Manşet Yönetimi | Elle ya da otomatik manşet, sıralama, manşete özel görsel ve başlık |
| Videolar | YouTube, Vimeo, Dailymotion, Facebook, Instagram Reels, TikTok, diğer iframe; kaynak otomatik algılama ve önizleme; lisanslı video yükleme (lisans bilgisi zorunlu); okuyucu gönderimlerinin onayı; izlenme sayısı; sıralama |
| Foto Galeriler | Çoklu yükleme, açıklama, sıralama, haberle ilişkilendirme |
| Yorumlar | Onay, red, spam, silme; yasaklı kelime ve bağlantı filtresi |
| Reklam Alanları | Görsel/kod/video öncesi reklam; yerleşim, cihaz, kategori, tarih aralığı, öncelik; gösterim ve tıklama |
| Kullanıcılar, Roller | 8 hazır rol; her rolün yetkileri tek tek düzenlenebilir; yeni rol; oturum kapatma; 2FA sıfırlama |
| İşlem Kayıtları | Tüm yönetici işlemleri (kim, ne, ne zaman, IP) |

## Roller

Süper Yönetici, Yönetici, Editör, Haber Editörü, Muhabir, Video Editörü, Köşe Yazarı, Analiz ve Raporlama Yetkilisi.
Muhabir ve köşe yazarı yayınlayamaz; "Onaya gönder" ile editöre iletir. Yapay zekâ destekli olarak işaretlenen içerik editör onayı olmadan yayına girmez.

## Mimari

```
src/
  app/(site)/        ziyaretçi sayfaları: ana sayfa, /haber/[slug], /[kategori], /son-dakika, /video, /galeri, /yazarlar, /arama, /favoriler, /sayfa/[slug]
  app/admin/         yönetim paneli (giriş, 2FA, tüm modüller) ve sunucu eylemleri (_actions)
  app/api/           yükleme, okunma sayacı, reklam tıklaması, cron, favoriler
  app/sitemap.ts, robots.ts, news-sitemap.xml, rss.xml, manifest.ts
  lib/               db, auth (oturum, roller), settings, content (sorgular), storage (yerel/S3), video, sanitize, rate-limit, audit
  components/        admin ve site bileşenleri
prisma/schema.prisma veritabanı şeması · prisma/seed.ts kurulum ve örnek veri
```

## Güvenlik

- Parolalar bcrypt (12) ile saklanır; güçlü parola politikası; 5 hatalı denemede 15 dk kilit; IP başına giriş hız sınırı
- Oturum: rastgele 256 bit belirteç, veritabanında SHA-256 özeti, httpOnly + SameSite=Lax + (üretimde) Secure çerez, 12 saat
- TOTP ile iki aşamalı doğrulama (Google/Microsoft Authenticator)
- Sunucu eylemlerinde Next.js köken (CSRF) denetimi; yükleme uç noktasında ayrıca köken denetimi
- Haber HTML'i sunucuda beyaz listeyle temizlenir (XSS); Prisma parametreli sorgular (SQL injection)
- Yüklenen görseller yeniden kodlanır (meta veri ve gömülü içerik temizlenir); dosya türü içerikten doğrulanır
- Yorum, bülten, video gönderimi ve girişte hız sınırı (Redis varsa Redis, yoksa bellek)
- KVKK: yorum ve abonelikte açık rıza; ziyaretçi istatistikleri IP saklamadan, günlük değişen özetle tutulur; çerez onayı GA4 rıza moduna bağlıdır

## Planlı yayın

İleri tarihli haberler yayın saatinde otomatik yayına girer (her istekte 30 sn'de bir kontrol). Trafiğin az olduğu saatler için
sunucu cron'u ekleyin: `* * * * * curl -s -H "Authorization: Bearer $CRON_SECRET" https://site/api/cron/publish`

## Yedekleme

`scripts/backup.sh /yedek/klasoru` veritabanını ve yüklenen dosyaları yedekler, 14 günden eskileri siler (cron ile günlük çalıştırın).

## Sonraki aşamalar

Yapay zekâ editör asistanı (başlık önerisi, özet, etiket/kategori önerisi, imla), e-posta gönderimi (bülten çift onay, bildirim),
web push bildirimleri ve PWA çevrimdışı önbellek, Redis sayfa önbelleği ve CDN, hata izleme (Sentry vb.), medya kütüphanesinden seçim, sürükle-bırak sıralama.

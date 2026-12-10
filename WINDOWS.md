# Windows bilgisayarda çalıştırma (tek tık)

Docker, Node.js ya da PostgreSQL kurmanız gerekmez.

1. Klasörü kısa bir yere çıkarın, örneğin `C:\haber` (masaüstündeki uzun yollar sorun çıkarabilir).
2. **PC-DE-BASLAT.bat** dosyasına çift tıklayın. Windows "Bilgisayarınız korundu" derse **Ek bilgi > Yine de çalıştır**.
3. İlk seferde gerekli her şey indirilir (5-15 dakika). Bittiğinde tarayıcıda `http://localhost:3000/admin` açılır.
4. Giriş bilgileri klasördeki **GIRIS-BILGILERI.txt** dosyasındadır.

Siteyi kapatmak için siyah pencereyi kapatın. Tekrar açmak için yine PC-DE-BASLAT.bat.
Gereksinim: 64 bit Windows 10 (1803 veya üstü) ya da Windows 11, internet bağlantısı.
Verileriniz `.yerel\pgdata` (veritabanı) ve `storage` (yüklenen dosyalar) klasörlerindedir.

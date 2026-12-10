# Railway'de yayınlama (adım adım)

1. https://railway.com adresine GitHub hesabınızla giriş yapın.
2. **New Project › Deploy from GitHub repo** seçin ve `haber-portali` deposunu seçin. (İlk denemede hata verebilir; 4. adımdan sonra düzelir.)
3. Aynı projede **+ Create › Database › PostgreSQL** ile veritabanı ekleyin.
4. `haber-portali` hizmetine tıklayın › **Variables** sekmesi › şu değişkenleri ekleyin:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `SESSION_SECRET` = rastgele uzun bir metin (en az 32 karakter)
   - `ADMIN_EMAIL` = panele gireceğiniz e-posta
   - `ADMIN_PASSWORD` = ilk parola (en az 10 karakter; büyük harf, küçük harf, rakam ve sembol)
   - `CRON_SECRET` = rastgele bir metin
   - `STORAGE_DRIVER` = `local`
5. Hizmete sağ tıklayın › **Attach Volume** › bağlama yolu (mount path): `/app/storage`
   (Yüklenen fotoğraflar burada kalıcı olarak saklanır.)
6. **Settings › Networking › Generate Domain** ile adres alın (ör. `haber-portali-production.up.railway.app`).
   Bu adresi `SITE_URL` değişkeni olarak da ekleyin: `https://...up.railway.app`
7. **Deploy** düğmesine basın ve 3-5 dakika bekleyin.
8. `https://SİZİN-ADRESİNİZ/admin` adresine gidin, `ADMIN_EMAIL` ve `ADMIN_PASSWORD` ile giriş yapın.
   Girişten sonra **Profilim** ekranından parolanızı değiştirin ve iki aşamalı doğrulamayı açın.

Örnek içerik istemiyorsanız hiçbir şey yapmanız gerekmez; site boş başlar.
Kendi alan adınızı bağlamak için: **Settings › Networking › Custom Domain**.

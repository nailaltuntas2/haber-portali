# Haber Portalı: Windows'ta tek tıkla kurulum ve başlatma.
# Kurulum gerektirmez: Node.js ve PostgreSQL bu klasöre (.yerel) indirilir.
# İlk çalıştırma 5-15 dakika sürebilir; sonrakiler 1 dakika civarı.

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Kok    = Split-Path -Parent $PSScriptRoot
$Yerel  = Join-Path $Kok ".yerel"
$NodeK  = Join-Path $Yerel "node"
$PgK    = Join-Path $Yerel "pgsql"
$PgVeri = Join-Path $Yerel "pgdata"
$PgLog  = Join-Path $Yerel "postgres.log"
$PgPort = 5433
$PgSurum = "17.12.0-beta.19"   # @embedded-postgres/windows-x64 (npm) içindeki PostgreSQL 17
Set-Location $Kok

function Adim($m)  { Write-Host ""; Write-Host ">> $m" -ForegroundColor Cyan }
function Hata($m)  { Write-Host ""; Write-Host "HATA: $m" -ForegroundColor Red; Write-Host "Bu pencerenin ekran görüntüsünü Claude'a gönderin."; exit 1 }
function Rastgele($n) {
  $h = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
  $b = New-Object byte[] $n
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  -join ($b | ForEach-Object { $h[$_ % $h.Length] })
}
function Indir($url, $hedef) {
  Write-Host "   indiriliyor: $url"
  try { (New-Object Net.WebClient).DownloadFile($url, $hedef) } catch { Hata "İndirilemedi ($url). İnternet bağlantınızı kontrol edin." }
}
function YaziYaz($yol, $metin) { [IO.File]::WriteAllText($yol, $metin, (New-Object Text.UTF8Encoding($false))) }

if (-not [Environment]::Is64BitOperatingSystem) { Hata "Bu bilgisayar 32 bit. 64 bit Windows 10 veya 11 gerekiyor." }
if (-not (Get-Command tar.exe -ErrorAction SilentlyContinue)) { Hata "Windows çok eski (tar.exe yok). Windows Update ile Windows 10'u güncelleyin." }
New-Item -ItemType Directory -Force $Yerel | Out-Null

# 1) Node.js (taşınabilir). Sabit sürüm: denenmiş ve npm 10 ile gelir.
$NodeSurum = "v22.24.0"
$NodeIsaret = Join-Path $NodeK "surum.txt"
if ((Test-Path $NodeK) -and (-not (Test-Path $NodeIsaret) -or (Get-Content $NodeIsaret -Raw).Trim() -ne $NodeSurum)) {
  Adim "Eski Node.js sürümü kaldırılıyor"
  Remove-Item -Recurse -Force $NodeK
  $eskiNM = Join-Path $Kok "node_modules"
  if (Test-Path $eskiNM) { cmd.exe /c "rmdir /s /q `"$eskiNM`"" | Out-Null }
}
if (-not (Test-Path (Join-Path $NodeK "node.exe"))) {
  Adim "Node.js $NodeSurum indiriliyor (bir kez)"
  $zip = Join-Path $Yerel "node.zip"
  Indir "https://nodejs.org/dist/$NodeSurum/node-$NodeSurum-win-x64.zip" $zip
  $gecici = Join-Path $Yerel "node-acilis"
  Remove-Item -Recurse -Force $gecici -ErrorAction SilentlyContinue
  New-Item -ItemType Directory $gecici | Out-Null
  tar.exe -xf $zip -C $gecici
  if ($LASTEXITCODE -ne 0) { Hata "Node.js arşivi açılamadı." }
  Move-Item (Get-ChildItem $gecici | Select-Object -First 1).FullName $NodeK
  Remove-Item -Recurse -Force $gecici, $zip
  YaziYaz $NodeIsaret $NodeSurum
}
$env:PATH = "$NodeK;$env:PATH"
$Npm = Join-Path $NodeK "npm.cmd"
$Node = Join-Path $NodeK "node.exe"
# Araçları npm run yerine doğrudan node ile çağır (yol/izin sorunlarından etkilenmez)
function Arac($dosya) { & $Node (Join-Path $Kok "node_modules\$dosya") @args }

# 2) Visual C++ çalışma zamanı (PostgreSQL için gerekli; çoğu bilgisayarda zaten var)
if (-not (Test-Path "$env:windir\System32\vcruntime140.dll") -or -not (Test-Path "$env:windir\System32\msvcp140.dll")) {
  Adim "Microsoft Visual C++ bileşeni kuruluyor. Çıkan izin penceresinde 'Evet' deyin."
  $vc = Join-Path $Yerel "vc_redist.x64.exe"
  Indir "https://aka.ms/vs/17/release/vc_redist.x64.exe" $vc
  Start-Process $vc -ArgumentList "/install","/quiet","/norestart" -Verb RunAs -Wait
}

# 3) PostgreSQL (taşınabilir)
$Pgctl = Join-Path $PgK "bin\pg_ctl.exe"
if (-not (Test-Path $Pgctl)) {
  Adim "PostgreSQL veritabanı indiriliyor (bir kez, ~40 MB)"
  $tgz = Join-Path $Yerel "pgsql.tgz"
  Indir "https://registry.npmjs.org/@embedded-postgres/windows-x64/-/windows-x64-$PgSurum.tgz" $tgz
  $gecici = Join-Path $Yerel "pg-acilis"
  Remove-Item -Recurse -Force $gecici -ErrorAction SilentlyContinue
  New-Item -ItemType Directory $gecici | Out-Null
  tar.exe -xzf $tgz -C $gecici
  if ($LASTEXITCODE -ne 0) { Hata "PostgreSQL arşivi açılamadı." }
  Move-Item (Join-Path $gecici "package\native") $PgK
  Remove-Item -Recurse -Force $gecici, $tgz
}

# 4) Ayarlar (.env) ve giriş bilgileri: yalnızca ilk seferde oluşturulur
$EnvDosya = Join-Path $Kok ".env"
$PgParolaDosya = Join-Path $Yerel "pg-parola.txt"
if (-not (Test-Path $PgParolaDosya)) { YaziYaz $PgParolaDosya (Rastgele 24) }
$PgParola = (Get-Content $PgParolaDosya -Raw).Trim()
if (-not (Test-Path $EnvDosya)) {
  Adim "Ayar dosyası (.env) oluşturuluyor"
  $adminParola = "Haber-" + (Rastgele 8) + "!7"
  $icerik = @"
DATABASE_URL="postgresql://haber:$PgParola@localhost:$PgPort/postgres?schema=public"
SESSION_SECRET="$(Rastgele 48)"
SITE_URL="http://localhost:3000"
ADMIN_EMAIL="yonetici@ornek.com"
ADMIN_PASSWORD="$adminParola"
CRON_SECRET="$(Rastgele 24)"
STORAGE_DRIVER="local"
"@
  YaziYaz $EnvDosya $icerik
  YaziYaz (Join-Path $Kok "GIRIS-BILGILERI.txt") "Yonetim paneli: http://localhost:3000/admin`r`nE-posta: yonetici@ornek.com`r`nParola:  $adminParola`r`n`r`nIlk giristen sonra panelden parolanizi degistirin.`r`n"
}
# .env'deki değerleri bu pencereye yükle (seed betiği .env'i kendisi okumuyor)
Get-Content $EnvDosya | ForEach-Object {
  if ($_ -match '^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$') { Set-Item -Path "env:$($Matches[1])" -Value $Matches[2] }
}

# 5) Veritabanını hazırla ve başlat
if (-not (Test-Path (Join-Path $PgVeri "PG_VERSION"))) {
  Adim "Veritabanı ilk kez hazırlanıyor"
  & (Join-Path $PgK "bin\initdb.exe") -D $PgVeri -U haber --pwfile=$PgParolaDosya -A scram-sha-256 -E UTF8 --no-locale | Out-Host
  if ($LASTEXITCODE -ne 0) { Hata "Veritabanı hazırlanamadı." }
}
$ErrorActionPreference = "Continue"
& $Pgctl status -D $PgVeri *> $null
$calisiyor = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = "Stop"
if (-not $calisiyor) {
  Adim "Veritabanı başlatılıyor"
  & $Pgctl start -D $PgVeri -l $PgLog -w -o "-p $PgPort"
  if ($LASTEXITCODE -ne 0) { Hata "Veritabanı başlamadı. Ayrıntı: $PgLog" }
}

# 6) Paketler: eksik ya da bozuksa sıfırdan kur (en fazla 2 deneme)
$NM = Join-Path $Kok "node_modules"
$kilit = Join-Path $Kok "package-lock.json"
$kurulu = Join-Path $NM ".package-lock.json"
$gerekli = "prisma\build\index.js", "@prisma\client\package.json", "tsx\dist\cli.mjs", "next\dist\bin\next", "typescript\package.json", "tailwindcss\package.json", "sharp\package.json"
function PaketlerTamam {
  if (-not (Test-Path $kurulu)) { return $false }
  if ((Get-Item $kilit).LastWriteTime -gt (Get-Item $kurulu).LastWriteTime) { return $false }
  foreach ($g in $gerekli) { if (-not (Test-Path (Join-Path $NM $g))) { return $false } }
  return $true
}
$env:NODE_ENV = ""
$env:npm_config_production = ""
$env:npm_config_omit = ""
for ($deneme = 1; -not (PaketlerTamam); $deneme++) {
  if ($deneme -gt 2) { Hata "Paketler kurulamadı. Antivirüs programı dosyaları engelliyor olabilir." }
  Adim "Gerekli paketler kuruluyor (birkaç dakika sürer, deneme $deneme)"
  if (Test-Path $NM) { cmd.exe /c "rmdir /s /q `"$NM`"" | Out-Null }
  & $Npm ci --no-audit --no-fund --include=dev
}

# 7) Tablolar ve ilk veriler
Adim "Veritabanı tabloları güncelleniyor"
Arac "prisma\build\index.js" generate
if ($LASTEXITCODE -ne 0) { Hata "Veritabanı istemcisi hazırlanamadı." }
Arac "prisma\build\index.js" migrate deploy
if ($LASTEXITCODE -ne 0) { Hata "Veritabanı tabloları oluşturulamadı." }
$seedIsaret = Join-Path $Yerel "ilk-veriler-yuklendi"
if (-not (Test-Path $seedIsaret)) {
  Adim "İlk veriler ve örnek haberler yükleniyor"
  Arac "tsx\dist\cli.mjs" "prisma\seed.ts" --sample
  if ($LASTEXITCODE -ne 0) { Hata "İlk veriler yüklenemedi." }
  YaziYaz $seedIsaret "tamam"
}

# 8) Derleme (kod değiştiyse)
$buildId = Join-Path $Kok ".next\BUILD_ID"
$enYeni = Get-ChildItem -Recurse -File (Join-Path $Kok "src"), (Join-Path $Kok "public"), (Join-Path $Kok "prisma") |
  Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not (Test-Path $buildId) -or $enYeni.LastWriteTime -gt (Get-Item $buildId).LastWriteTime -or (Get-Item $kilit).LastWriteTime -gt (Get-Item $buildId).LastWriteTime) {
  Adim "Site derleniyor (birkaç dakika sürebilir)"
  Arac "next\dist\bin\next" build
  if ($LASTEXITCODE -ne 0) { Hata "Site derlenemedi." }
}

# 9) Başlat ve tarayıcıyı aç
Adim "Site başlatılıyor: http://localhost:3000  (yönetim paneli: /admin)"
Write-Host "   Giriş bilgileri: $(Join-Path $Kok 'GIRIS-BILGILERI.txt')" -ForegroundColor Yellow
Write-Host "   Siteyi kapatmak için bu pencereyi kapatın." -ForegroundColor Yellow
Start-Job -ScriptBlock {
  for ($i = 0; $i -lt 90; $i++) {
    try { Invoke-WebRequest "http://127.0.0.1:3000" -UseBasicParsing -TimeoutSec 2 | Out-Null; Start-Process "http://localhost:3000/admin"; return } catch { Start-Sleep 1 }
  }
} | Out-Null
$env:PORT = "3000"
Arac "next\dist\bin\next" start -H 127.0.0.1 -p 3000

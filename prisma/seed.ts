/* eslint-disable no-console */
// Kurulum: npm run db:seed            -> roller, ilk yönetici, kategoriler, menü, ana sayfa düzeni, sabit sayfalar
//          npm run db:seed -- --sample -> ek olarak ÖRNEK içerik (isSample=true; panelden tek tuşla silinebilir)
import { PrismaClient, HomeSectionType, ArticleType } from "@prisma/client";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";
import slugify from "slugify";
import { DEFAULT_ROLES } from "../src/lib/permissions";

const db = new PrismaClient();
const slug = (s: string) => slugify(s, { lower: true, strict: true, locale: "tr" });

const CATEGORIES: { name: string; color: string; children?: string[] }[] = [
  { name: "Türkiye", color: "#c0392b" },
  { name: "Zonguldak", color: "#16a085", children: ["Ereğli", "Çaycuma", "Devrek", "Alaplı"] },
  { name: "Gündem", color: "#2c3e50" },
  { name: "Siyaset", color: "#8e44ad" },
  { name: "Ekonomi", color: "#27ae60", children: ["Borsa", "Döviz", "Altın"] },
  { name: "Dünya", color: "#2980b9" },
  { name: "Spor", color: "#d35400", children: ["Futbol", "Basketbol", "Voleybol"] },
  { name: "Teknoloji", color: "#1abc9c" },
  { name: "Sağlık", color: "#e74c3c" },
  { name: "Eğitim", color: "#f39c12" },
  { name: "Yaşam", color: "#9b59b6" },
  { name: "Kültür-Sanat", color: "#34495e" },
  { name: "Magazin", color: "#e84393" },
  { name: "Otomobil", color: "#636e72" },
];

async function base() {
  // Roller
  for (const r of DEFAULT_ROLES) {
    await db.role.upsert({
      where: { key: r.key },
      update: {},
      create: { key: r.key, name: r.name, description: r.description, permissions: r.permissions, isSystem: true },
    });
  }
  // İlk süper yönetici
  const email = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
  if (!(await db.user.findUnique({ where: { email } }))) {
    const password = process.env.ADMIN_PASSWORD || `Hp-${randomBytes(6).toString("base64url")}!9a`;
    const role = await db.role.findUniqueOrThrow({ where: { key: "SUPER_ADMIN" } });
    await db.user.create({
      data: { email, name: "Site Yöneticisi", slug: "site-yoneticisi", roleId: role.id, passwordHash: await bcrypt.hash(password, 12), passwordChangedAt: new Date() },
    });
    console.log(`\n>>> İlk yönetici oluşturuldu: ${email}  parola: ${password}\n>>> Girişten sonra parolanızı değiştirin.\n`);
  }

  // Kategoriler
  if ((await db.category.count()) === 0) {
    let order = 0;
    for (const c of CATEGORIES) {
      const parent = await db.category.create({ data: { name: c.name, slug: slug(c.name), color: c.color, order: order++ } });
      let o = 0;
      for (const ch of c.children || []) {
        await db.category.create({ data: { name: ch, slug: slug(ch), parentId: parent.id, order: o++, color: c.color } });
      }
    }
  }

  // Menü (yönetim panelinden düzenlenebilir)
  if ((await db.menuItem.count()) === 0) {
    const cats = await db.category.findMany({ where: { parentId: null } });
    const bySlug = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
    const items: { label: string; url?: string; cat?: string; highlight?: boolean }[] = [
      { label: "Ana Sayfa", url: "/" },
      { label: "Son Dakika", url: "/son-dakika", highlight: true },
      ...CATEGORIES.map((c) => ({ label: c.name, cat: slug(c.name) })),
      { label: "Video", url: "/video" },
      { label: "Foto Galeri", url: "/galeri" },
      { label: "Köşe Yazarları", url: "/yazarlar" },
      { label: "Özel Haberler", url: "/ozel-haberler" },
    ];
    let order = 0;
    for (const it of items) {
      const created = await db.menuItem.create({
        data: { label: it.label, url: it.url, categoryId: it.cat ? bySlug[it.cat] : null, order: order++, location: "HEADER", highlight: !!it.highlight },
      });
      // alt kategoriler alt menü olarak
      if (it.cat) {
        const subs = await db.category.findMany({ where: { parentId: bySlug[it.cat] }, orderBy: { order: "asc" } });
        let so = 0;
        for (const s of subs) await db.menuItem.create({ data: { label: s.name, categoryId: s.id, parentId: created.id, order: so++ } });
      }
    }
    const bottom = [
      { label: "Ana Sayfa", url: "/", icon: "home" },
      { label: "Son Dakika", url: "/son-dakika", icon: "bolt" },
      { label: "Video", url: "/video", icon: "play" },
      { label: "Ara", url: "/arama", icon: "search" },
      { label: "Favoriler", url: "/favoriler", icon: "star" },
    ];
    order = 0;
    for (const b of bottom) await db.menuItem.create({ data: { ...b, location: "MOBILE_BOTTOM", order: order++ } });
  }

  // Ana sayfa bölümleri
  if ((await db.homeSection.count()) === 0) {
    const cat = async (s: string) => (await db.category.findUnique({ where: { slug: s } }))?.id ?? null;
    const sections: { type: HomeSectionType; title: string; categoryId?: string | null; itemCount?: number; layout?: string; background?: string; config?: object }[] = [
      { type: "HEADLINE", title: "Manşet", itemCount: 10, layout: "slider" },
      { type: "TODAY_HIGHLIGHTS", title: "Günün Öne Çıkanları", itemCount: 4, layout: "grid" },
      { type: "AD", title: "Ana sayfa banner", config: { placement: "home_top" } },
      { type: "FEATURED_GRID", title: "Öne Çıkan Haberler", itemCount: 6, layout: "big-left" },
      { type: "LATEST", title: "Son Eklenen Haberler", itemCount: 8, layout: "list-sidebar" },
      { type: "BREAKING_LIST", title: "Son Dakika", itemCount: 8, layout: "list" },
      { type: "VIDEOS", title: "Video Haberler", itemCount: 5, layout: "grid", background: "dark" },
      { type: "CATEGORY", title: "Zonguldak ve Yerel Haberler", categoryId: await cat("zonguldak"), itemCount: 5, layout: "big-left" },
      { type: "CATEGORY", title: "Ekonomi ve Finans", categoryId: await cat("ekonomi"), itemCount: 4, layout: "grid" },
      { type: "CATEGORY", title: "Siyaset ve Gündem", categoryId: await cat("siyaset"), itemCount: 4, layout: "grid" },
      { type: "AD", title: "Ana sayfa orta banner", config: { placement: "home_middle" } },
      { type: "CATEGORY", title: "Spor", categoryId: await cat("spor"), itemCount: 5, layout: "big-left", background: "tinted" },
      { type: "CATEGORY", title: "Teknoloji", categoryId: await cat("teknoloji"), itemCount: 4, layout: "grid" },
      { type: "MOST_READ", title: "En Çok Okunanlar", itemCount: 10, layout: "numbered" },
      { type: "GALLERIES", title: "Foto Galeri", itemCount: 4, layout: "grid" },
      { type: "COLUMNISTS", title: "Köşe Yazarları", itemCount: 6, layout: "grid" },
      { type: "SPECIAL", title: "Özel Dosyalar ve Röportajlar", itemCount: 3, layout: "grid", background: "tinted" },
      { type: "NEWSLETTER", title: "Haber Bülteni" },
      { type: "SOCIAL", title: "Bizi Takip Edin" },
    ];
    let order = 0;
    for (const s of sections) {
      await db.homeSection.create({ data: { ...s, categoryId: s.categoryId ?? null, order: order++, itemCount: s.itemCount ?? 6, layout: s.layout ?? "grid", config: s.config ?? {} } });
    }
  }

  // Sabit sayfalar (metinleri hukuk danışmanınızla gözden geçirip panelden düzenleyin)
  const pages = [
    { title: "Künye", slug: "kunye", content: "<p>Yayın sahibi, sorumlu yazı işleri müdürü ve iletişim bilgilerini bu sayfaya yönetim panelinden ekleyin.</p>" },
    { title: "KVKK Aydınlatma Metni", slug: "kvkk", content: "<p>6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamındaki aydınlatma metninizi bu sayfaya yönetim panelinden ekleyin. Hangi verilerin (yorumlarda ad ve e-posta, bülten aboneliğinde e-posta) hangi amaçla işlendiği, saklama süreleri ve başvuru yolları belirtilmelidir.</p>" },
    { title: "Gizlilik Politikası", slug: "gizlilik-politikasi", content: "<p>Gizlilik politikanızı yönetim panelinden düzenleyin.</p>" },
    { title: "Çerez Politikası", slug: "cerez-politikasi", content: "<p>Sitede kullanılan zorunlu, analitik (Google Analytics 4) ve reklam (Google AdSense) çerezlerini bu sayfada açıklayın.</p>" },
    { title: "İletişim", slug: "iletisim", content: "<p>İletişim bilgilerinizi yönetim panelinden ekleyin.</p>" },
  ];
  let po = 0;
  for (const p of pages) await db.page.upsert({ where: { slug: p.slug }, update: {}, create: { ...p, order: po++ } });

  // Reklam alanları: pasif yer tutucular (panelden kod/görsel girilip etkinleştirilir)
  if ((await db.adSlot.count()) === 0) {
    const slots = [
      ["Ana sayfa üst banner", "home_top"], ["Ana sayfa orta banner", "home_middle"], ["Haber içi reklam", "article_inline"],
      ["Haber altı reklam", "article_bottom"], ["Yan sütun reklamı", "sidebar"], ["Kategori sayfası üst", "category_top"],
      ["Mobil sabit alt reklam", "mobile_sticky"], ["Video öncesi reklam", "video_preroll"],
    ];
    for (const [name, placement] of slots) await db.adSlot.create({ data: { name, placement, isActive: false, type: placement === "video_preroll" ? "VIDEO" : "CODE" } });
  }
}

// ---------------------------------------------------------------------------
// ÖRNEK VERİLER
// ---------------------------------------------------------------------------
const UPLOAD_ROOT = path.join(process.cwd(), "storage", "uploads");

async function placeholderImage(title: string, color: string, label: string): Promise<string> {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const words = title.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > 26) { lines.push(cur.trim()); cur = w; } else cur += " " + w;
  }
  if (cur.trim()) lines.push(cur.trim());
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#111827"/></linearGradient></defs>
  <rect width="1200" height="675" fill="url(#g)"/>
  <circle cx="1050" cy="120" r="220" fill="#ffffff" opacity="0.06"/><circle cx="120" cy="620" r="180" fill="#ffffff" opacity="0.05"/>
  <text x="60" y="90" font-family="DejaVu Sans, Arial" font-size="30" font-weight="bold" fill="#ffffff" opacity="0.8">${esc(label.toLocaleUpperCase("tr"))} · ÖRNEK GÖRSEL</text>
  ${lines.slice(0, 4).map((l, i) => `<text x="60" y="${300 + i * 72}" font-family="DejaVu Sans, Arial" font-size="58" font-weight="bold" fill="#ffffff">${esc(l)}</text>`).join("")}
</svg>`;
  const buf = await sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer();
  const key = `sample/${randomBytes(8).toString("hex")}.webp`;
  await mkdir(path.join(UPLOAD_ROOT, "sample"), { recursive: true });
  await writeFile(path.join(UPLOAD_ROOT, key), buf);
  return `/uploads/${key}`;
}

const TITLES: Record<string, string[]> = {
  "türkiye": ["Kuzey illerinde sağanak uyarısı yapıldı", "Yeni karayolu projesi için ihale tarihi açıklandı", "Bayram tatilinde trafik tedbirleri artırıldı"],
  zonguldak: ["Zonguldak sahil yolunda yenileme çalışması başladı", "Kentte yeni kültür merkezinin temeli atıldı", "Ereğli limanında yük hareketliliği arttı", "Çaycuma'da çiftçilere tohum desteği verildi", "Devrek bastonu fuarda büyük ilgi gördü"],
  "gündem": ["Haftanın öne çıkan gelişmeleri", "Belediyeden toplu ulaşımda yeni düzenleme", "Kış lastiği uygulaması başladı"],
  siyaset: ["Meclis gündeminde yeni yasa teklifleri var", "Parti liderleri hafta sonu mitinglerde", "Yerel yönetimler reformu tartışılıyor"],
  ekonomi: ["Piyasalarda haftanın ilk işlem günü", "Enflasyon beklenti anketi yayımlandı", "İhracat rakamlarında yükseliş sürüyor", "Altın fiyatlarında son durum"],
  "dünya": ["Avrupa'da enerji zirvesi toplandı", "Asya piyasaları güne yükselişle başladı", "İklim konferansında yeni hedefler belirlendi"],
  spor: ["Ligde haftanın maçları tamamlandı", "Milli takım aday kadrosu açıklandı", "Basketbolda derbi heyecanı", "Voleybolda Avrupa kupası zaferi"],
  teknoloji: ["Yapay zekâ uygulamalarında yeni dönem", "Akıllı telefon pazarında rekabet kızışıyor", "Siber güvenlik uzmanlarından uyarı"],
  "sağlık": ["Kış aylarında bağışıklığı güçlendirmenin yolları", "Uzmanlardan grip aşısı çağrısı"],
  "eğitim": ["Yarıyıl tatili tarihleri belli oldu", "Üniversite tercih rehberi yayımlandı"],
  "yaşam": ["Şehirde hafta sonu etkinlik rehberi", "Evde enerji tasarrufu için öneriler"],
  "kültür-sanat": ["Tiyatro festivali perdelerini açtı", "Yerel sanatçıların sergisi ziyaretçilerle buluştu"],
  magazin: ["Ünlü oyuncu yeni dizisinin çekimlerine başladı", "Müzik ödülleri sahiplerini buldu"],
  otomobil: ["Elektrikli araç satışları rekor kırdı", "Yeni model SUV tanıtıldı"],
};

const PARAS = [
  "Bu metin örnek içeriktir ve sitenin yerleşimini göstermek amacıyla otomatik olarak oluşturulmuştur. Gerçek haberler yönetim panelinden eklendiğinde bu içerikler tek tuşla kaldırılabilir.",
  "Yetkililerden yapılan açıklamaya göre çalışmaların önümüzdeki haftalarda tamamlanması planlanıyor. Konuyla ilgili gelişmeler yakından takip ediliyor.",
  "Uzmanlar, sürecin vatandaşlar açısından olumlu sonuçlar doğurmasını beklediklerini ifade etti. Bölgede yaşayanlar da gelişmeleri memnuniyetle karşıladı.",
  "Detayların ilerleyen günlerde kamuoyuyla paylaşılacağı belirtildi. Haberin ayrıntıları geldikçe bu içerik güncellenecektir.",
];

async function sample() {
  if (await db.article.findFirst({ where: { isSample: true } })) {
    console.log("Örnek veriler zaten yüklü.");
    return;
  }
  const admin = await db.user.findFirstOrThrow({ where: { role: { key: "SUPER_ADMIN" } } });
  const columnistRole = await db.role.findUniqueOrThrow({ where: { key: "COLUMNIST" } });
  const reporterRole = await db.role.findUniqueOrThrow({ where: { key: "REPORTER" } });
  const pw = await bcrypt.hash(randomBytes(16).toString("hex"), 10);

  const reporter = await db.user.create({ data: { email: "ornek.muhabir@example.com", name: "Örnek Muhabir", slug: "ornek-muhabir", roleId: reporterRole.id, passwordHash: pw, isActive: false, isSample: true } });
  const columnistsData = [
    ["Ayşe Örnek", "Ekonomi yazarı", "Ekonomi ve finans alanında yazılar kaleme alır."],
    ["Mehmet Deneme", "Spor yazarı", "Futbol ve amatör spor üzerine yazar."],
    ["Zeynep Taslak", "Kültür-sanat yazarı", "Kitap, sinema ve tiyatro üzerine yazar."],
    ["Ali Örnekoğlu", "Yerel gündem", "Zonguldak ve Batı Karadeniz gündemini yorumlar."],
  ];
  const columnists = [];
  let co = 0;
  for (const [name, title, bio] of columnistsData) {
    const avatar = await placeholderImage(name, "#334155", "Yazar");
    columnists.push(await db.user.create({
      data: { email: `${slug(name)}@example.com`, name: `${name}`, slug: slug(name), title, bio: `${bio} (Örnek yazar profili)`, avatarUrl: avatar, roleId: columnistRole.id, passwordHash: pw, isActive: false, showAsColumnist: true, columnistOrder: co++, isSample: true, socials: { x: "", instagram: "" } },
    }));
  }

  const cats = await db.category.findMany({ where: { parentId: null } });
  const tagNames = ["Zonguldak", "ekonomi", "seçim", "futbol", "yapay zekâ", "hava durumu", "enflasyon", "eğitim"];
  const tags = [];
  for (const t of tagNames) tags.push(await db.tag.upsert({ where: { slug: slug(t) }, update: {}, create: { name: t, slug: slug(t) } }));

  let minutes = 5;
  let headlineOrder = 0;
  const created: string[] = [];
  for (const c of cats) {
    const list = TITLES[c.name.toLocaleLowerCase("tr")] || [];
    for (const [i, title] of list.entries()) {
      const img = await placeholderImage(title, c.color || "#0f3d7a", c.name);
      const publishedAt = new Date(Date.now() - minutes * 60 * 1000);
      minutes += 37;
      const isHeadline = i === 0 && headlineOrder < 10;
      const a = await db.article.create({
        data: {
          title, slug: `${slug(title)}-ornek`, summary: `${title}. Ayrıntılar haberimizde. (Örnek içerik)`,
          content: PARAS.map((p) => `<p>${p}</p>`).join("") + `<h2>Ayrıntılar</h2><p>${PARAS[1]}</p><blockquote>"Süreci titizlikle takip ediyoruz." (örnek alıntı)</blockquote><p>${PARAS[3]}</p>`,
          coverImage: img, coverAlt: title, categoryId: c.id, authorId: i % 2 ? reporter.id : admin.id, source: "Haber Merkezi",
          status: "PUBLISHED", publishedAt, isHeadline, headlineOrder: isHeadline ? headlineOrder++ : 0,
          isBreaking: minutes < 400, isFeatured: i === 1, viewCount: Math.floor(Math.random() * 5000),
          isSample: true, createdById: admin.id, publishedById: admin.id,
          tags: { create: [{ tagId: tags[Math.floor(Math.random() * tags.length)].id }] },
        },
      });
      created.push(a.id);
    }
  }
  // Özel dosyalar ve röportajlar
  const gundem = cats.find((c) => c.slug === "gundem")!;
  for (const [t, type] of [["Madencilik kentinin 200 yıllık hikâyesi", "SPECIAL_FILE"], ["Genç girişimcilerle söyleşi: Kentte teknoloji ekosistemi", "INTERVIEW"], ["Karadeniz'in kıyı ekonomisi dosyası", "SPECIAL_FILE"]] as const) {
    await db.article.create({ data: { title: t, slug: `${slug(t)}-ornek`, type: type as ArticleType, isSpecial: true, summary: `${t} (Örnek özel içerik)`, content: PARAS.map((p) => `<p>${p}</p>`).join(""), coverImage: await placeholderImage(t, "#7c2d12", "Özel Dosya"), categoryId: gundem.id, authorId: admin.id, status: "PUBLISHED", publishedAt: new Date(Date.now() - 86400000), isSample: true } });
  }
  // Köşe yazıları
  for (const [i, col] of columnists.entries()) {
    for (const j of [1, 2]) {
      const t = `${col.title} köşesinden: Haftanın değerlendirmesi ${j}`;
      await db.article.create({ data: { title: t, slug: `${slug(t)}-${slug(col.name)}-ornek`, type: "COLUMN", summary: "Örnek köşe yazısı özeti.", content: PARAS.map((p) => `<p>${p}</p>`).join(""), authorId: col.id, categoryId: cats[i % cats.length].id, status: "PUBLISHED", publishedAt: new Date(Date.now() - (i * 2 + j) * 3600000), isSample: true } });
    }
  }
  // Planlanmış ve taslak örnekleri
  await db.article.create({ data: { title: "Planlanmış örnek haber (yarın yayına girer)", slug: "planlanmis-ornek-haber", status: "SCHEDULED", publishedAt: new Date(Date.now() + 86400000), categoryId: gundem.id, authorId: admin.id, content: `<p>${PARAS[0]}</p>`, isSample: true } });
  await db.article.create({ data: { title: "Taslak örnek haber", slug: "taslak-ornek-haber", status: "DRAFT", categoryId: gundem.id, authorId: reporter.id, content: `<p>${PARAS[0]}</p>`, isSample: true } });

  // Videolar: Blender Foundation'ın açık lisanslı (CC-BY) filmleri, resmi YouTube gömme bağlantılarıyla
  const vids = [
    ["Big Buck Bunny (örnek video)", "aqz-KE-bpKQ"], ["Sintel (örnek video)", "eRsGyueVLvQ"],
    ["Tears of Steel (örnek video)", "R6MlUcmOul8"], ["Spring (örnek video)", "WhWc3b3KhnY"], ["Cosmos Laundromat (örnek video)", "Y-rmzh0PI3c"],
  ];
  const teknoloji = cats.find((c) => c.slug === "teknoloji")!;
  for (const [i, [t, id]] of vids.entries()) {
    await db.video.create({ data: {
      title: t, slug: slug(t), description: "Blender Foundation tarafından açık lisansla (CC-BY) yayımlanmış film. Yerleşimi göstermek için örnek olarak eklendi.",
      sourceUrl: `https://www.youtube.com/watch?v=${id}`, provider: "YOUTUBE", providerVideoId: id, embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, categoryId: teknoloji.id, status: "PUBLISHED", order: i, viewCount: 100 * (5 - i),
      publishedAt: new Date(Date.now() - i * 7200000), isSample: true, createdById: admin.id, licenseNote: "CC-BY, Blender Foundation", articleId: created[i] ?? null,
    } });
  }
  // Galeriler
  const zong = cats.find((c) => c.slug === "zonguldak")!;
  for (const g of ["Zonguldak'tan kış manzaraları", "Festivalden kareler", "Sahilde gün batımı"]) {
    const images = [];
    for (let k = 1; k <= 5; k++) images.push({ url: await placeholderImage(`${g} ${k}`, "#0e7490", "Galeri"), caption: `${g}: fotoğraf ${k} (örnek)`, alt: `${g} ${k}`, order: k });
    await db.gallery.create({ data: { title: g, slug: `${slug(g)}-ornek`, description: "Örnek foto galeri.", coverImage: images[0].url, categoryId: zong.id, isPublished: true, publishedAt: new Date(), isSample: true, createdById: admin.id, images: { create: images } } });
  }
  // Örnek yorumlar
  for (const id of created.slice(0, 5)) {
    await db.comment.create({ data: { articleId: id, name: "Okuyucu", content: "Bilgilendirici bir haber olmuş, teşekkürler. (örnek yorum)", status: "APPROVED" } });
    await db.comment.create({ data: { articleId: id, name: "Ziyaretçi", content: "Onay bekleyen örnek yorum.", status: "PENDING" } });
  }
  console.log("Örnek veriler eklendi.");
}

async function main() {
  await base();
  if (process.argv.includes("--sample")) await sample();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());

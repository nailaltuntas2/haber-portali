import { NextResponse } from "next/server";
import { getCurrentUser, can } from "@/lib/auth";
import { storeUpload } from "@/lib/storage";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !can(user, "media.upload")) return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
  // CSRF: yalnızca aynı kökenden gelen istekler
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return NextResponse.json({ error: "Geçersiz istek." }, { status: 403 });
  if (!(await rateLimit(`upload:${user.id}`, 60, 60))) return NextResponse.json({ error: "Çok fazla yükleme. Biraz bekleyin." }, { status: 429 });

  const fd = await req.formData();
  const files = fd.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
  const allowVideo = fd.get("allowVideo") === "1" && can(user, "video.manage");
  const licenseNote = String(fd.get("licenseNote") || "").slice(0, 500) || null;
  if (!files.length) return NextResponse.json({ error: "Dosya seçilmedi." }, { status: 400 });
  const results = [];
  try {
    for (const f of files.slice(0, 30)) {
      const s = await storeUpload(f, { allowVideo });
      if (s.kind === "VIDEO" && !licenseNote) throw new Error("Video yüklerken lisans / kullanım hakkı bilgisini girmelisiniz.");
      const media = await db.media.create({
        data: {
          kind: s.kind, url: s.url, storageKey: s.key, mimeType: s.mimeType, size: s.size, width: s.width, height: s.height,
          originalName: f.name.slice(0, 200), uploadedById: user.id, licenseNote, alt: String(fd.get("alt") || "") || null,
        },
      });
      results.push({ id: media.id, url: media.url, kind: media.kind, width: media.width, height: media.height });
    }
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, uploaded: results }, { status: 400 });
  }
  await audit(user.id, "media.upload", { entityType: "media", summary: `${results.length} dosya yüklendi` });
  return NextResponse.json({ files: results });
}

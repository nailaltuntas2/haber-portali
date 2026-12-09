import { VideoSubmitForm } from "@/components/site/forms";

export const metadata = { title: "Video gönder", description: "Çektiğiniz haber değeri taşıyan videoları bize gönderin." };
export default function SubmitVideoPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-site-heading text-3xl font-black">Video gönder</h1>
      <p className="mb-6 mt-2 text-slate-600">YouTube, Vimeo, Dailymotion, Facebook, Instagram veya TikTok&apos;ta paylaştığınız videonun bağlantısını gönderin. Editörlerimiz inceledikten sonra video galerimizde yayınlanabilir.</p>
      <VideoSubmitForm />
    </div>
  );
}

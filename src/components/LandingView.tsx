import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  Check,
  Compass,
  Crown,
  Dumbbell,
  FileBarChart2,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import { PRICING_PLANS } from '../data/msuData';
import { KPSS_PRICING_PLANS } from '../data/kpssData';
import type { BillingCycle, ExamTrack, PlanId } from '../types';
import { InfoPageView, type InfoPageSlug } from './InfoPageView';

interface LandingViewProps {
  onStartTrial: (planId?: PlanId, track?: ExamTrack) => void;
  onGoToLogin: () => void;
  onQuickDemoLogin: (track?: ExamTrack) => void;
}

const FEATURES = [
  {
    icon: BarChart3,
    title: '120 Soruluk MSÜ Deneme & Puan Motoru',
    description:
      'Türkçe, Matematik, Sosyal ve Fen netlerini gir; SAY, EA, SÖZ ve GN puanlarını MSÜ katsayılarıyla anlık hesapla.',
  },
  {
    icon: TrendingUp,
    title: 'Akıllı Trend Uyarıları',
    description:
      'Son denemelerdeki net düşüşlerini ve tekrarlayan konu eksiklerini otomatik yakalayıp seni önceden uyarır.',
  },
  {
    icon: Compass,
    title: 'Harp Okulu & MYO Hedef Takibi',
    description:
      'KHO, HHO, DHO ve Astsubay MYO taban puanlarıyla kendi puanını karşılaştır, hedefe kalan neti gör.',
  },
  {
    icon: CalendarDays,
    title: 'Haftalık Etüt & Soru Sayacı',
    description:
      'Hazır MSÜ kamp şablonlarıyla haftalık programını kur, günlük çözdüğün soru ve etüt süreni takip et.',
  },
  {
    icon: BookOpenCheck,
    title: '9 Derslik Müfredat Hakimiyeti',
    description:
      'MSÜ konu ağırlıklarına göre tüm konuları tamamlanma ve güven seviyesiyle tek ekrandan yönet.',
  },
  {
    icon: Dumbbell,
    title: 'FYT Spor & Sözlü Mülakat Hazırlığı',
    description:
      'Mekik, şınav ve 400m koşu puanını hesapla; mülakat komisyon soruları ve evrak kontrol listesiyle 2. aşamaya hazırlan.',
  },
];

const KPSS_FEATURES = [
  {
    icon: BarChart3,
    title: '120 Soruluk GY-GK & P94 Puan Motoru',
    description:
      'Türkçe (30), Matematik (30) ve Genel Kültür (60) netlerini gir; KPSS Ortaöğretim P94 puanını anlık hesapla.',
  },
  {
    icon: TrendingUp,
    title: 'Akıllı Net & Branş Uyarıları',
    description:
      'Genel Yetenek ve Genel Kültür denemelerindeki net düşüşlerini ve tekrarlayan konu eksiklerini otomatik tespit eder.',
  },
  {
    icon: Compass,
    title: 'Memurluk & Kadro Taban Puan Takibi',
    description:
      'VHKİ, Büro Personeli, Zabıt Katibi, İKM ve Gümrük kadrolarının P94 taban puanlarıyla kendi puanını kıyasla.',
  },
  {
    icon: CalendarDays,
    title: 'Haftalık KPSS Etüt & Soru Sayacı',
    description:
      'Hazır KPSS GY-GK kamp şablonlarıyla haftalık çalışma programını kur, günlük soru ve dakika hedefini takip et.',
  },
  {
    icon: BookOpenCheck,
    title: 'Tarih, Coğrafya & Vatandaşlık Takibi',
    description:
      'KPSS Ortaöğretim müfredatındaki tüm konuları tamamlanma durumu ve güven puanıyla tek panelden yönet.',
  },
  {
    icon: FileBarChart2,
    title: 'Güncel Bilgiler & Gelişim Raporu',
    description:
      'Anayasa, Güncel Bilgiler ve tüm branş gelişimini tek tıkla PDF gelişim raporu olarak dışa aktar.',
  },
];

const KPSS_STEPS = [
  {
    step: '01',
    title: '10 Gün Ücretsiz KPSS Hesabını Aç',
    description:
      '10 gün boyunca 0 ₺ ile kayıt ol; süre dolmadan iptal etmezsen seçtiğin paket otomatik başlar.',
  },
  {
    step: '02',
    title: 'Hedef Kadronu ve GY-GK Denemeni Gir',
    description:
      'Hedeflediğin memurluk kadrosunu (P94) seç, çözdüğün son 120 soruluk KPSS denemesini sisteme ekle.',
  },
  {
    step: '03',
    title: 'Eksiklerini Kapat, P94 Puanını Yükselt',
    description:
      'Akıllı uyarılar ve haftalık GY-GK programıyla adım adım atama taban puanının üzerine çık.',
  },
];

const STEPS = [
  {
    step: '01',
    title: '10 Gün Ücretsiz Hesabını Aç',
    description:
      '10 gün boyunca 0 ₺ ile kayıt ol; süre dolmadan istediğin an iptal edebilirsin, tüm Pro araçları hemen kullan.',
  },
  {
    step: '02',
    title: 'Hedef Okulunu ve Denemelerini Gir',
    description:
      'Hedeflediğin Harp Okulu veya MYO’yu seç, çözdüğün son MSÜ deneme netlerini sisteme ekle.',
  },
  {
    step: '03',
    title: 'Eksiklerini Kapat, Puanını Yükselt',
    description:
      'Akıllı uyarılar, haftalık etüt planı ve FYT simülatörüyle adım adım hedef taban puanının üzerine çık.',
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  onStartTrial,
  onGoToLogin,
  onQuickDemoLogin,
}) => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('seasonal');
  const [selectedTrack, setSelectedTrack] = useState<ExamTrack>('msu');
  const [activeInfoPage, setActiveInfoPage] = useState<InfoPageSlug | null>(() => {
    const param = new URLSearchParams(window.location.search).get('sayfa') as InfoPageSlug | null;
    const valid: InfoPageSlug[] = [
      'about',
      'features',
      'pricing',
      'contact',
      'kvkk',
      'privacy',
      'terms',
      'cookies',
    ];
    return param && valid.includes(param) ? param : null;
  });

  useEffect(() => {
    const onPopState = () => {
      const param = new URLSearchParams(window.location.search).get('sayfa') as InfoPageSlug | null;
      setActiveInfoPage(param || null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openInfoPage = (slug: InfoPageSlug) => {
    const url = new URL(window.location.href);
    url.searchParams.set('sayfa', slug);
    window.history.pushState({ infoPage: slug }, '', url.toString());
    setActiveInfoPage(slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeInfoPage = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('sayfa');
    window.history.pushState({}, '', url.toString());
    setActiveInfoPage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (activeInfoPage) {
    return (
      <InfoPageView
        slug={activeInfoPage}
        selectedTrack={selectedTrack}
        onSelectPage={openInfoPage}
        onBack={closeInfoPage}
        onStartTrial={onStartTrial}
      />
    );
  }
  const isKpss = selectedTrack === 'kpss-ortaogretim';
  const activeFeatures = isKpss ? KPSS_FEATURES : FEATURES;
  const activeSteps = isKpss ? KPSS_STEPS : STEPS;
  const activePlans = isKpss ? KPSS_PRICING_PLANS : PRICING_PLANS;

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-xs ${isKpss
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-amber-400 text-slate-950'
                }`}
            >
              <Shield className="h-5 w-5 fill-slate-950/15" />
            </div>
            <div>
              <div className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                Kademe
              </div>
              <div className="hidden text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:block">
                {isKpss
                  ? 'KPSS Ortaöğretim (P94) Hazırlık Platformu'
                  : 'MSÜ Sınav & 2. Aşama Hazırlık Platformu'}
              </div>
            </div>
          </div>

          <div className="hidden items-center rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold md:flex">
            <button
              type="button"
              onClick={() => setSelectedTrack('msu')}
              className={`rounded-lg px-3 py-1.5 transition ${!isKpss
                ? 'bg-slate-900 text-amber-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              MSÜ
            </button>
            <button
              type="button"
              onClick={() => setSelectedTrack('kpss-ortaogretim')}
              className={`rounded-lg px-3 py-1.5 transition ${isKpss
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              KPSS Ortaöğretim
            </button>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#ozellikler" className="hover:text-slate-900">
              Ne Yapıyoruz?
            </a>
            <a href="#nasil-calisir" className="hover:text-slate-900">
              Nasıl Çalışır?
            </a>
            <a href="#ucretlendirme" className="hover:text-slate-900">
              Ücretlendirme
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onGoToLogin}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => onStartTrial('pro-kombo', selectedTrack)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-amber-300 shadow-xs transition hover:bg-slate-800 sm:px-4 sm:text-sm"
            >
              10 Gün Ücretsiz Dene
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        className={`relative overflow-hidden px-4 py-16 text-white sm:px-6 sm:py-22 ${isKpss ? 'bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900' : 'bg-slate-950'
          }`}
      >
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-amber-400/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-blue-500/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-6xl lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="lg:col-span-7">
            <div className="mb-4 inline-flex items-center rounded-xl border border-slate-700 bg-slate-900/90 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setSelectedTrack('msu')}
                className={`rounded-lg px-3.5 py-1.5 transition ${!isKpss
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
                  }`}
              >
                MSÜ (Harp Okulları &amp; MYO)
              </button>
              <button
                type="button"
                onClick={() => setSelectedTrack('kpss-ortaogretim')}
                className={`rounded-lg px-3.5 py-1.5 transition ${isKpss
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
                  }`}
              >
                KPSS Ortaöğretim (P94)
              </button>
            </div>

            <div className="block">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Yeni Üyelere Özel 10 Gün Ücretsiz Deneme
              </span>
            </div>

            <h1 className="font-display mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {isKpss ? (
                <>
                  KPSS Ortaöğretim’de Her Denemeyle{' '}
                  <span className="text-amber-400">Kademenizi Artırın.</span>
                </>
              ) : (
                <>
                  MSÜ Sınavı ve 2. Aşamada Her Adımda{' '}
                  <span className="text-amber-400">Kademenizi Artırın.</span>
                </>
              )}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300">
              {isKpss
                ? 'Kademe; lise mezunu memur adayları için 120 soruluk GY-GK deneme analizi, P94 puan hesaplama, Tarih-Coğrafya-Vatandaşlık konu takibi ve kadro taban puan karşılaştırmasıyla puan kademenizi adım adım yukarı taşır.'
                : 'Kademe; Harp Okulları ve Astsubay MYO adayları ile KPSS memur adayları için geliştirilmiş yeni nesil sınav hazırlık platformudur. Deneme netlerinizi analiz eder, SAY/EA/SÖZ/GN puanınızı hesaplar, eksiklerini kapatır ve her haftada kademenizi bir üst seviyeye çıkarır.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onStartTrial('pro-kombo', selectedTrack)}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-300"
              >
                10 Gün Ücretsiz Deneme Başlat
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#ucretlendirme"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Paketleri İncele
              </a>
              <button
                type="button"
                onClick={() => onQuickDemoLogin(selectedTrack)}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3.5 text-sm font-semibold text-amber-300 underline-offset-4 hover:underline"
              >
                {isKpss ? 'KPSS Demo Hesapla Gez' : 'MSÜ Demo Hesapla Gez'}
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-400" />
                İlk 10 gün 0 ₺ (Süre sonunda iptal edilmezse otomatik tahsilat)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-400" />
                10 gün boyunca tüm özellikler + Deneme 1 açık
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-400" />
                150 Tam Deneme &amp; Konu Testleri
              </span>
            </div>
          </div>

          <div className="mt-10 lg:col-span-5 lg:mt-0">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                    Canlı Performans Özeti
                  </div>
                  <div className="mt-1 font-display text-lg font-bold text-white">
                    {isKpss ? 'Hedef: VHKİ / Memurluk (P94)' : 'Hedef: Hava Harp Okulu (SAY)'}
                  </div>
                </div>
                <Target className="h-8 w-8 text-amber-400" />
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-950/70 p-3.5">
                  <div className="text-[11px] text-slate-400">
                    {isKpss ? 'Son GY-GK Neti' : 'Son MSÜ Neti'}
                  </div>
                  <div className="mt-1 font-display text-2xl font-extrabold text-white">
                    {isKpss ? '88.50' : '86.50'}
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-emerald-400">
                    +6.25 son 3 denemede
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 p-3.5">
                  <div className="text-[11px] text-slate-400">
                    {isKpss ? 'Tahmini P94 Puan' : 'Tahmini SAY Puan'}
                  </div>
                  <div className="mt-1 font-display text-2xl font-extrabold text-amber-400">
                    {isKpss ? '88.19' : '394.8'}
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-slate-300">
                    {isKpss ? 'Atama tabanı üstü (+2.0)' : 'Baraj üstü (+14.8)'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 p-3.5">
                  <div className="text-[11px] text-slate-400">
                    {isKpss ? 'GY / GK Dağılımı' : 'FYT Simülasyon'}
                  </div>
                  <div className="mt-1 font-display text-xl font-extrabold text-white">
                    {isKpss ? '44 GY / 44.5 GK' : '82 / 100'}
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-400">
                    {isKpss ? '120 soruda dengeli artış' : '3 branşta geçer skor'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 p-3.5">
                  <div className="text-[11px] text-slate-400">Haftalık Soru</div>
                  <div className="mt-1 font-display text-xl font-extrabold text-white">
                    740 / 850
                  </div>
                  <div className="mt-1 text-[11px] text-amber-300">
                    %87 tamamlandı
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Do / Features */}
      <section id="ozellikler" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            <Award className="h-3.5 w-3.5" />
            Ne Yapıyoruz?
          </span>
          <h2 className="font-display mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {isKpss
              ? 'KPSS Ortaöğretim (P94) İçin Disiplinli Takip'
              : 'MSÜ Kazandıran Disiplin, Ölçülebilir Takip'}
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            {isKpss
              ? 'Genel Yetenek ve Genel Kültür netlerini, konu eksiklerini ve hedef memurluk taban puanlarını tek panelde takip et.'
              : 'Rastgele soru çözmek yerine her denemeni, konu eksiğini ve fiziki yeterlilik gelişimini veriye dayalı takip et.'}
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {activeFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-amber-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display mt-4 text-base font-bold text-slate-900">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="nasil-calisir" className="border-y border-slate-200 bg-white px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              3 Adımda Hemen Başla
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Kurulum gerektirmez, tarayıcıdan saniyeler içinde kullanmaya başlarsın.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {activeSteps.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-[#f8fafc] p-6"
              >
                <span className="font-display text-2xl font-extrabold text-amber-600">
                  {item.step}
                </span>
                <h3 className="font-display mt-2 text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="ucretlendirme" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
            <Crown className="h-3.5 w-3.5" />
            10 Gün Ücretsiz Deneme Fırsatı
          </span>
          <h2 className="font-display mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Şeffaf Ücretlendirme Paketleri
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Tüm paketlerde ilk 10 gün ücretsiz deneme dahildir. Deneme süresi bitiminde iptal edilmezse seçili paket ücreti kartınızdan tahsil edilir.
          </p>

          {/* Billing Cycle Toggle */}
          <div className="mt-6 inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${billingCycle === 'monthly'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Aylık Ödeme
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('seasonal')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${billingCycle === 'seasonal'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Yıllık (12 Ay • 2 Ay Bedava)
            </button>
          </div>
        </div>

        {/* 10-Day Free Trial Highlight Banner */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
              <FileBarChart2 className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-slate-900 sm:text-base">
                Karar vermeden önce 10 Gün Ücretsiz Dene!
              </div>
              <p className="mt-0.5 text-xs text-slate-700 sm:text-sm">
                {isKpss ? (
                  <>
                    Kayıt olduğunda 10 gün boyunca tüm <strong>KPSS Tam Hazırlık Pro</strong> araçlarını (GY-GK Analizi + P94 Motoru + Kadro Kıyaslama) 0 TL ile kullanabilirsin.
                  </>
                ) : (
                  <>
                    Kayıt olduğunda istersen 10 gün boyunca tüm <strong>MSÜ Tam Hazırlık Pro</strong> araçlarını (Deneme + Akıllı Uyarı + FYT + Mülakat) 0 TL ile kullanabilirsin.
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onStartTrial('pro-kombo', selectedTrack)}
            className="shrink-0 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-amber-300 transition hover:bg-slate-800 sm:text-sm"
          >
            10 Gün Ücretsiz Başlat →
          </button>
        </div>

        {/* Pricing Cards */}
        <div className="mx-auto mt-8 grid max-w-4xl gap-6 md:grid-cols-2">
          {activePlans.map((plan) => {
            const price =
              billingCycle === 'monthly' ? plan.monthlyPrice : plan.seasonalPrice;
            const isHighlighted = Boolean(plan.highlighted);

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-2xl border p-6 transition ${isHighlighted
                  ? 'border-amber-400 bg-slate-950 text-white shadow-xl'
                  : 'border-slate-200 bg-white text-slate-900 shadow-xs'
                  }`}
              >
                {plan.badge && (
                  <span
                    className={`absolute -top-3 right-5 rounded-full px-3 py-0.5 text-[11px] font-bold ${isHighlighted
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-900 text-amber-300'
                      }`}
                  >
                    {plan.badge}
                  </span>
                )}

                <div>
                  <h3 className="font-display text-lg font-extrabold">{plan.name}</h3>
                  <p
                    className={`mt-1 text-xs ${isHighlighted ? 'text-slate-300' : 'text-slate-500'
                      }`}
                  >
                    {plan.tagline}
                  </p>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-display text-3xl font-extrabold">
                      {price === 0 ? 'Ücretsiz' : `${price.toLocaleString('tr-TR')} ₺`}
                    </span>
                    {price > 0 && (
                      <span
                        className={`text-xs ${isHighlighted ? 'text-slate-400' : 'text-slate-500'
                          }`}
                      >
                        / {billingCycle === 'monthly' ? 'ay' : 'yıl (12 ay)'}
                      </span>
                    )}
                  </div>

                  {price > 0 && (
                    <div
                      className={`mt-1 text-[11px] font-semibold ${isHighlighted ? 'text-amber-300' : 'text-emerald-700'
                        }`}
                    >
                      {billingCycle === 'seasonal'
                        ? `10 ay öde, 12 ay kullan (Aylık ${plan.seasonalMonthlyEquivalent} ₺) • 10 gün ücretsiz`
                        : 'İlk 10 gün ücretsiz deneme dahil'}
                    </div>
                  )}

                  <ul className="mt-6 space-y-2.5 text-xs">
                    {plan.features.map((feat) => (
                      <li key={feat.text} className="flex items-start gap-2">
                        {feat.included ? (
                          <Check
                            className={`mt-0.5 h-4 w-4 shrink-0 ${isHighlighted ? 'text-amber-400' : 'text-emerald-600'
                              }`}
                          />
                        ) : (
                          <X className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span
                          className={
                            feat.included
                              ? isHighlighted
                                ? 'text-slate-100'
                                : 'text-slate-700'
                              : 'text-slate-400 line-through'
                          }
                        >
                          {feat.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onStartTrial(plan.id, selectedTrack)}
                  className={`mt-7 w-full rounded-xl py-3 text-sm font-bold transition ${isHighlighted
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                >
                  {isHighlighted
                    ? 'Pro ile 10 Gün Ücretsiz Başla →'
                    : '10 Gün Ücretsiz Dene'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Corporate & Legal Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-12 text-xs text-slate-600 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="font-display text-base font-extrabold text-slate-900">
              Kademe
            </div>
            <p className="mt-2 leading-relaxed text-slate-500">
              {isKpss
                ? 'KPSS Ortaöğretim (P94) adayları için deneme analizi, konu takibi ve kadro taban puan karşılaştırma platformu.'
                : 'Millî Savunma Üniversitesi adayları için deneme analizi, FYT parkur hesaplama ve mülakat hazırlık platformu.'}
            </p>
          </div>

          <div>
            <div className="font-bold uppercase tracking-wider text-slate-900">
              Kurumsal
            </div>
            <ul className="mt-3 space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => openInfoPage('about')}
                  className="hover:text-slate-900 hover:underline"
                >
                  Hakkımızda
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInfoPage('features')}
                  className="hover:text-slate-900 hover:underline"
                >
                  Platform Özellikleri
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInfoPage('pricing')}
                  className="hover:text-slate-900 hover:underline"
                >
                  Ücretlendirme &amp; 10 Gün Deneme
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInfoPage('contact')}
                  className="hover:text-slate-900 hover:underline"
                >
                  İletişim &amp; Destek
                </button>
              </li>
            </ul>
          </div>

          <div>
            <div className="font-bold uppercase tracking-wider text-slate-900">
              Yasal &amp; KVKK
            </div>
            <ul className="mt-3 space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => openInfoPage('kvkk')}
                  className="hover:text-slate-900 hover:underline"
                >
                  KVKK Aydınlatma Metni
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInfoPage('privacy')}
                  className="hover:text-slate-900 hover:underline"
                >
                  Gizlilik Politikası
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInfoPage('terms')}
                  className="hover:text-slate-900 hover:underline"
                >
                  Kullanım Koşulları &amp; İade
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInfoPage('cookies')}
                  className="hover:text-slate-900 hover:underline"
                >
                  Çerez Politikası
                </button>
              </li>
            </ul>
          </div>

          <div>
            <div className="font-bold uppercase tracking-wider text-slate-900">
              Hızlı İşlemler
            </div>
            <ul className="mt-3 space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => onStartTrial('pro-kombo', selectedTrack)}
                  className="font-semibold text-slate-900 underline"
                >
                  10 Gün Ücretsiz Deneme Başlat
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onGoToLogin}
                  className="hover:text-slate-900 hover:underline"
                >
                  Üye Girişi Yap
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onQuickDemoLogin(selectedTrack)}
                  className="hover:text-slate-900 hover:underline"
                >
                  Demo Hesapla İncele
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-8 flex max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-6 text-[11px] text-slate-400">
          <span>
            © {new Date().getFullYear()} Kademe. Tüm hakları saklıdır.
          </span>
          <span>
            Bu platform resmî kurum (ÖSYM / MSB / Bakanlıklar) değildir; bireysel sınav hazırlık ve analiz aracıdır.
          </span>
        </div>
      </footer>
    </div>
  );
};

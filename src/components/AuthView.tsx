import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Dumbbell,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Shield,
  Sparkles,
  TrendingUp,
  User,
  UserPlus,
} from 'lucide-react';
import {
  DEMO_EMAIL,
  DEMO_PASSWORD_PLAIN,
  MSU_SCHOOLS,
} from '../data/msuData';
import { KPSS_TARGETS } from '../data/kpssData';
import type { ExamTrack, Gender, PlanId } from '../types';

interface AuthViewProps {
  onLogin: (email: string, password: string) => Promise<string | null>;
  onRegister: (input: {
    examTrack: ExamTrack;
    fullName: string;
    email: string;
    password: string;
    city: string;
    gender: Gender;
    targetSchoolId: string;
    includeStarterSchedule: boolean;
    startFreeTrial: boolean;
    trialPlanId?: PlanId;
  }) => Promise<string | null>;
  onQuickDemoLogin: (track?: ExamTrack) => void;
  initialMode?: 'login' | 'register';
  initialTrack?: ExamTrack;
  selectedTrialPlan?: PlanId | null;
  onBackToLanding?: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  onLogin,
  onRegister,
  onQuickDemoLogin,
  initialMode = 'login',
  initialTrack = 'msu',
  selectedTrialPlan = null,
  onBackToLanding,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [regTrack, setRegTrack] = useState<ExamTrack>(initialTrack);
  const [startFreeTrial, setStartFreeTrial] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [regCity, setRegCity] = useState('Ankara');
  const [regGender, setRegGender] = useState<Gender>('Erkek');
  const [regSchoolId, setRegSchoolId] = useState(
    initialTrack === 'kpss-ortaogretim' ? KPSS_TARGETS[0].id : MSU_SCHOOLS[0].id
  );
  const [includeStarter, setIncludeStarter] = useState(true);
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!loginEmail.trim() || !loginPassword) {
      setError('Lütfen e-posta adresinizi ve şifrenizi girin.');
      return;
    }
    setSubmitting(true);
    const err = await onLogin(loginEmail, loginPassword);
    setSubmitting(false);
    if (err) setError(err);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (regName.trim().length < 3) {
      setError('Lütfen ad ve soyadınızı en az 3 karakter olarak girin.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Şifreniz en az 6 karakter olmalıdır.');
      return;
    }
    if (regPassword !== regPasswordConfirm) {
      setError('Girilen şifreler birbiriyle eşleşmiyor.');
      return;
    }

    if (startFreeTrial) {
      const digits = cardNumber.replace(/\D/g, '');
      if (cardHolder.trim().length < 3) {
        setError('Lütfen kart üzerindeki ad soyad bilgisini girin.');
        return;
      }
      if (digits.length < 16) {
        setError('Lütfen 16 haneli geçerli bir kart numarası girin.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setError('Son kullanma tarihini AA/YY formatında girin (ör. 08/29).');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setError('Lütfen 3 haneli CVV güvenlik kodunu girin.');
        return;
      }
    }

    setSubmitting(true);
    const err = await onRegister({
      examTrack: regTrack,
      fullName: regName,
      email: regEmail,
      password: regPassword,
      city: regCity,
      gender: regGender,
      targetSchoolId: regSchoolId,
      includeStarterSchedule: includeStarter,
      startFreeTrial,
      trialPlanId: selectedTrialPlan ?? 'pro-kombo',
    });
    setSubmitting(false);
    if (err) setError(err);
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] lg:grid lg:grid-cols-12">
      {/* Left Feature Showcase */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-slate-950 p-8 text-white lg:col-span-6 lg:p-12 xl:col-span-7">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow-sm">
              <Shield className="h-6 w-6 fill-slate-950/15" />
            </div>
            <div>
              <div className="font-display text-xl font-extrabold tracking-tight">
                Kademe
              </div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                MSÜ & KPSS Ortaöğretim Hazırlık Platformu
              </div>
            </div>
          </div>

          <div className="mt-10 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Bireysel Akıllı Sınav Takibi
            </span>
            <h1 className="font-display mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Harp Okulları ve Astsubay MYO hedefini tek panelden yönet.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              120 soruluk MSÜ deneme analizlerini kaydet, SAY/EA/SÖZ/GN puanlarını anlık hesapla, Akıllı Trend Uyarılarıyla eksiklerini yakala ve 2. seçim aşamaları (FYT + Sözlü Mülakat) hazırlığını sistemli takip et.
            </p>
          </div>

          <div className="mt-8 grid gap-3.5 sm:grid-cols-2">
            {[
              {
                icon: TrendingUp,
                title: 'Deneme & 4 Puan Simülatörü',
                desc: 'Her denemede otomatik net, MSÜ katsayı puanı ve kaydırıcılı What-If analizi.',
              },
              {
                icon: Compass,
                title: 'Taban Puan Karşılaştırma',
                desc: 'Erkek/Kadın aday tabanlarına göre HHO, KHO, DHO ve MYO baraj mesafesi.',
              },
              {
                icon: Dumbbell,
                title: 'FYT & Mülakat Hazırlığı',
                desc: '1 dk mekik, 1 dk şınav, 400m koşu baraj hesaplayıcı ve komisyon kartları.',
              },
              {
                icon: CheckCircle2,
                title: 'Kişisel Etüt & Konu Takibi',
                desc: '9 derslik MSÜ müfredatı, haftalık etüt kamp şablonları ve mini karma testler.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs"
                >
                  <div className="flex items-center gap-2 text-amber-300">
                    <Icon className="h-4 w-4" />
                    <h2 className="text-xs font-bold uppercase tracking-wide text-white">
                      {item.title}
                    </h2>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 mt-8 border-t border-white/10 pt-5 text-xs text-slate-400">
          Üyelik verileri ve çalışma kayıtların tarayıcında kişisel hesabına özel olarak güvenle saklanır.
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-6 xl:col-span-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xl sm:p-8">
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              ← Tanıtım ve Paketlere Dön
            </button>
          )}
          {/* Tabs */}
          <div className="mb-6 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-lg py-2.5 transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`rounded-lg py-2.5 transition ${
                mode === 'register'
                  ? 'bg-slate-900 text-amber-300 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Üye Ol
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {mode === 'register' && (
            <label className="mb-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs">
              <input
                type="checkbox"
                checked={startFreeTrial}
                onChange={(e) => setStartFreeTrial(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-slate-900"
              />
              <div>
                <div className="font-bold text-slate-900">
                  10 Gün Ücretsiz Deneme Başlat (0 ₺)
                </div>
                <div className="mt-0.5 text-[11px] text-slate-700">
                  İlk 10 gün <strong>0 ₺</strong> çekilir (Tam Deneme 1 açıktır). Süre dolmadan iptal etmezseniz seçili paket ücreti kayıtlı kartınızdan otomatik tahsil edilir.
                </div>
              </div>
            </label>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Tekrar Hoş Geldin
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Kayıtlı e-posta adresin ve şifrenle kişisel MSÜ paneline giriş yap.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  E-posta Adresi
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="ornek@eposta.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Şifre
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm outline-none focus:border-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                    title={showPassword ? 'Şifreyi Gizle' : 'Şifreyi Göster'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
                <ArrowRight className="h-4 w-4 text-amber-400" />
              </button>

              <div className="relative my-4 flex items-center justify-center">
                <div className="w-full border-t border-slate-200" />
                <span className="bg-white px-3 text-[11px] font-semibold uppercase text-slate-400">
                  veya
                </span>
                <div className="w-full border-t border-slate-200" />
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-950">
                    Örnek Demo Üyelik
                  </span>
                  <span className="font-mono text-[11px] text-amber-800">
                    {DEMO_EMAIL} / {DEMO_PASSWORD_PLAIN}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-amber-900/80">
                  Hazır denemeler, grafikler ve FYT kayıtlarıyla sistemi hemen keşfetmek için tek tıkla giriş yapabilirsin.
                </p>
                <button
                  type="button"
                  onClick={() => onQuickDemoLogin(regTrack)}
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Demo Hesapla Hızlı Giriş Yap
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Yeni Üyelik Oluştur
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Hedef MSÜ okulunu ve profilini seç; kişisel hazırlık panelin anında oluşturulsun.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ad Soyad *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Örn: Emirhan Kaya"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  E-posta Adresi *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="ornek@eposta.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Şifre (min 6) *
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Şifre Tekrar *
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={regPasswordConfirm}
                    onChange={(e) => setRegPasswordConfirm(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Şehir
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={regCity}
                      onChange={(e) => setRegCity(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-2.5 text-xs font-medium outline-none focus:border-slate-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Aday Tabanı
                  </label>
                  <select
                    value={regGender}
                    onChange={(e) => setRegGender(e.target.value as Gender)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-slate-900"
                  >
                    <option value="Erkek">Erkek Aday</option>
                    <option value="Kadin">Kadın Aday</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Hazırlık Alanı
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRegTrack('msu');
                      setRegSchoolId(MSU_SCHOOLS[0].id);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      regTrack === 'msu'
                        ? 'border-slate-900 bg-slate-900 text-amber-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    MSÜ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRegTrack('kpss-ortaogretim');
                      setRegSchoolId(KPSS_TARGETS[0].id);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      regTrack === 'kpss-ortaogretim'
                        ? 'border-slate-900 bg-slate-900 text-amber-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    KPSS Ortaöğretim
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {regTrack === 'kpss-ortaogretim'
                    ? 'Hedef KPSS Kadrosu (P94)'
                    : 'Hedef MSÜ Okulu'}
                </label>
                <select
                  value={regSchoolId}
                  onChange={(e) => setRegSchoolId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-slate-900"
                >
                  {(regTrack === 'kpss-ortaogretim' ? KPSS_TARGETS : MSU_SCHOOLS).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.puanTuru})
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={includeStarter}
                  onChange={(e) => setIncludeStarter(e.target.checked)}
                  className="h-4 w-4 rounded accent-slate-900"
                />
                <span>Haftalık başlangıç etüt şablonu otomatik eklensin</span>
              </label>

              {startFreeTrial && (
                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      Kart Bilgileri (10 Gün 0 ₺ Ön Provizyon)
                    </span>
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                      Zorunlu
                    </span>
                  </div>
                  <input
                    type="text"
                    placeholder="Kart Üzerindeki Ad Soyad"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-slate-900"
                  />
                  <input
                    type="text"
                    maxLength={19}
                    placeholder="Kart Numarası (16 hane)"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-medium outline-none focus:border-slate-900"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      maxLength={5}
                      placeholder="AA/YY (08/29)"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-medium outline-none focus:border-slate-900"
                    />
                    <input
                      type="password"
                      maxLength={4}
                      placeholder="CVV"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-medium outline-none focus:border-slate-900"
                    />
                  </div>
                  <p className="text-[10px] leading-relaxed font-semibold text-rose-700">
                    Uyarı: 10 günlük deneme süreniz bittiğinde üyeliğinizi iptal etmezseniz seçili paket ücreti kartınızdan otomatik tahsil edilecektir.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4 text-amber-400" />
                {submitting ? 'Hesap Oluşturuluyor...' : 'Üye Ol ve Başla'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

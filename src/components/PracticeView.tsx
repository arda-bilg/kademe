import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crown,
  HelpCircle,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  getQuestionsForTest,
  getTestListForTopic,
  getTopicsForCategory,
  type PracticeCategory,
  type PracticeTopicMeta,
} from '../data/practiceBank';
import { fetchCloudQuestions, isSupabaseConfigured } from '../lib/supabase';
import type { NavTab, PracticeQuestion, SubjectKey, UserProfile } from '../types';
import { calcNet } from '../utils/scoring';

interface PracticeViewProps {
  user: UserProfile;
  onNavigate: (tab: NavTab) => void;
  onSyncSolvedQuestions: (
    breakdown: Partial<Record<SubjectKey, number>>,
    minutes: number
  ) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export const PracticeView: React.FC<PracticeViewProps> = ({
  user,
  onNavigate,
  onSyncSolvedQuestions,
}) => {
  const isKpss = user.examTrack === 'kpss-ortaogretim';
  const track = isKpss ? 'kpss-ortaogretim' : 'msu';

  const isPaidPro =
    user.isDemo ||
    (user.subscription?.planId === 'pro-kombo' &&
      user.subscription.pricePaid > 0);
  const isPaidStandard =
    !isPaidPro &&
    user.subscription?.planId === 'harp-plus' &&
    user.subscription.pricePaid > 0;
  const isTrialOnly = !isPaidPro && !isPaidStandard;

  const dailyLimit = isPaidPro ? 500 : isPaidStandard ? 240 : 120;
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayLog = user.dailyLogs.find((l) => l.date === todayStr);
  const todaySolvedCount = todayLog
    ? Object.values(todayLog.questionsBySubject).reduce(
        (sum, v) => sum + (v ?? 0),
        0
      )
    : 0;
  const remainingDaily = Math.max(0, dailyLimit - todaySolvedCount);

  const [category, setCategory] = useState<PracticeCategory>('Deneme');
  const [selectedTopic, setSelectedTopic] = useState<PracticeTopicMeta | null>(
    null
  );
  const [selectedTestNumber, setSelectedTestNumber] = useState<number | null>(
    null
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const TESTS_PER_PAGE = 10;
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [syncedToDaily, setSyncedToDaily] = useState(false);

  const availableCategories: PracticeCategory[] = isKpss
    ? ['Deneme', 'Türkçe', 'Matematik', 'Sosyal']
    : ['Deneme', 'Türkçe', 'Matematik', 'Sosyal', 'Fen'];

  const topics = getTopicsForCategory(track, category);
  const showTopicsStep = category !== 'Deneme' && selectedTopic === null;

  const testList = showTopicsStep
    ? []
    : getTestListForTopic(
        category,
        selectedTopic?.title ?? 'Mini Deneme',
        isKpss
      );

  const isTestLocked = (minTier: 'trial' | 'standard' | 'pro') => {
    if (isPaidPro) return false;
    if (isPaidStandard) return minTier === 'pro';
    return minTier !== 'trial';
  };

  const isLimitReached = remainingDaily <= 0;

  const [cloudQuestions, setCloudQuestions] = useState<PracticeQuestion[] | null>(null);

  useEffect(() => {
    let active = true;
    if (selectedTestNumber === null || !isSupabaseConfigured) {
      setCloudQuestions(null);
      return;
    }
    fetchCloudQuestions(
      track,
      category,
      selectedTopic?.id ?? null,
      selectedTestNumber
    ).then((rows) => {
      if (active) setCloudQuestions(rows);
    });
    return () => {
      active = false;
    };
  }, [track, category, selectedTopic?.id, selectedTestNumber]);

  const localQuestions =
    selectedTestNumber === null
      ? []
      : getQuestionsForTest(
          track,
          category,
          selectedTopic?.id ?? null,
          selectedTopic?.title ?? 'Mini Deneme',
          selectedTestNumber
        );

  const questions: PracticeQuestion[] =
    cloudQuestions && cloudQuestions.length > 0 ? cloudQuestions : localQuestions;

  useEffect(() => {
    if (!timerRunning || submitted || selectedTestNumber === null) return;
    const id = window.setInterval(() => {
      setSecondsElapsed((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, submitted, selectedTestNumber]);

  const handleSelectCategory = (nextCat: PracticeCategory) => {
    setCategory(nextCat);
    setSelectedTopic(null);
    setSelectedTestNumber(null);
    setCurrentQuestionIndex(0);
    setCurrentPage(1);
    setAnswers({});
    setSubmitted(false);
    setSecondsElapsed(0);
    setTimerRunning(false);
    setSyncedToDaily(false);
  };

  const handleSelectTopic = (topic: PracticeTopicMeta) => {
    setSelectedTopic(topic);
    setSelectedTestNumber(null);
    setCurrentQuestionIndex(0);
    setCurrentPage(1);
    setAnswers({});
    setSubmitted(false);
    setSecondsElapsed(0);
    setTimerRunning(false);
    setSyncedToDaily(false);
  };

  const handleStartTest = (testNum: number) => {
    setSelectedTestNumber(testNum);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setSubmitted(false);
    setSecondsElapsed(0);
    setTimerRunning(true);
    setSyncedToDaily(false);
  };

  const handleReset = () => {
    setCurrentQuestionIndex(0);
    setAnswers({});
    setSubmitted(false);
    setSecondsElapsed(0);
    setTimerRunning(selectedTestNumber !== null);
    setSyncedToDaily(false);
  };

  let correctCount = 0;
  let wrongCount = 0;
  for (const q of questions) {
    if (answers[q.id] === undefined) continue;
    if (answers[q.id] === q.correctIndex) correctCount++;
    else wrongCount++;
  }
  const blankCount = questions.length - correctCount - wrongCount;
  const net = calcNet(correctCount, wrongCount);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSync = () => {
    const breakdown: Partial<Record<SubjectKey, number>> = {};
    for (const q of questions) {
      if (answers[q.id] === undefined) continue;
      const mapped: SubjectKey =
        q.subject === 'Sosyal'
          ? 'Tarih'
          : q.subject === 'Fen'
            ? 'Fizik'
            : q.subject;
      breakdown[mapped] = (breakdown[mapped] ?? 0) + 1;
    }
    const mins = Math.max(5, Math.round(secondsElapsed / 60));
    onSyncSolvedQuestions(breakdown, mins);
    setSyncedToDaily(true);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              {isKpss
                ? 'KPSS Ortaöğretim Test & Soru Çözüm Odası'
                : 'MSÜ Test & Soru Çözüm Odası'}
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {isTrialOnly
              ? 'Deneme üyeliğinde yalnızca 120 soruluk Tam Deneme 1 açıktır. Tüm denemeler (1–150), konu testleri (Test 1–40) ve yüksek günlük limit için paket yükselt.'
              : 'Ders → Konu → Test seçimi yap veya 120 soruluk gerçek deneme çöz; 4 yanlış 1 doğru kuralıyla netini anında günlük hanene aktar.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm font-bold text-slate-900">
            <Clock className="h-4 w-4 text-blue-600" />
            {formatTimer(secondsElapsed)}
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Sıfırla
          </button>
        </div>
      </div>

      {/* Daily Solving Limit Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <span>Bugünkü Soru Çözme Hakkın:</span>
            <span className="font-mono rounded-lg bg-slate-100 px-2 py-0.5 font-bold text-slate-900">
              {todaySolvedCount} / {dailyLimit} soru
            </span>
            <span className="text-slate-500">
              (Kalan: <strong>{remainingDaily}</strong>)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
              {isPaidPro
                ? 'Pro Limit: 500 soru/gün'
                : isPaidStandard
                  ? 'Standart Limit: 240 soru/gün'
                  : 'Deneme Üyeliği: 120 soru/gün'}
            </span>
            {!isPaidPro && (
              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-slate-800"
              >
                <Crown className="h-3 w-3" />
                Limiti Artır
              </button>
            )}
          </div>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${
              isLimitReached ? 'bg-rose-500' : 'bg-emerald-500'
            }`}
            style={{
              width: `${Math.min(100, Math.round((todaySolvedCount / dailyLimit) * 100))}%`,
            }}
          />
        </div>
      </div>

      {/* Ders / Deneme Filtresi */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
          Ders veya Deneme Seç
        </div>
        <div className="flex flex-wrap gap-1.5">
          {availableCategories.map((cat) => {
            const locked = isTrialOnly && cat !== 'Deneme';
            const label =
              cat === 'Deneme'
                ? 'Deneme (120 Soru)'
                : isKpss && cat === 'Sosyal'
                  ? 'Genel Kültür (Tarih/Coğ/Vat)'
                  : cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === cat
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {locked && <Lock className="h-3 w-3 text-amber-500" />}
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Dikey Konu Listesi (Ders seçildiğinde önce konular listelenir) */}
      {showTopicsStep ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Konu Seç ({topics.length} Konu • {topics.length * 40} Test •{' '}
                {topics.length * 400} Soru)
              </h3>
              <p className="text-xs text-slate-500">
                Bir konu seçtiğinde o konuya ait 40 farklı test aşağıda listelenir.
              </p>
            </div>
            {isTrialOnly && (
              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                <Crown className="h-3.5 w-3.5" />
                Konu Testlerini Aç
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {topics.map((topic, idx) => (
              <div
                key={topic.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-slate-300 hover:shadow-2xs"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 font-mono text-xs font-bold text-amber-300">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {topic.title}
                      </span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        {topic.testCount} Test • {topic.testCount * 10} Soru
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {topic.description}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectTopic(topic)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Testleri Gör →
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : selectedTestNumber === null ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              {selectedTopic && (
                <button
                  type="button"
                  onClick={() => setSelectedTopic(null)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  ← Konulara Dön
                </button>
              )}
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  {selectedTopic
                    ? `${selectedTopic.title} (${testList.length} Test • ${testList.length * 10} Soru)`
                    : `Tam Denemeler (${testList.length} Deneme • Her Biri 120 Soru)`}
                </h3>
                <p className="text-xs text-slate-500">
                  Sorular test seçtiğinde açılır. Üyelik seviyene göre testler ve günlük soru limitin açılır.
                </p>
              </div>
            </div>
            {!isPaidPro && (
              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                <Crown className="h-3.5 w-3.5" />
                Tüm Testleri Aç
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {testList
              .slice(
                (currentPage - 1) * TESTS_PER_PAGE,
                currentPage * TESTS_PER_PAGE
              )
              .map((item) => {
              const locked = isTestLocked(item.minTier);
              const tierLabel =
                item.minTier === 'trial'
                  ? 'Ücretsiz Deneme'
                  : item.minTier === 'standard'
                    ? 'Standart / Pro'
                    : 'Tam Hazırlık Pro';

              return (
                <div
                  key={item.testNumber}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                    locked
                      ? 'border-slate-200 bg-slate-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                        locked
                          ? 'bg-slate-200 text-slate-500'
                          : 'bg-slate-900 text-amber-300'
                      }`}
                    >
                      {locked ? <Lock className="h-4 w-4" /> : `#${item.testNumber}`}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {item.title}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {item.questionCount} Soru
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            item.minTier === 'trial'
                              ? 'bg-emerald-50 text-emerald-700'
                              : item.minTier === 'standard'
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {tierLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  {locked ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('pricing')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                    >
                      <Crown className="h-3.5 w-3.5" />
                      Paketi Yükselt
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isLimitReached}
                      onClick={() => handleStartTest(item.testNumber)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Play className="h-3.5 w-3.5 text-amber-400" />
                      Testi Başlat
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {testList.length > TESTS_PER_PAGE && (() => {
            const totalPages = Math.ceil(testList.length / TESTS_PER_PAGE);
            return (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="text-xs font-medium text-slate-500">
                  Sayfa {currentPage} / {totalPages} (Toplam {testList.length} test)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ← Önceki
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`h-7 min-w-7 rounded-lg px-2 text-xs font-bold transition ${
                          currentPage === page
                            ? 'bg-slate-900 text-amber-300'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {page}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Sonraki →
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <button
            type="button"
            onClick={() => {
              setSelectedTestNumber(null);
              setTimerRunning(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            ← Test Listesine Dön
          </button>
          <span className="text-xs font-bold text-slate-900">
            Aktif Test:{' '}
            {testList.find((t) => t.testNumber === selectedTestNumber)?.title} (
            {questions.length} Soru)
          </span>
        </div>
      )}

      {/* Daily Limit Reached Banner */}
      {isLimitReached && !submitted && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
          <div>
            <strong>Günlük Soru Limitine Ulaştın ({dailyLimit}/{dailyLimit}).</strong>{' '}
            {isPaidPro
              ? 'Bugünkü maksimum 150 soru sınırına ulaşıldı; yarın sıfırlanır.'
              : 'Daha fazla soru çözmek için bir üst pakete geçerek günlük limitini artırabilirsin.'}
          </div>
          {!isPaidPro && (
            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-amber-300 hover:bg-slate-800"
            >
              Paketi Yükselt
            </button>
          )}
        </div>
      )}

      {/* Result Banner when Submitted */}
      {submitted && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <div className="text-xs font-semibold text-emerald-800">
                Mini Test Netin
              </div>
              <div className="font-mono text-3xl font-bold text-emerald-950">
                {net.toFixed(2)}
              </div>
            </div>
            <div className="flex gap-4 text-xs font-semibold">
              <span className="text-emerald-700">✓ {correctCount} Doğru</span>
              <span className="text-rose-700">✕ {wrongCount} Yanlış</span>
              <span className="text-slate-500">○ {blankCount} Boş</span>
            </div>
          </div>

          <button
            type="button"
            disabled={syncedToDaily || correctCount + wrongCount === 0}
            onClick={handleSync}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              syncedToDaily
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40'
            }`}
          >
            {syncedToDaily
              ? 'Günlük Soru Sayacına İşlendi ✓'
              : 'Çözülenleri Günlük Takibe Aktar'}
          </button>
        </div>
      )}

      {/* Single Question Card (1 soru / kart + Sıradaki Soru) */}
      {selectedTestNumber !== null &&
        questions.length > 0 &&
        (() => {
          const safeIdx = Math.min(currentQuestionIndex, questions.length - 1);
          const q = questions[safeIdx];
          const picked = answers[q.id];
          const answeredCount = questions.filter(
            (item) => answers[item.id] !== undefined
          ).length;
          const isLastQuestion = safeIdx >= questions.length - 1;

          return (
            <div className="space-y-4">
              {/* Progress Bar */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-900">
                    Soru {safeIdx + 1} / {questions.length}
                  </span>
                  <span className="font-medium text-slate-500">
                    İşaretlenen: <strong>{answeredCount}</strong> / {questions.length}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-900 transition-all"
                    style={{
                      width: `${Math.round(((safeIdx + 1) / questions.length) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Single Question Card */}
              <div
                key={q.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-slate-900 px-2 font-mono text-xs font-bold text-amber-300">
                      {safeIdx + 1}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                      {q.subject}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {q.topic}
                    </span>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                    {q.difficulty}
                  </span>
                </div>

                {q.figureSvg &&
                  q.figureSvg.trim().startsWith('<svg') &&
                  !/<script|on\w+=/i.test(q.figureSvg) && (
                    <div
                      className="mb-4 flex justify-center overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/80 p-4"
                      dangerouslySetInnerHTML={{ __html: q.figureSvg }}
                    />
                  )}

                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800 sm:text-base">
                  {q.stem}
                </p>

                <div className="mt-5 grid gap-2.5">
                  {q.options.map((opt, oIdx) => {
                    const isPicked = picked === oIdx;
                    const isCorrect = q.correctIndex === oIdx;

                    let style =
                      'border-slate-200 bg-slate-50/50 text-slate-800 hover:bg-slate-100';
                    if (!submitted && isPicked) {
                      style =
                        'border-slate-900 bg-slate-900 text-white font-semibold';
                    } else if (submitted && isCorrect) {
                      style =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                    } else if (submitted && isPicked && !isCorrect) {
                      style = 'border-rose-400 bg-rose-50 text-rose-900';
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={submitted || isLimitReached}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                        }
                        className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-xs transition sm:text-sm ${style}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="font-mono font-bold">
                            {OPTION_LETTERS[oIdx]})
                          </span>
                          <span>{opt}</span>
                        </div>
                        {submitted && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        {submitted && isPicked && !isCorrect && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-blue-950">
                    <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <div>
                      <strong>Çözüm Açıklaması:</strong> {q.explanation}
                    </div>
                  </div>
                )}

                {/* Card Bottom Navigation */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    disabled={safeIdx <= 0}
                    onClick={() =>
                      setCurrentQuestionIndex((i) => Math.max(0, i - 1))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ← Önceki Soru
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isLastQuestion && (
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentQuestionIndex((i) =>
                            Math.min(questions.length - 1, i + 1)
                          )
                        }
                        className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-xs hover:bg-amber-300"
                      >
                        Sıradaki Soru →
                      </button>
                    )}

                    {!submitted && (
                      <button
                        type="button"
                        disabled={isLimitReached}
                        onClick={() => {
                          setSubmitted(true);
                          setTimerRunning(false);
                          if (!syncedToDaily) {
                            handleSync();
                          }
                        }}
                        className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold shadow-xs disabled:cursor-not-allowed disabled:opacity-50 ${
                          isLastQuestion
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : 'border border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5 text-amber-500" />
                        Testi Bitir ve Netimi Hesapla
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
};

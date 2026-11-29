import React, { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  CalendarDays,
  Compass,
  Crown,
  Dumbbell,
  FileBarChart2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  TrendingUp,
  UserCog,
  X,
} from 'lucide-react';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { ExamsView } from './components/ExamsView';
import { FytInterviewView } from './components/FytInterviewView';
import { LandingView } from './components/LandingView';
import { PracticeView } from './components/PracticeView';
import { PricingPlansView } from './components/PricingPlansView';
import { ProfileView } from './components/ProfileView';
import { ProgressReportModal } from './components/ProgressReportModal';
import { ScheduleView } from './components/ScheduleView';
import { TargetsView } from './components/TargetsView';
import { TopicsView } from './components/TopicsView';
import {
  buildTopics,
  createDemoMember,
  DEMO_EMAIL,
  DEMO_PASSWORD_PLAIN,
  MSU_SCHOOLS,
  PRICING_PLANS,
  SCHEDULE_TEMPLATES,
} from './data/msuData';
import {
  createKpssDemoMember,
  KPSS_DEMO_EMAIL,
  KPSS_PRICING_PLANS,
  KPSS_SCHEDULE_TEMPLATES,
  KPSS_TARGETS,
} from './data/kpssData';
import type {
  BillingCycle,
  ExamTrack,
  FytRecord,
  Gender,
  MockExam,
  NavTab,
  PersonalNote,
  PlanId,
  StudyTask,
  SubjectKey,
  TopicProgress,
  UserProfile,
} from './types';
import {
  deleteCloudProfile,
  fetchCloudProfile,
  isSupabaseConfigured,
  supabase,
  upsertCloudProfile,
} from './lib/supabase';
import {
  type AuthStoreState,
  buildNewUserProfile,
  getInitials,
  hashPassword,
  loadInitialAuthStore,
  saveAuthStore,
} from './utils/auth';
import { generateSmartAlerts } from './utils/scoring';

export function App() {
  const [store, setStore] = useState<AuthStoreState | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [authScreen, setAuthScreen] = useState<'landing' | 'auth'>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [selectedTrack, setSelectedTrack] = useState<ExamTrack>('msu');
  const [selectedTrialPlan, setSelectedTrialPlan] = useState<PlanId | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [mountNowMs] = useState(() => Date.now());

  useEffect(() => {
    let mounted = true;
    (async () => {
      const initial = await loadInitialAuthStore();
      if (!mounted) return;

      let resolvedStore = initial;
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        const sessionUser = data.session?.user;
        if (sessionUser) {
          const cloudProfile = await fetchCloudProfile(sessionUser.id);
          if (cloudProfile) {
            const others = initial.users.filter((u) => u.id !== cloudProfile.id);
            resolvedStore = {
              currentUserId: cloudProfile.id,
              users: [cloudProfile, ...others],
            };
          }
        }
      }

      if (!mounted) return;
      setStore(resolvedStore);
      const initialState =
        resolvedStore.currentUserId !== null
          ? { view: 'app', tab: 'dashboard' as NavTab }
          : { view: 'landing' };
      window.history.replaceState(
        initialState,
        '',
        resolvedStore.currentUserId !== null ? '#dashboard' : '#tanitim'
      );
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as { view?: 'landing' | 'auth' | 'app'; tab?: NavTab; mode?: 'login' | 'register' } | null;
      if (!state || state.view === 'landing') {
        setStore((prev) => (prev ? { ...prev, currentUserId: null } : prev));
        setAuthScreen('landing');
        setMobileMenuOpen(false);
        setReportModalOpen(false);
        return;
      }
      if (state.view === 'auth') {
        setStore((prev) => (prev ? { ...prev, currentUserId: null } : prev));
        setAuthScreen('auth');
        if (state.mode) setAuthInitialMode(state.mode);
        setMobileMenuOpen(false);
        setReportModalOpen(false);
        return;
      }
      if (state.view === 'app') {
        setStore((prev) => {
          if (!prev || prev.currentUserId === null) {
            window.history.replaceState({ view: 'landing' }, '', '#tanitim');
            setAuthScreen('landing');
            return prev;
          }
          if (state.tab) {
            setActiveTab(state.tab);
          }
          return prev;
        });
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (store) {
      saveAuthStore(store);
    }
  }, [store]);

  if (!store) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f7fb] text-sm font-medium text-slate-600">
        Kademe yükleniyor...
      </div>
    );
  }

  const currentUser =
    store.currentUserId !== null
      ? store.users.find((u) => u.id === store.currentUserId) ?? null
      : null;

  const handleLogin = async (
    email: string,
    password: string
  ): Promise<string | null> => {
    const normalized = email.trim().toLowerCase();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalized,
        password,
      });
      if (error || !data.user) {
        return 'E-posta veya şifre hatalı (veya e-posta doğrulaması henüz tamamlanmadı).';
      }

      let profile = await fetchCloudProfile(data.user.id);
      if (!profile) {
        const meta = (data.user.user_metadata || {}) as Partial<{
          examTrack: ExamTrack;
          fullName: string;
          city: string;
          gender: Gender;
          targetSchoolId: string;
          includeStarterSchedule: boolean;
        }>;
        const metaTrack: ExamTrack = meta.examTrack ?? 'msu';
        profile = {
          ...buildNewUserProfile({
            examTrack: metaTrack,
            fullName: meta.fullName || normalized.split('@')[0],
            email: normalized,
            passwordHash: '',
            city: meta.city || 'Ankara',
            gender: meta.gender || 'Erkek',
            targetSchoolId:
              meta.targetSchoolId ||
              (metaTrack === 'kpss-ortaogretim'
                ? KPSS_TARGETS[0].id
                : MSU_SCHOOLS[0].id),
            includeStarterSchedule: meta.includeStarterSchedule ?? true,
          }),
          id: data.user.id,
        };
        await upsertCloudProfile(profile);
      }

      setStore((prev) => {
        if (!prev) return prev;
        const others = prev.users.filter((u) => u.id !== profile.id);
        return { currentUserId: profile.id, users: [profile, ...others] };
      });
      setActiveTab('dashboard');
      window.history.pushState({ view: 'app', tab: 'dashboard' }, '', '#dashboard');
      return null;
    }

    const user = store.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) {
      return 'Bu e-posta adresine kayıtlı bir üyelik bulunamadı.';
    }
    const candidateHash = await hashPassword(password);
    if (candidateHash !== user.passwordHash) {
      return 'E-posta veya şifre hatalı. Lütfen tekrar deneyin.';
    }
    setStore((prev) => (prev ? { ...prev, currentUserId: user.id } : prev));
    setActiveTab('dashboard');
    window.history.pushState({ view: 'app', tab: 'dashboard' }, '', '#dashboard');
    return null;
  };

  const handleRegister = async (input: {
    examTrack?: ExamTrack;
    fullName: string;
    email: string;
    password: string;
    city: string;
    gender: Gender;
    targetSchoolId: string;
    includeStarterSchedule: boolean;
    startFreeTrial?: boolean;
    trialPlanId?: PlanId;
  }): Promise<string | null> => {
    const track: ExamTrack = input.examTrack ?? 'msu';
    const normalized = input.email.trim().toLowerCase();
    const trialSubscription = input.startFreeTrial
      ? {
          planId: (input.trialPlanId === 'starter' ? 'pro-kombo' : input.trialPlanId) ?? ('pro-kombo' as PlanId),
          billingCycle: 'monthly' as BillingCycle,
          activatedAt: new Date().toISOString().slice(0, 10),
          pricePaid: 0,
        }
      : null;

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: normalized,
        password: input.password,
        options: {
          data: {
            examTrack: track,
            fullName: input.fullName,
            city: input.city,
            gender: input.gender,
            targetSchoolId: input.targetSchoolId,
            includeStarterSchedule: input.includeStarterSchedule,
          },
        },
      });
      if (error || !data.user) {
        if (error?.message.toLowerCase().includes('already')) {
          return 'Bu e-posta adresi ile zaten kayıtlı bir hesap mevcut.';
        }
        return error?.message || 'Kayıt sırasında bir hata oluştu.';
      }

      const cloudUser: UserProfile = {
        ...buildNewUserProfile({
          examTrack: track,
          fullName: input.fullName,
          email: normalized,
          passwordHash: '',
          city: input.city,
          gender: input.gender,
          targetSchoolId: input.targetSchoolId,
          includeStarterSchedule: input.includeStarterSchedule,
        }),
        id: data.user.id,
        subscription: trialSubscription,
      };

      if (!data.session) {
        return 'Kayıt oluşturuldu! Lütfen e-posta adresinize gelen doğrulama bağlantısına tıklayıp ardından giriş yapın.';
      }

      await upsertCloudProfile(cloudUser);
      setStore((prev) =>
        prev
          ? {
              currentUserId: cloudUser.id,
              users: [cloudUser, ...prev.users.filter((u) => u.id !== cloudUser.id)],
            }
          : prev
      );
      setActiveTab('dashboard');
      window.history.pushState({ view: 'app', tab: 'dashboard' }, '', '#dashboard');
      return null;
    }

    const exists = store.users.some(
      (u) => u.email.toLowerCase() === normalized
    );
    if (exists) {
      return 'Bu e-posta adresi ile zaten kayıtlı bir hesap mevcut.';
    }
    const passwordHash = await hashPassword(input.password);
    const newUser: UserProfile = {
      ...buildNewUserProfile({
        examTrack: track,
        fullName: input.fullName,
        email: normalized,
        passwordHash,
        city: input.city,
        gender: input.gender,
        targetSchoolId: input.targetSchoolId,
        includeStarterSchedule: input.includeStarterSchedule,
      }),
      subscription: trialSubscription,
    };

    setStore((prev) =>
      prev
        ? {
            currentUserId: newUser.id,
            users: [...prev.users, newUser],
          }
        : prev
    );
    setActiveTab('dashboard');
    window.history.pushState({ view: 'app', tab: 'dashboard' }, '', '#dashboard');
    return null;
  };

  const handleQuickDemoLogin = async (track: ExamTrack = 'msu') => {
    const isKpssDemo = track === 'kpss-ortaogretim';
    const targetDemoEmail = isKpssDemo ? KPSS_DEMO_EMAIL : DEMO_EMAIL;
    const existingDemo = store.users.find(
      (u) => u.email.toLowerCase() === targetDemoEmail
    );
    if (existingDemo) {
      setStore((prev) =>
        prev ? { ...prev, currentUserId: existingDemo.id } : prev
      );
      setActiveTab('dashboard');
      window.history.pushState({ view: 'app', tab: 'dashboard' }, '', '#dashboard');
      return;
    }
    const demoHash = await hashPassword(DEMO_PASSWORD_PLAIN);
    const demoUser = isKpssDemo
      ? createKpssDemoMember(demoHash)
      : createDemoMember(demoHash);
    setStore((prev) =>
      prev
        ? {
            currentUserId: demoUser.id,
            users: [demoUser, ...prev.users],
          }
        : prev
    );
    setActiveTab('dashboard');
    window.history.pushState({ view: 'app', tab: 'dashboard' }, '', '#dashboard');
  };

  if (!currentUser) {
    if (authScreen === 'landing') {
      return (
        <LandingView
          onStartTrial={(planId, track) => {
            setSelectedTrialPlan(planId ?? 'pro-kombo');
            setSelectedTrack(track ?? 'msu');
            setAuthInitialMode('register');
            setAuthScreen('auth');
            window.history.pushState(
              { view: 'auth', mode: 'register' },
              '',
              '#kayit'
            );
          }}
          onGoToLogin={() => {
            setSelectedTrialPlan(null);
            setAuthInitialMode('login');
            setAuthScreen('auth');
            window.history.pushState(
              { view: 'auth', mode: 'login' },
              '',
              '#giris'
            );
          }}
          onQuickDemoLogin={handleQuickDemoLogin}
        />
      );
    }

    return (
      <AuthView
        key={`${authInitialMode}-${selectedTrack}-${selectedTrialPlan ?? 'none'}`}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onQuickDemoLogin={() => handleQuickDemoLogin(selectedTrack)}
        initialMode={authInitialMode}
        initialTrack={selectedTrack}
        selectedTrialPlan={selectedTrialPlan}
        onBackToLanding={() => {
          setAuthScreen('landing');
          window.history.pushState({ view: 'landing' }, '', '#tanitim');
        }}
      />
    );
  }

  const updateCurrentUser = (updater: (u: UserProfile) => UserProfile) => {
    setStore((prev) => {
      if (!prev) return prev;
      const updatedUsers = prev.users.map((u) => {
        if (u.id !== currentUser.id) return u;
        const nextUser = updater(u);
        if (!nextUser.isDemo && isSupabaseConfigured) {
          void upsertCloudProfile(nextUser);
        }
        return nextUser;
      });
      return {
        ...prev,
        users: updatedUsers,
      };
    });
  };

  const handleSelectPlan = (
    planId: PlanId,
    billingCycle: BillingCycle,
    pricePaid: number
  ) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    updateCurrentUser((u) => ({
      ...u,
      subscription: {
        planId,
        billingCycle,
        activatedAt: todayStr,
        pricePaid,
      },
    }));
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    if (!currentUser.isDemo && isSupabaseConfigured && supabase) {
      void supabase.auth.signOut();
    }
    setStore((prev) => (prev ? { ...prev, currentUserId: null } : prev));
    setMobileMenuOpen(false);
    window.history.pushState({ view: 'auth' }, '', '#giris');
  };

  // Immediately after signup (before picking a plan), show Membership Pricing Plans
  if (!currentUser.subscription) {
    return (
      <PricingPlansView
        user={currentUser}
        isOnboarding
        onSelectPlan={handleSelectPlan}
        onLogout={handleLogout}
      />
    );
  }

  const activePlan = (
    currentUser.examTrack === 'kpss-ortaogretim'
      ? KPSS_PRICING_PLANS
      : PRICING_PLANS
  ).find((p) => p.id === currentUser.subscription?.planId);

  const isKpssUser = currentUser.examTrack === 'kpss-ortaogretim';
  const allTargets = isKpssUser ? KPSS_TARGETS : MSU_SCHOOLS;
  const targetSchool =
    allTargets.find((s) => s.id === currentUser.targetSchoolId) ??
    allTargets[0];

  const smartAlerts = generateSmartAlerts(currentUser, MSU_SCHOOLS);
  const urgentAlertCount = smartAlerts.filter(
    (a) => a.severity === 'danger' || a.severity === 'warning'
  ).length;

  const examDateMs = new Date(
    `${currentUser.targetExamDate}T09:00:00`
  ).getTime();
  const diffDays = Math.max(
    0,
    Math.ceil((examDateMs - mountNowMs) / (1000 * 60 * 60 * 24))
  );

  const handleToggleTask = (taskId: string) => {
    updateCurrentUser((u) => ({
      ...u,
      tasks: u.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: !t.completed,
              solvedQuestions: !t.completed
                ? Math.max(t.solvedQuestions, t.targetQuestions)
                : t.solvedQuestions,
            }
          : t
      ),
    }));
  };

  const handleUpdateTaskSolved = (taskId: string, solved: number) => {
    updateCurrentUser((u) => ({
      ...u,
      tasks: u.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              solvedQuestions: solved,
              completed: solved >= t.targetQuestions,
            }
          : t
      ),
    }));
  };

  const handleAddTask = (task: Omit<StudyTask, 'id'>) => {
    const id = `tsk-${Date.now()}`;
    updateCurrentUser((u) => ({
      ...u,
      tasks: [...u.tasks, { ...task, id }],
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    updateCurrentUser((u) => ({
      ...u,
      tasks: u.tasks.filter((t) => t.id !== taskId),
    }));
  };

  const handleApplyTemplate = (templateName: string) => {
    const items =
      SCHEDULE_TEMPLATES[templateName] ?? KPSS_SCHEDULE_TEMPLATES[templateName];
    if (!items) return;
    const stamped: StudyTask[] = items.map((item, idx) => ({
      ...item,
      id: `tpl-${Date.now()}-${idx}`,
    }));
    updateCurrentUser((u) => ({
      ...u,
      tasks: [...u.tasks, ...stamped],
    }));
  };

  const handleQuickAddDailyLog = (
    subject: SubjectKey,
    count: number,
    minutes: number
  ) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    updateCurrentUser((u) => {
      const existingIdx = u.dailyLogs.findIndex((l) => l.date === todayStr);
      if (existingIdx >= 0) {
        const nextLogs = [...u.dailyLogs];
        const target = nextLogs[existingIdx];
        nextLogs[existingIdx] = {
          ...target,
          studyMinutes: target.studyMinutes + minutes,
          questionsBySubject: {
            ...target.questionsBySubject,
            [subject]: (target.questionsBySubject[subject] ?? 0) + count,
          },
        };
        return { ...u, dailyLogs: nextLogs };
      }
      return {
        ...u,
        dailyLogs: [
          ...u.dailyLogs,
          {
            date: todayStr,
            studyMinutes: minutes,
            questionsBySubject: { [subject]: count },
          },
        ],
      };
    });
  };

  const handleSyncPracticeSolved = (
    breakdown: Partial<Record<SubjectKey, number>>,
    minutes: number
  ) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    updateCurrentUser((u) => {
      const existingIdx = u.dailyLogs.findIndex((l) => l.date === todayStr);
      if (existingIdx >= 0) {
        const nextLogs = [...u.dailyLogs];
        const target = nextLogs[existingIdx];
        const merged = { ...target.questionsBySubject };
        for (const [k, v] of Object.entries(breakdown)) {
          const sk = k as SubjectKey;
          merged[sk] = (merged[sk] ?? 0) + (v ?? 0);
        }
        nextLogs[existingIdx] = {
          ...target,
          studyMinutes: target.studyMinutes + minutes,
          questionsBySubject: merged,
        };
        return { ...u, dailyLogs: nextLogs };
      }
      return {
        ...u,
        dailyLogs: [
          ...u.dailyLogs,
          {
            date: todayStr,
            studyMinutes: minutes,
            questionsBySubject: breakdown,
          },
        ],
      };
    });
  };

  const handleAddNote = (text: string, tag: PersonalNote['tag']) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    updateCurrentUser((u) => ({
      ...u,
      personalNotes: [
        {
          id: `pn-${Date.now()}`,
          date: todayStr,
          tag,
          text,
        },
        ...u.personalNotes,
      ],
    }));
  };

  const handleAddExam = (exam: Omit<MockExam, 'id'>) => {
    updateCurrentUser((u) => ({
      ...u,
      exams: [...u.exams, { ...exam, id: `ex-${Date.now()}` }],
    }));
  };

  const handleDeleteExam = (examId: string) => {
    updateCurrentUser((u) => ({
      ...u,
      exams: u.exams.filter((e) => e.id !== examId),
    }));
  };

  const handleSetTargetSchool = (schoolId: string) => {
    updateCurrentUser((u) => ({
      ...u,
      targetSchoolId: schoolId,
    }));
  };

  const handleChangeGender = (gender: Gender) => {
    updateCurrentUser((u) => ({
      ...u,
      gender,
    }));
  };

  const handleUpdateTopic = (
    topicId: string,
    patch: Partial<Pick<TopicProgress, 'status' | 'solvedCount' | 'confidence'>>
  ) => {
    updateCurrentUser((u) => ({
      ...u,
      topics: u.topics.map((t) =>
        t.id === topicId ? { ...t, ...patch } : t
      ),
    }));
  };

  const handleAddFytRecord = (record: Omit<FytRecord, 'id'>) => {
    updateCurrentUser((u) => ({
      ...u,
      fytRecords: [...u.fytRecords, { ...record, id: `fyt-${Date.now()}` }],
    }));
  };

  const handleToggleChecklist = (itemId: string) => {
    updateCurrentUser((u) => ({
      ...u,
      interviewChecklist: {
        ...u.interviewChecklist,
        [itemId]: !u.interviewChecklist[itemId],
      },
    }));
  };

  const handleUpdateProfile = (patch: {
    fullName: string;
    city: string;
    gender: Gender;
    targetSchoolId: string;
    targetExamDate: string;
    weeklyQuestionGoal: number;
  }) => {
    updateCurrentUser((u) => ({
      ...u,
      ...patch,
      avatarInitials: getInitials(patch.fullName),
    }));
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<string | null> => {
    const currHash = await hashPassword(currentPassword);
    if (currHash !== currentUser.passwordHash) {
      return 'Mevcut şifreniz doğrulanamadı.';
    }
    const nextHash = await hashPassword(newPassword);
    updateCurrentUser((u) => ({
      ...u,
      passwordHash: nextHash,
    }));
    return null;
  };

  const handleResetProgress = () => {
    if (currentUser.isDemo) {
      const freshDemo = createDemoMember(currentUser.passwordHash);
      updateCurrentUser(() => freshDemo);
    } else {
      updateCurrentUser((u) => ({
        ...u,
        exams: [],
        tasks: [],
        topics: buildTopics(),
        dailyLogs: [],
        fytRecords: [],
        interviewChecklist: {},
        personalNotes: [],
      }));
    }
    setActiveTab('dashboard');
  };

  const handleDeleteAccount = () => {
    if (!currentUser.isDemo && isSupabaseConfigured && supabase) {
      void deleteCloudProfile(currentUser.id).then(() => supabase?.auth.signOut());
    }
    setStore((prev) => {
      if (!prev) return prev;
      return {
        currentUserId: null,
        users: prev.users.filter((u) => u.id !== currentUser.id),
      };
    });
    window.history.pushState({ view: 'auth' }, '', '#giris');
  };

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    {
      id: 'dashboard',
      label: 'Genel Bakış',
      icon: LayoutDashboard,
      badge: urgentAlertCount > 0 ? urgentAlertCount : undefined,
    },
    { id: 'exams', label: 'Deneme & Puan', icon: TrendingUp },
    {
      id: 'targets',
      label: isKpssUser ? 'Hedef Kadrolar (P94)' : 'Hedef Okullar',
      icon: Compass,
    },
    { id: 'schedule', label: 'Haftalık Program', icon: CalendarDays },
    { id: 'topics', label: 'Konu Takibi', icon: BookOpenCheck },
    ...(isKpssUser
      ? []
      : [{ id: 'fyt' as NavTab, label: 'FYT & Mülakat', icon: Dumbbell }]),
    { id: 'practice', label: 'Mini Test Çöz', icon: Sparkles },
    { id: 'pricing', label: 'Üyelik Planları', icon: Crown },
    { id: 'profile', label: 'Hesabım', icon: UserCog },
  ];

  const selectTab = (tab: NavTab) => {
    if (tab !== activeTab) {
      window.history.pushState({ view: 'app', tab }, '', `#${tab}`);
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 lg:flex">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-68 flex-col justify-between border-r border-slate-200 bg-slate-950 text-white transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand */}
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow-sm">
                <Shield className="h-5 w-5 fill-slate-950/15" />
              </div>
              <div>
                <div className="font-display text-lg font-extrabold tracking-tight">
                  Kademe
                </div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  {isKpssUser
                    ? 'Ortaöğretim (P94) Paneli'
                    : 'Sınav & 2. Aşama Paneli'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Active Member Card */}
          <button
            type="button"
            onClick={() => selectTab('profile')}
            className="mx-4 mt-4 flex w-[calc(100%-2rem)] items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 p-3 text-left transition hover:bg-white/10"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-400/20 font-mono text-xs font-bold text-amber-300">
              {currentUser.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-white">
                {currentUser.fullName}
              </div>
              <div className="truncate text-[11px] text-slate-400">
                {targetSchool.shortName} •{' '}
                {currentUser.gender === 'Erkek' ? 'Erkek' : 'Kadın'}
              </div>
              {activePlan && (
                <div className="mt-1 inline-flex items-center gap-1 rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                  <Crown className="h-2.5 w-2.5" />
                  {activePlan.name}
                </div>
              )}
            </div>
          </button>

          {/* Nav Links */}
          <nav className="mt-4 space-y-1 px-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        active
                          ? 'bg-slate-950 text-amber-300'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="space-y-3 border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 p-3 text-[11px] text-slate-300">
            <div className="flex items-center justify-between font-semibold text-amber-300">
              <span>{isKpssUser ? 'KPSS Sınav Sayacı' : 'MSÜ Sınav Sayacı'}</span>
              <GraduationCap className="h-4 w-4" />
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-white">
              {diffDays} Gün Kaldı
            </div>
            <div className="text-[10px] text-slate-400">
              Hedef Tarih: {currentUser.targetExamDate}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 py-2 text-[11px] font-semibold text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Çıkış Yap
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 px-4 py-3 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-display text-base font-bold text-slate-900 sm:text-lg">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                {currentUser.fullName} ({currentUser.city}) • Hedef:{' '}
                <button
                  type="button"
                  onClick={() => selectTab('targets')}
                  className="font-semibold text-slate-800 hover:underline"
                >
                  {targetSchool.name}
                </button>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => selectTab('pricing')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
            >
              <Crown className="h-3.5 w-3.5 text-amber-600" />
              <span className="hidden md:inline">
                {activePlan?.name ?? 'Plan Seç'}
              </span>
              <span className="md:hidden">Plan</span>
            </button>

            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <FileBarChart2 className="h-4 w-4 text-blue-600" />
              <span className="hidden sm:inline">Gelişim Raporum</span>
              <span className="sm:hidden">Rapor</span>
            </button>

            <button
              type="button"
              onClick={() => selectTab('profile')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <span className="flex h-4 w-4 items-center justify-center rounded bg-amber-400 font-mono text-[9px] font-extrabold text-slate-950">
                {currentUser.avatarInitials}
              </span>
              <span className="hidden sm:inline">Hesabım</span>
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {!currentUser.isDemo &&
            currentUser.subscription &&
            currentUser.subscription.pricePaid === 0 && (() => {
              const activatedMs = new Date(
                `${currentUser.subscription.activatedAt}T00:00:00`
              ).getTime();
              const trialEndMs = activatedMs + 10 * 24 * 60 * 60 * 1000;
              const remMs = Math.max(0, trialEndMs - mountNowMs);
              const remDays = Math.floor(remMs / (24 * 60 * 60 * 1000));
              const remHours = Math.floor(
                (remMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)
              );
              return (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 shadow-2xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300">
                      Deneme Sayacı: {remDays} gün {remHours} sa kaldı
                    </span>
                    <span>
                      <strong>Dikkat:</strong> 10 günlük ücretsiz deneme süreniz dolmadan iptal etmezseniz seçili paket ücreti kayıtlı kartınızdan otomatik kesilecektir.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab('pricing')}
                    className="rounded-xl bg-slate-900 px-3.5 py-1.5 font-bold text-amber-300 hover:bg-slate-800"
                  >
                    Üyelik / İptal →
                  </button>
                </div>
              );
            })()}
          {activeTab === 'dashboard' && (
            <DashboardView
              user={currentUser}
              schools={allTargets}
              onNavigate={selectTab}
              onToggleTask={handleToggleTask}
              onQuickAddDailyLog={handleQuickAddDailyLog}
              onAddNote={handleAddNote}
            />
          )}

          {activeTab === 'exams' && (
            <ExamsView
              user={currentUser}
              schools={allTargets}
              onAddExam={handleAddExam}
              onDeleteExam={handleDeleteExam}
            />
          )}

          {activeTab === 'targets' && (
            <TargetsView
              user={currentUser}
              schools={allTargets}
              onSetTargetSchool={handleSetTargetSchool}
              onChangeGender={handleChangeGender}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleView
              user={currentUser}
              onToggleTask={handleToggleTask}
              onUpdateTaskSolved={handleUpdateTaskSolved}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onApplyTemplate={handleApplyTemplate}
            />
          )}

          {activeTab === 'topics' && (
            <TopicsView
              user={currentUser}
              onUpdateTopic={handleUpdateTopic}
            />
          )}

          {activeTab === 'fyt' && !isKpssUser && (
            <div className="space-y-4">
              {activePlan?.id !== 'pro-kombo' && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-3.5 text-xs text-amber-950">
                  <div>
                    <strong className="font-bold">Pro Paket Önizlemesi:</strong>{' '}
                    FYT Parkur Hesaplayıcı ve Sözlü Mülakat Modülü tam kapsamlı olarak{' '}
                    <strong>MSÜ Tam Hazırlık Pro</strong> paketine dahildir.
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab('pricing')}
                    className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-amber-300 hover:bg-slate-800"
                  >
                    Pro Pakete Geç
                  </button>
                </div>
              )}
              <FytInterviewView
                user={currentUser}
                onAddFytRecord={handleAddFytRecord}
                onToggleChecklist={handleToggleChecklist}
              />
            </div>
          )}

          {activeTab === 'practice' && (
            <PracticeView
              user={currentUser}
              onNavigate={selectTab}
              onSyncSolvedQuestions={handleSyncPracticeSolved}
            />
          )}

          {activeTab === 'pricing' && (
            <PricingPlansView
              user={currentUser}
              isOnboarding={false}
              onSelectPlan={handleSelectPlan}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              user={currentUser}
              onUpdateProfile={handleUpdateProfile}
              onChangePassword={handleChangePassword}
              onOpenPricing={() => selectTab('pricing')}
              onResetProgress={handleResetProgress}
              onLogout={handleLogout}
              onDeleteAccount={handleDeleteAccount}
            />
          )}
        </main>
      </div>

      {reportModalOpen && (
        <ProgressReportModal
          user={currentUser}
          schools={MSU_SCHOOLS}
          onClose={() => setReportModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;

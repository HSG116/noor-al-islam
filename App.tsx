import React, { useEffect, useState, Suspense, lazy, useCallback } from "react";
import { Navbar } from "./components/Navbar";
import Footer from "./components/Footer";
import { SURAH_START_PAGES } from "./services/quranService";
import { ViewState, Surah } from "./types";
import { motion, AnimatePresence } from "motion/react";
import {
  Loader2,
  BookOpen,
  Sparkles,
  ChevronLeft,
  HelpCircle,
  Library,
  Trophy,
  Clock,
  Sun,
  MapPin,
  Radio as RadioIcon,
  Disc,
  Layers,
  User,
} from "lucide-react";
import { supabase } from "./supabaseClient";
import { Session } from "@supabase/supabase-js";
import { getUserProfile, CompetitionUser } from "./services/competitionService";
import { syncService } from "./services/syncService";
import { Auth } from "./components/Auth";
import Profile from "./components/Profile";
import { LegalPages } from "./components/LegalPages";
import { applySEO } from "./services/seoConfig";
import { ReelsJobProvider } from "./components/ReelsJobContext";
import { ReelsGlobalProgress } from "./components/ReelsGlobalProgress";
import { HomeView } from "./components/HomeView";
const VIEW_PATH: Record<ViewState, string> = {
  [ViewState.HOME]: "/",
  [ViewState.AUTH]: "/auth",
  [ViewState.DASHBOARD]: "/dashboard",
  [ViewState.QURAN_LIST]: "/quran",
  [ViewState.QURAN_READ]: "/quran/read",
  [ViewState.AI_TUTOR]: "/ai-tutor",
  [ViewState.PLANNER]: "/planner",
  [ViewState.AZKAR]: "/azkar",
  [ViewState.PRAYER_TIMES]: "/prayer-times",
  [ViewState.MOSQUES]: "/mosques",
  [ViewState.QIBLA]: "/qibla",
  [ViewState.RADIO]: "/radio",
  [ViewState.REMIX]: "/remix",
  [ViewState.TASBIH]: "/tasbih",
  [ViewState.HADITH]: "/hadith",
  [ViewState.FATAWA]: "/fatawa",
  [ViewState.COMPETITIONS]: "/competitions",
  [ViewState.PROFILE]: "/profile",
  [ViewState.LEGAL]: "/legal",
  [ViewState.ADMIN]: "/admin",
  [ViewState.ARAFAH_DAY]: "/arafah",
  [ViewState.REELS_STUDIO]: "/reels-studio",
};
const PATH_VIEW: Record<string, ViewState> = Object.fromEntries(
  Object.entries(VIEW_PATH).map(([k, v]) => [v, k as ViewState]),
);
const Dashboard = lazy(() =>
  import("./components/Dashboard").then((m) => ({ default: m.Dashboard })),
);
const QuranList = lazy(() =>
  import("./components/QuranList").then((m) => ({ default: m.QuranList })),
);
const QuranReader = lazy(() =>
  import("./components/QuranList").then((m) => ({ default: m.QuranReader })),
);
const Planner = lazy(() =>
  import("./components/Planner").then((m) => ({ default: m.Planner })),
);
const DailyVerse = lazy(() =>
  import("./components/DailyVerse").then((m) => ({ default: m.DailyVerse })),
);
const Azkar = lazy(() =>
  import("./components/Azkar").then((m) => ({ default: m.Azkar })),
);
const PrayerTimes = lazy(() =>
  import("./components/PrayerTimes").then((m) => ({ default: m.PrayerTimes })),
);
const MosqueFinder = lazy(() =>
  import("./components/MosqueFinder").then((m) => ({
    default: m.MosqueFinder,
  })),
);
const Qibla = lazy(() =>
  import("./components/Qibla").then((m) => ({ default: m.Qibla })),
);
const Radio = lazy(() =>
  import("./components/Radio").then((m) => ({ default: m.Radio })),
);
const Remix = lazy(() =>
  import("./components/Remix").then((m) => ({ default: m.Remix })),
);
const Tasbih = lazy(() =>
  import("./components/Tasbih").then((m) => ({ default: m.Tasbih })),
);
const HadithLibrary = lazy(() =>
  import("./components/HadithLibrary").then((m) => ({
    default: m.HadithLibrary,
  })),
);
const FatwaLibrary = lazy(() =>
  import("./components/FatwaLibrary").then((m) => ({
    default: m.FatwaLibrary,
  })),
);
const Competitions = lazy(() =>
  import("./components/Competitions").then((m) => ({
    default: m.Competitions,
  })),
);
const Admin = lazy(() =>
  import("./components/Admin").then((m) => ({ default: m.Admin })),
);
const ArafahDay = lazy(() =>
  import("./components/ArafahDay").then((m) => ({ default: m.ArafahDay })),
);
const ReelsStudio = lazy(() =>
  import("./components/ReelsStudio").then((m) => ({ default: m.ReelsStudio })),
);
const STAR_COUNT = 60;
const starPositions = Array.from({ length: STAR_COUNT }, () => ({
  x: Math.random() * 100,
  y: Math.random() * 100,
  s: Math.random() * 2 + 1,
  d: Math.random() * 4,
  p: Math.random() * 0.5 + 0.3,
}));
const Stars = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    {" "}
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(16,185,129,0.06)_0%,_transparent_70%)]"></div>{" "}
    <div className="absolute w-[500px] h-[500px] md:w-[800px] md:h-[800px] bg-emerald-500/8 top-[-20%] left-[-10%] rounded-full blur-[120px]"></div>{" "}
    <div className="absolute w-[400px] h-[400px] bg-blue-500/5 bottom-[-15%] right-[-10%] rounded-full blur-[100px]"></div>{" "}
    {starPositions.map((st, i) => (
      <motion.div
        key={i}
        className="absolute rounded-full"
        style={{
          left: `${st.x}%`,
          top: `${st.y}%`,
          width: st.s,
          height: st.s,
          backgroundColor: "#ffffff",
          boxShadow: "0 0 4px 1px rgba(94,234,212,0.3)",
        }}
        animate={{ opacity: [st.p, st.p * 0.15, st.p] }}
        transition={{
          duration: st.d + 2,
          delay: st.d,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    ))}{" "}
  </div>
);
const LOGO_URL = "./logo.webp";
const getViewFromPath = (): ViewState => {
  const path = window.location.pathname;
  const matched = PATH_VIEW[path];
  if (matched) return matched;
  if (path.startsWith("/quran/read")) return ViewState.QURAN_READ;
  if (path.startsWith("/quran")) return ViewState.QURAN_LIST;
  return ViewState.HOME;
};
const navigateView = (newView: ViewState, replace?: boolean) => {
  const path = VIEW_PATH[newView] || "/";
  if (replace) {
    window.history.replaceState({ view: newView }, "", path);
  } else {
    window.history.pushState({ view: newView }, "", path);
  }
  applySEO(newView);
};
const App = () => {
  const [view, setViewState] = useState<ViewState>(() => getViewFromPath());
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  const [currentReaderPage, setCurrentReaderPage] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<CompetitionUser | null>(null);
  const [lastReadPage, setLastReadPage] = useState<number | null>(() => {
    try {
      const s = localStorage.getItem("quran_last_page");
      return s ? parseInt(s) : null;
    } catch {
      return null;
    }
  });
  const [lastReadSurah, setLastReadSurah] = useState<string | null>(() => {
    try {
      return localStorage.getItem("quran_last_surah");
    } catch {
      return null;
    }
  });
  const setView = useCallback((newView: ViewState) => {
    setViewState(newView);
    navigateView(newView);
  }, []);
  useEffect(() => {
    const currentPath = window.location.pathname;
    const initialView = getViewFromPath();
    if (currentPath !== (VIEW_PATH[initialView] || "/")) {
      window.history.replaceState(
        { view: initialView },
        "",
        VIEW_PATH[initialView] || "/",
      );
    }
    applySEO(initialView);
  }, []);
  useEffect(() => {
    const handlePop = (e: PopStateEvent) => {
      const pathView = getViewFromPath();
      setViewState(pathView);
      applySEO(pathView);
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, []);
  useEffect(() => {
    applySEO(view);
  }, [view]);
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        setSession(session);
        if (session?.user) {
          fetchProfile(session.user.id);
          syncService.syncAll(session.user.id);
        }
      })
      .catch(() => {});
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      try {
        setSession(session);
        if (session?.user) {
          fetchProfile(session.user.id);
          if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
            await syncService.syncAll(session.user.id);
          }
        } else {
          setProfile(null);
        }
      } catch {}
    });
    return () => {
      subscription.unsubscribe();
    };
  }, []);
  const fetchProfile = async (userId: string) => {
    try {
      const p = await getUserProfile(userId);
      setProfile(p);
      localStorage.setItem(`profile_${userId}`, JSON.stringify(p));
    } catch (err) {
      console.error("Profile fetch error:", err);
    } finally {
      setLoading(false);
    }
  };
  const refreshLastRead = () => {
    try {
      const p = localStorage.getItem("quran_last_page");
      setLastReadPage(p ? parseInt(p) : null);
      setLastReadSurah(localStorage.getItem("quran_last_surah"));
    } catch {}
  };
  useEffect(() => {
    if (view === ViewState.HOME) refreshLastRead();
  }, [view]);
  const openTaskRange = (start: number, end: number, type: string) => {
    setView(ViewState.QURAN_READ);
  };
  const handleAuthSuccess = () => {
    setView(ViewState.HOME);
  };
  const renderContent = () => {
    switch (view) {
      case ViewState.AUTH:
        return (
          <Auth
            onSuccess={handleAuthSuccess}
            onBack={() => setView(ViewState.HOME)}
            onGuest={() => setView(ViewState.HOME)}
          />
        );
      case ViewState.LEGAL:
        return <LegalPages onBack={() => setView(ViewState.HOME)} />;
      case ViewState.PROFILE:
        return session ? (
          <Profile
            session={session}
            onBack={() => setView(ViewState.HOME)}
            onLogout={() => {
              setSession(null);
              setProfile(null);
              setView(ViewState.HOME);
            }}
            onGoToAdmin={() => setView(ViewState.ADMIN)}
          />
        ) : (
          <Auth
            onSuccess={handleAuthSuccess}
            onBack={() => setView(ViewState.HOME)}
          />
        );
      case ViewState.DASHBOARD:
        return <Dashboard session={session} onNavigate={openTaskRange} />;
      case ViewState.QURAN_LIST:
        return (
          <QuranList
            onSelectSurah={(surah, pageNum) => {
              setSelectedSurah(surah);
              setCurrentReaderPage(
                pageNum || SURAH_START_PAGES[surah.number - 1],
              );
              setView(ViewState.QURAN_READ);
            }}
            session={session}
            onBack={() => setView(ViewState.HOME)}
          />
        );
      case ViewState.QURAN_READ:
        return (
          <QuranReader
            initialPage={currentReaderPage}
            onBack={() => setView(ViewState.QURAN_LIST)}
            onFinishTask={() => setView(ViewState.PLANNER)}
            session={session}
          />
        );
      case ViewState.PLANNER:
        return <Planner session={session} onNavigate={openTaskRange} />;
      case ViewState.AZKAR:
        return <Azkar session={session} />;
      case ViewState.PRAYER_TIMES:
        return <PrayerTimes />;
      case ViewState.MOSQUES:
        return <MosqueFinder />;
      case ViewState.QIBLA:
        return <Qibla />;
      case ViewState.RADIO:
        return <Radio session={session} />;
      case ViewState.REMIX:
        return <Remix />;
      case ViewState.TASBIH:
        return <Tasbih session={session} />;
      case ViewState.HADITH:
        return <HadithLibrary />;
      case ViewState.FATAWA:
        return <FatwaLibrary />;
      case ViewState.COMPETITIONS:
        return <Competitions session={session} />;
      case ViewState.ADMIN:
        return (
          <Admin
            email={session?.user?.email || ""}
            onBack={() => setView(ViewState.PROFILE)}
          />
        );
      case ViewState.ARAFAH_DAY:
        return <ArafahDay onBack={() => setView(ViewState.HOME)} />;
      case ViewState.REELS_STUDIO:
        return <ReelsStudio onBack={() => setView(ViewState.HOME)} />;
      case ViewState.HOME:
      default:
        return (
          <HomeView
            session={session}
            lastReadPage={lastReadPage}
            lastReadSurah={lastReadSurah}
            onResumeReading={(page) => {
              setCurrentReaderPage(page);
              setView(ViewState.QURAN_READ);
            }}
            setView={setView}
          />
        );
    }
  };
  if (loading)
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <Loader2 className="animate-spin text-emerald-500" size={48} />
      </div>
    );
  if (
    typeof window !== "undefined" &&
    localStorage.getItem("islamic_app_banned") === "true"
  ) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-red-500 font-bold p-10 text-center space-y-6">
        {" "}
        <div className="w-24 h-24 bg-red-500/10 rounded-full flex items-center justify-center animate-pulse border border-red-500/30">
          {" "}
          <span className="text-5xl">🚫</span>{" "}
        </div>{" "}
        <h1 className="text-4xl">تم حظر الجهاز والآي بي نهائياً</h1>{" "}
        <p className="text-red-400 max-w-sm">
          لقد تم رصد تجاوزات متكررة لأنظمة الحماية والغش في التحديات. تم حظر هذا
          الجهاز من استخدام التطبيق.
        </p>{" "}
      </div>
    );
  }
  return (
    <ReelsJobProvider>
      {" "}
      <div className="min-h-screen w-full max-w-[100vw] bg-[#020617] text-white relative flex flex-col overflow-x-hidden selection:bg-emerald-500/30 font-sans">
        {" "}
        <ReelsGlobalProgress
          onNavigateToStudio={() => setView(ViewState.REELS_STUDIO)}
          isOnStudio={view === ViewState.REELS_STUDIO}
        />{" "}
        <Stars />{" "}
        <div className="relative z-10 flex flex-col flex-1">
          {" "}
          {view !== ViewState.QURAN_READ && (
            <Navbar currentView={view} setView={setView} />
          )}{" "}
          <main
            className="flex-1 container mx-auto px-0 md:px-4 pb-28 md:pb-12 pt-4 md:pt-28 safe-bottom"
          >
            {" "}
            <AnimatePresence mode="wait">
              {" "}
              <motion.div
                key={view}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="w-full flex-1 flex flex-col"
              >
                {" "}
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center py-20">
                      <Loader2
                        className="animate-spin text-emerald-500"
                        size={48}
                      />
                    </div>
                  }
                >
                  {" "}
                  {renderContent()}{" "}
                </Suspense>{" "}
              </motion.div>{" "}
            </AnimatePresence>{" "}
          </main>{" "}
          {view !== ViewState.QURAN_READ && (
            <Footer onNavigate={setView} />
          )}{" "}
        </div>{" "}
      </div>{" "}
    </ReelsJobProvider>
  );
};
const SectionTitle = ({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) => (
  <div className="mb-5 md:mb-8 text-center">
    {" "}
    <h2 className="text-xl md:text-3xl font-black text-white">{title}</h2>{" "}
    <p className="text-gray-400 text-xs md:text-sm font-medium mt-1">
      {subtitle}
    </p>{" "}
  </div>
);
const FeatureCard = ({
  onClick,
  icon,
  title,
  desc,
  gradient,
  accent,
}: {
  onClick: () => void;
  icon: any;
  title: string;
  desc: string;
  gradient: string;
  accent: string;
}) => (
  <motion.button
    whileHover={{ y: -6 }}
    whileTap={{ scale: 0.96 }}
    onClick={onClick}
    className="group relative flex flex-col items-center text-center gap-4 p-6 md:p-8 rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-sm overflow-hidden transition-all duration-300 hover:border-white/25 hover:bg-white/[0.06] hover:shadow-[0_20px_50px_rgba(0,0,0,0.4)]"
  >
    {" "}
    <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>{" "}
    <div
      className={`p-4 rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-[0_10px_30px_rgba(0,0,0,0.3)] group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}
    >
      {" "}
      {icon}{" "}
    </div>{" "}
    <div>
      {" "}
      <h3 className={`font-black text-base md:text-lg text-white mb-1`}>
        {title}
      </h3>{" "}
      <p className="text-[11px] md:text-sm text-gray-400">{desc}</p>{" "}
    </div>{" "}
  </motion.button>
);
const MiniIconAction = ({
  onClick,
  icon,
  label,
}: {
  onClick: () => void;
  icon: any;
  label: string;
}) => (
  <motion.button
    whileTap={{ scale: 0.9 }}
    onClick={onClick}
    className="group flex flex-col items-center gap-2 p-3 md:p-4 rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-sm hover:bg-white/[0.08] hover:border-white/20 transition-all duration-200"
  >
    {" "}
    <div className="p-2 md:p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500/20 group-hover:text-emerald-300 group-hover:scale-110 transition-all duration-300">
      {" "}
      {icon}{" "}
    </div>{" "}
    <span className="text-[9px] md:text-xs font-bold text-gray-300 group-hover:text-white">
      {label}
    </span>{" "}
  </motion.button>
);
export default App;

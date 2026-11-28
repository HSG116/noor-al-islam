import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Sparkles,
  ChevronLeft,
  HelpCircle,
  Library,
  Trophy,
  Clock,
  Sun,
  Moon,
  MapPin,
  Radio,
  Disc,
  Layers,
  User,
  Compass,
  Calendar,
  BarChart3,
  Play,
} from 'lucide-react';
import { Session } from '@supabase/supabase-js';
import { ViewState } from '../types';
import { DailyVerse } from './DailyVerse';

interface HomeViewProps {
  session: Session | null;
  lastReadPage: number | null;
  lastReadSurah: string | null;
  onResumeReading: (page: number) => void;
  setView: (view: ViewState) => void;
}

const LOGO_URL = './logo.webp';

function getHijriDate(): string {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return '';
  }
}

function getGreeting(): { text: string; isEvening: boolean } {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) return { text: 'صباحك عامر بذكر الله', isEvening: false };
  if (hour >= 12 && hour < 17) return { text: 'طاب يومك بنور القرآن', isEvening: false };
  return { text: 'مساؤك مطمئن بذكر الله', isEvening: true };
}

export const HomeView: React.FC<HomeViewProps> = ({
  session,
  lastReadPage,
  lastReadSurah,
  onResumeReading,
  setView,
}) => {
  const hijriDate = useMemo(() => getHijriDate(), []);
  const greeting = useMemo(() => getGreeting(), []);

  const quickTools = [
    { view: ViewState.TASBIH, label: 'السبحة', sub: 'تسبيح وذكر', icon: Sparkles, color: 'text-emerald-300', bg: 'bg-emerald-500/15 border-emerald-500/25' },
    { view: ViewState.QIBLA, label: 'القبلة', sub: 'بوصلة دقيقة', icon: Compass, color: 'text-amber-300', bg: 'bg-amber-500/15 border-amber-500/25' },
    { view: ViewState.RADIO, label: 'الراديو', sub: 'بث مباشر', icon: Radio, color: 'text-sky-300', bg: 'bg-sky-500/15 border-sky-500/25' },
    { view: ViewState.MOSQUES, label: 'المساجد', sub: 'أقرب مسجد', icon: MapPin, color: 'text-teal-300', bg: 'bg-teal-500/15 border-teal-500/25' },
    { view: ViewState.FATAWA, label: 'الأحكام', sub: 'فتاوى موثقة', icon: HelpCircle, color: 'text-violet-300', bg: 'bg-violet-500/15 border-violet-500/25' },
    { view: ViewState.REMIX, label: 'الإبداع', sub: 'بطاقات دعوية', icon: Disc, color: 'text-rose-300', bg: 'bg-rose-500/15 border-rose-500/25' },
    { view: ViewState.PLANNER, label: 'خطة الحفظ', sub: 'نظّم وردك', icon: Calendar, color: 'text-lime-300', bg: 'bg-lime-500/15 border-lime-500/25' },
    { view: ViewState.DASHBOARD, label: 'إحصائياتي', sub: 'تقدّمك', icon: BarChart3, color: 'text-cyan-300', bg: 'bg-cyan-500/15 border-cyan-500/25' },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-10 md:space-y-14">
      {/* ==================== HERO SECTION ==================== */}
      <section className="relative overflow-hidden rounded-[2.25rem] md:rounded-[3rem] border border-white/10 bg-gradient-to-b from-[#081c1a]/90 via-[#071120]/90 to-[#050b16]/95 px-5 py-10 sm:px-10 sm:py-14 md:px-14 md:py-16 shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
        {/* Subtle Islamic Lattice & Ambient Orbs */}
        <div className="pointer-events-none absolute inset-0 islamic-lattice opacity-60" />
        <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[340px] bg-emerald-500/15 rounded-full blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 bg-amber-500/10 rounded-full blur-[100px]" />
        <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Top Hijri & Greeting Pill */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex flex-wrap items-center justify-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md mb-7"
          >
            <span className="inline-flex items-center gap-1.5 text-[11px] md:text-xs font-bold text-emerald-300">
              {greeting.isEvening ? <Moon size={13} className="text-amber-300" /> : <Sun size={13} className="text-amber-300" />}
              {greeting.text}
            </span>
            {hijriDate && (
              <>
                <span className="w-1 h-1 rounded-full bg-white/25" />
                <span className="text-[11px] md:text-xs font-medium text-slate-300">{hijriDate}</span>
              </>
            )}
          </motion.div>

          {/* Emblem with Rotating Geometric Halo */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="relative mb-6 md:mb-8 flex items-center justify-center"
          >
            <div className="absolute w-40 h-40 md:w-56 md:h-56 rounded-full bg-emerald-500/15 blur-2xl" />
            <svg
              className="w-36 h-36 md:w-48 md:h-48 text-emerald-400/20 animate-rotate-slow"
              viewBox="0 0 200 200"
              fill="none"
            >
              <rect x="35" y="35" width="130" height="130" rx="16" stroke="currentColor" strokeWidth="1" />
              <rect x="35" y="35" width="130" height="130" rx="16" transform="rotate(45 100 100)" stroke="#fbbf24" strokeOpacity="0.25" strokeWidth="1" />
              <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="0.75" strokeDasharray="4 6" />
            </svg>
            <img
              src={LOGO_URL}
              alt="نور الإسلام"
              className="absolute w-24 md:w-32 h-auto drop-shadow-[0_12px_35px_rgba(16,185,129,0.45)] animate-float"
            />
          </motion.div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tight leading-[1.15] mb-4">
            <span className="premium-text-gradient">نور الإسلام</span>
          </h1>
          <p className="text-slate-300/90 text-sm sm:text-base md:text-xl font-medium max-w-2xl mx-auto leading-relaxed mb-8 md:mb-10">
            منصتك الإسلامية المتكاملة — القرآن الكريم، مواقيت الصلاة، الأذكار اليومية،
            <span className="text-amber-200/90 font-bold"> وصانع الريلز القرآني بالذكاء الاصطناعي</span>
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 md:gap-4 w-full max-w-2xl">
            {lastReadPage && lastReadSurah ? (
              <motion.button
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onResumeReading(lastReadPage)}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 md:px-8 md:py-4 bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 text-white rounded-2xl font-bold text-sm md:text-base shadow-[0_12px_35px_rgba(16,185,129,0.38)] hover:shadow-[0_16px_45px_rgba(16,185,129,0.5)] transition-all"
              >
                <BookOpen size={18} />
                <span>تابع القراءة: {lastReadSurah} (ص {lastReadPage})</span>
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setView(ViewState.QURAN_LIST)}
                className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 md:px-9 md:py-4 bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 text-white rounded-2xl font-bold text-sm md:text-base shadow-[0_12px_35px_rgba(16,185,129,0.38)] hover:shadow-[0_16px_45px_rgba(16,185,129,0.5)] transition-all"
              >
                <BookOpen size={18} />
                <span>ابدأ قراءة المصحف</span>
              </motion.button>
            )}

            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setView(ViewState.REELS_STUDIO)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 md:px-7 md:py-4 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/30 text-amber-200 rounded-2xl font-bold text-sm md:text-base transition-all"
            >
              <Layers size={18} className="text-amber-300" />
              <span>استوديو الريلز</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setView(session ? ViewState.PROFILE : ViewState.AUTH)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 md:px-7 md:py-4 bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-white rounded-2xl font-bold text-sm md:text-base transition-all"
            >
              <User size={18} className="text-emerald-300" />
              <span>{session ? 'حسابي' : 'تسجيل الدخول'}</span>
            </motion.button>
          </div>
        </div>

        {/* Quick Live Strip inside Hero Bottom */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 mt-10 pt-8 border-t border-white/10">
          <QuickStripCard
            icon={<Clock size={20} className="text-emerald-300" />}
            title="مواقيت الصلاة"
            subtitle="بتوقيت مدينتك"
            onClick={() => setView(ViewState.PRAYER_TIMES)}
          />
          <QuickStripCard
            icon={greeting.isEvening ? <Moon size={20} className="text-amber-300" /> : <Sun size={20} className="text-amber-300" />}
            title={greeting.isEvening ? 'أذكار المساء' : 'أذكار الصباح'}
            subtitle="حصن المسلم اليومي"
            onClick={() => setView(ViewState.AZKAR)}
          />
          <QuickStripCard
            icon={<Compass size={20} className="text-sky-300" />}
            title="اتجاه القبلة"
            subtitle="تحديد اتجاه الكعبة"
            onClick={() => setView(ViewState.QIBLA)}
          />
        </div>
      </section>

      {/* ==================== DAILY VERSE ==================== */}
      <DailyVerse />

      {/* ==================== BENTO EXPLORE GRID ==================== */}
      <section>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-6 md:mb-8">
          <div>
            <span className="text-xs font-black text-emerald-400 tracking-wider">الأقسام الرئيسية</span>
            <h2 className="text-2xl md:text-3xl font-black text-white mt-1">استكشف المنصة</h2>
          </div>
          <p className="text-slate-400 text-xs md:text-sm font-medium">
            تجربة روحانية متكاملة مصممة بعناية ليومك
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          {/* Featured Large Card: Quran */}
          <motion.button
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => setView(ViewState.QURAN_LIST)}
            className="md:col-span-3 group relative overflow-hidden rounded-[2rem] p-7 md:p-9 text-right border border-emerald-500/25 bg-gradient-to-br from-emerald-950/80 via-[#091926] to-[#08121f] shadow-xl transition-all hover:border-emerald-400/50"
          >
            <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-emerald-500/15 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-500" />
            <div className="relative z-10 flex flex-col h-full justify-between gap-6">
              <div className="flex items-start justify-between">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 group-hover:scale-110 transition-transform">
                  <BookOpen size={26} />
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-[11px] font-bold">
                  114 سورة • 604 صفحة
                </span>
              </div>
              <div>
                <h3 className="text-xl md:text-2xl font-black text-white mb-2">المصحف الشريف</h3>
                <p className="text-slate-300/80 text-sm leading-relaxed">
                  اقرأ المصحف برسم واضح ومريح للعين، واستمع للتلاوات الخاشعة بأصوات أشهر القراء.
                </p>
              </div>
              <div className="flex items-center gap-2 text-emerald-300 text-sm font-bold">
                <span>تصفح السور</span>
                <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
              </div>
            </div>
          </motion.button>

          {/* Featured Large Card: AI Reels Studio */}
          <motion.button
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => setView(ViewState.REELS_STUDIO)}
            className="md:col-span-3 group relative overflow-hidden rounded-[2rem] p-7 md:p-9 text-right border border-amber-500/25 bg-gradient-to-br from-amber-950/40 via-[#101627] to-[#08121f] shadow-xl transition-all hover:border-amber-400/50"
          >
            <div className="absolute -top-10 -left-10 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-500" />
            <div className="relative z-10 flex flex-col h-full justify-between gap-6">
              <div className="flex items-start justify-between">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/25 group-hover:scale-110 transition-transform">
                  <Layers size={26} />
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[11px] font-bold">
                  <Sparkles size={12} /> ذكاء اصطناعي
                </span>
              </div>
              <div>
                <h3 className="text-xl md:text-2xl font-black text-white mb-2">استوديو الريلز القرآني</h3>
                <p className="text-slate-300/80 text-sm leading-relaxed">
                  أنشئ فيديوهات ريلز إسلامية سينمائية بخطوط عثمانية ومزامنة تلقائية للصوت والآيات في ثوانٍ.
                </p>
              </div>
              <div className="flex items-center gap-2 text-amber-300 text-sm font-bold">
                <Play size={14} className="fill-current" />
                <span>ابدأ التصميم الآن</span>
                <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
              </div>
            </div>
          </motion.button>

          {/* 3 Secondary Bento Cards */}
          <BentoCard
            className="md:col-span-2"
            onClick={() => setView(ViewState.AZKAR)}
            icon={<Sun size={22} />}
            title="الأذكار اليومية"
            desc="أذكار الصباح والمساء والنوم مع عداد تفاعلي"
            gradient="from-amber-500 to-orange-600"
          />
          <BentoCard
            className="md:col-span-2"
            onClick={() => setView(ViewState.PRAYER_TIMES)}
            icon={<Clock size={22} />}
            title="مواقيت الصلاة"
            desc="مواقيت دقيقة حسب موقعك والعد التنازلي للصلاة القادمة"
            gradient="from-emerald-500 to-teal-600"
          />
          <BentoCard
            className="md:col-span-2"
            onClick={() => setView(ViewState.HADITH)}
            icon={<Library size={22} />}
            title="الموسوعة الحديثية"
            desc="تصفح أحاديث صحيح البخاري ومسلم والسنن بسهولة"
            gradient="from-indigo-500 to-blue-600"
          />
        </div>
      </section>

      {/* ==================== DAILY TOOLS DOCK ==================== */}
      <section>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-6">
          <div>
            <span className="text-xs font-black text-amber-400 tracking-wider">وصول سريع</span>
            <h2 className="text-2xl md:text-3xl font-black text-white mt-1">مساعداتك اليومية</h2>
          </div>
          <p className="text-slate-400 text-xs md:text-sm font-medium">
            أدوات عملية في متناول يدك طوال اليوم
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <motion.button
                key={tool.view}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setView(tool.view)}
                className="group flex flex-col items-center text-center gap-2.5 p-4 rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-md hover:bg-white/[0.07] hover:border-white/20 transition-all duration-200"
              >
                <div className={`p-3 rounded-xl border ${tool.bg} ${tool.color} group-hover:scale-110 transition-transform duration-300`}>
                  <Icon size={20} />
                </div>
                <div>
                  <div className="text-xs md:text-sm font-bold text-white">{tool.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{tool.sub}</div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* ==================== COMPETITIONS SPOTLIGHT ==================== */}
      <section className="pb-10 md:pb-14">
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => setView(ViewState.COMPETITIONS)}
          className="group w-full relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] p-6 sm:p-8 md:p-10 text-right border border-amber-400/25 bg-gradient-to-br from-[#1f1909] via-[#0d1626] to-[#081d18] shadow-[0_20px_60px_rgba(0,0,0,0.5)] transition-all"
        >
          <div className="pointer-events-none absolute -top-12 -left-12 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-700" />
          <div className="pointer-events-none absolute -bottom-12 -right-12 w-48 h-48 bg-emerald-500/15 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-700" />

          <div className="flex flex-col md:flex-row items-center gap-5 md:gap-8 relative z-10">
            <div className="p-4 md:p-5 rounded-2xl md:rounded-3xl bg-gradient-to-br from-amber-400/20 to-yellow-600/20 border border-amber-400/30 shadow-inner">
              <Trophy size={32} className="text-amber-300" />
            </div>
            <div className="flex-1 text-center md:text-right">
              <span className="inline-block text-[11px] font-black text-amber-300 mb-1">تحديات ومعرفة</span>
              <h3 className="text-xl md:text-2xl font-black text-white mb-1.5">
                شارك في المسابقات القرآنية والثقافية
              </h3>
              <p className="text-sm md:text-base text-slate-300/85">
                اختبر معلوماتك الإسلامية وتحدَّ نفسك واربح جوائز ونقاطاً قيّمة
              </p>
            </div>
            <span className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-amber-500/25">
              <span>ادخل المسابقات</span>
              <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            </span>
          </div>
        </motion.button>
      </section>
    </div>
  );
};

const QuickStripCard = ({
  icon,
  title,
  subtitle,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className="group flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-emerald-400/30 text-right transition-all"
  >
    <div className="p-2.5 rounded-xl bg-black/30 border border-white/10 group-hover:scale-110 transition-transform shrink-0">
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <div className="text-sm font-bold text-white leading-snug">{title}</div>
      <div className="text-[11px] text-slate-400 leading-snug mt-0.5">{subtitle}</div>
    </div>
    <ChevronLeft size={16} className="text-slate-500 group-hover:text-emerald-300 group-hover:-translate-x-0.5 transition-all shrink-0" />
  </button>
);

const BentoCard = ({
  onClick,
  icon,
  title,
  desc,
  gradient,
  className = '',
}: {
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  desc: string;
  gradient: string;
  className?: string;
}) => (
  <motion.button
    whileHover={{ y: -4 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className={`group relative flex flex-col items-start text-right gap-4 p-6 rounded-[1.75rem] border border-white/10 bg-white/[0.03] backdrop-blur-md overflow-hidden transition-all duration-300 hover:border-white/25 hover:bg-white/[0.06] shadow-lg ${className}`}
  >
    <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
    <div className={`p-3.5 rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}>
      {icon}
    </div>
    <div>
      <h3 className="font-black text-lg text-white mb-1">{title}</h3>
      <p className="text-xs md:text-sm text-slate-400 leading-relaxed">{desc}</p>
    </div>
  </motion.button>
);

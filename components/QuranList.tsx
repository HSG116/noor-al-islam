import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  fetchSurahs,
  fetchPageContent,
  getSurahForPage,
  getAyahAudioUrl,
  fetchTafseer,
  RECITERS,
  TAFSEER_EDITIONS,
  SURAH_START_PAGES,
} from '../services/quranService';
import { progressService } from '../services/progressService';
import { Surah, UserProgress } from '../types';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Play,
  Circle,
  Loader2,
  Pause,
  BookOpen,
  Zap,
  Settings2,
  X,
  Minus,
  Plus,
  MoveDown,
  BookOpenCheck,
  ArrowRight,
  Copy,
  Bookmark,
  BookmarkCheck,
  List,
  ArrowUpToLine,
  Check,
  Clock,
  Timer,
  Trophy,
  Sparkles,
  BadgeCheck,
  Volume2,
  Compass,
  Sun,
  Moon,
  Layers,
  Headphones,
} from 'lucide-react';
import { syncService } from '../services/syncService';
import { challengeService } from '../services/challengeService';

interface QuranListProps {
  onSelectSurah: (surah: Surah, pageNum?: number) => void;
  session: any;
  onBack: () => void;
}

const JUZ_START_PAGES = [
  0, 1, 22, 42, 62, 82, 102, 122, 142, 162, 182, 202, 222, 242, 262, 282, 302,
  322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
];

const JUZ_FAMOUS_NAMES: Record<string, number> = {
  'الم': 1, 'سيقول': 2, 'تلك الرسل': 3, 'لن تنالوا': 4, 'والمحصنات': 5,
  'لا يحب الله': 6, 'وإذا سمعوا': 7, 'ولو أننا': 8, 'قال الملأ': 9, 'واعلموا': 10,
  'يعتذرون': 11, 'وما من دابة': 12, 'وما أبرئ': 13, 'ربما': 14, 'سبحان': 15,
  'قال ألم': 16, 'اقترب': 17, 'قد أفلح': 18, 'وقال الذين': 19, 'أمن خلق': 20,
  'اتل ما أوحي': 21, 'ومن يقنت': 22, 'وما لي': 23, 'فمن أظلم': 24, 'إليه يرد': 25,
  'حم': 26, 'قال فما خطبكم': 27, 'قد سمع': 28, 'تبارك': 29, 'عم': 30,
};

const QUICK_SURAHS = [
  { number: 1, label: 'الفاتحة' },
  { number: 2, label: 'البقرة' },
  { number: 18, label: 'الكهف' },
  { number: 36, label: 'يس' },
  { number: 55, label: 'الرحمن' },
  { number: 67, label: 'الملك' },
];

type QuickFilter = 'all' | 'meccan' | 'medinan' | 'completed' | 'in_progress';
type ListTab = 'surahs' | 'juz';

function getJuzForPage(page: number): number {
  for (let j = 30; j >= 1; j--) {
    if (page >= JUZ_START_PAGES[j]) return j;
  }
  return 1;
}

export const QuranList: React.FC<QuranListProps> = ({ onSelectSurah, session, onBack }) => {
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [filteredSurahs, setFilteredSurahs] = useState<Surah[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [activeTab, setActiveTab] = useState<ListTab>('surahs');
  const [loading, setLoading] = useState(true);
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);
  const [khatmaProgress, setKhatmaProgress] = useState<any>(null);
  const [filterLabel, setFilterLabel] = useState<string | null>(null);

  const lastRead = useMemo(() => {
    try {
      const p = localStorage.getItem('quran_last_page');
      const s = localStorage.getItem('quran_last_surah');
      return p ? { page: parseInt(p, 10), surahName: s || '' } : null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let cachedLoaded = false;
    try {
      const cached = localStorage.getItem('quran_surahs');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSurahs(parsed);
          setFilteredSurahs(parsed);
          setLoading(false);
          cachedLoaded = true;
        }
      }
    } catch {}

    let mounted = true;
    const loadData = async () => {
      if (!cachedLoaded) setLoading(true);
      const [data, progress] = await Promise.all([
        fetchSurahs(),
        progressService.getAll(session?.user?.id),
      ]);
      if (!mounted) return;
      setSurahs(data);
      setFilteredSurahs(data);
      setUserProgress(progress);

      if (session?.user) {
        try {
          const active = await challengeService.getUserActiveChallenges(session.user.id);
          if (!mounted) return;
          const khatma = active?.find((c) => c.challenge_details?.category === 'khatma');
          if (khatma && khatma.challenge_details) {
            setKhatmaProgress({
              id: khatma.id,
              title: khatma.challenge_details.title,
              done: khatma.pages_completed,
              total: khatma.challenge_details.total_pages,
              days: khatma.challenge_details.days_duration,
              reward: khatma.challenge_details.points_reward,
              start: khatma.start_date,
            });
          } else {
            setKhatmaProgress(null);
          }
        } catch (e) {
          console.error('Failed to load challenge:', e);
          setKhatmaProgress(null);
        }
      }
      setLoading(false);
    };
    loadData();
    return () => {
      mounted = false;
    };
  }, [session]);

  const stripDiacritics = (s: string) =>
    s.replace(/[\u064B-\u065F\u0610-\u061A\u06D6-\u06ED\u08D0-\u08E3]/g, '');

  const getSurahPageEnd = (i: number) => (i < 113 ? SURAH_START_PAGES[i + 1] - 1 : 604);

  const normalizeTerm = (s: string) =>
    s.normalize('NFC').replace(/[\u200B-\u200F\u2028-\u202F\uFEFF]/g, '');

  const getStatus = useCallback(
    (surahNumber: number) => {
      const p = userProgress.find((up) => up.surah_id === surahNumber);
      return p?.status || 'not_started';
    },
    [userProgress]
  );

  useEffect(() => {
    const raw = searchTerm.trim();
    const term = normalizeTerm(raw);
    const bare = stripDiacritics(term);

    let label: string | null = null;
    let filtered = surahs;

    if (term) {
      if (bare.length >= 2 && ('مكية'.startsWith(bare) || 'مكيه'.startsWith(bare) || 'مكى'.startsWith(bare))) {
        filtered = surahs.filter((s) => s.revelationType === 'Meccan');
        label = 'السور المكية';
      } else if (bare.length >= 2 && ('مدنية'.startsWith(bare) || 'مدنيه'.startsWith(bare))) {
        filtered = surahs.filter((s) => s.revelationType === 'Medinan');
        label = 'السور المدنية';
      } else if (
        bare.length >= 2 &&
        (bare.startsWith('جزء') || Object.keys(JUZ_FAMOUS_NAMES).some((n) => bare.includes(n) || n.includes(bare)))
      ) {
        let searchRaw = bare;
        if (bare.startsWith('جزء')) searchRaw = bare.replace('جزء', '').trim();
        const searchClean = searchRaw.replace(/^ال/, '');
        let juzNum = 0;
        const nums = searchRaw.match(/[٠-٩0-9]+/);
        if (nums) {
          juzNum = parseInt(nums[0].replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c).toString()), 10);
        }
        if (!juzNum) {
          for (const [name, num] of Object.entries(JUZ_FAMOUS_NAMES)) {
            const nameClean = name.replace(/\s/g, '');
            if (nameClean.includes(searchClean) || searchClean.includes(nameClean)) {
              juzNum = num;
              break;
            }
          }
        }
        if (juzNum >= 1 && juzNum <= 30) {
          const js = JUZ_START_PAGES[juzNum];
          const je = juzNum < 30 ? JUZ_START_PAGES[juzNum + 1] - 1 : 604;
          filtered = surahs.filter((_, i) => SURAH_START_PAGES[i] <= je && getSurahPageEnd(i) >= js);
          const famousName = Object.entries(JUZ_FAMOUS_NAMES).find(([, n]) => n === juzNum)?.[0] || '';
          label = famousName ? `جزء ${famousName}` : `الجزء ${juzNum}`;
        } else {
          const js = JUZ_START_PAGES[1];
          const je = JUZ_START_PAGES[2] - 1;
          filtered = surahs.filter((_, i) => SURAH_START_PAGES[i] <= je && getSurahPageEnd(i) >= js);
          label = 'الجزء الأول';
        }
      } else if (/^\d+$/.test(term) || /^ص(فحة)?\s*\d+$/i.test(bare)) {
        const num = parseInt((term.match(/\d+/) || ['0'])[0], 10);
        if (num >= 1 && num <= 604) {
          filtered = surahs.filter((_, i) => SURAH_START_PAGES[i] <= num && getSurahPageEnd(i) >= num);
          label = `صفحة ${num}`;
        }
      } else if (/^س(ورة)?\s*\d+$/i.test(bare)) {
        const num = parseInt(bare.match(/\d+/)?.[0] || '0', 10);
        const surah = surahs.find((s) => s.number === num);
        if (surah) {
          filtered = [surah];
          label = `سورة ${surah.number}`;
        }
      } else {
        filtered = surahs.filter(
          (s) =>
            stripDiacritics(s.name).includes(bare) ||
            s.englishName.toLowerCase().includes(bare.toLowerCase()) ||
            (s.englishNameTranslation && s.englishNameTranslation.toLowerCase().includes(bare.toLowerCase()))
        );
      }
    }

    if (quickFilter === 'meccan') filtered = filtered.filter((s) => s.revelationType === 'Meccan');
    else if (quickFilter === 'medinan') filtered = filtered.filter((s) => s.revelationType === 'Medinan');
    else if (quickFilter === 'completed') filtered = filtered.filter((s) => getStatus(s.number) === 'completed');
    else if (quickFilter === 'in_progress') filtered = filtered.filter((s) => getStatus(s.number) === 'in_progress');

    setFilteredSurahs(filtered);
    setFilterLabel(filtered.length > 0 && filtered.length < surahs.length ? label : null);
  }, [searchTerm, surahs, quickFilter, getStatus]);

  const completedCount = useMemo(
    () => userProgress.filter((u) => u.status === 'completed').length,
    [userProgress]
  );

  const openPageDirectly = (pageNum: number) => {
    let pageSurahIdx = 0;
    for (let i = SURAH_START_PAGES.length - 1; i >= 0; i--) {
      if (SURAH_START_PAGES[i] <= pageNum) {
        pageSurahIdx = i;
        break;
      }
    }
    const targetSurah = surahs[pageSurahIdx] || surahs[0];
    if (targetSurah) onSelectSurah(targetSurah, pageNum);
  };

  return (
    <div className="max-w-6xl mx-auto pb-32 px-3 sm:px-6 space-y-6 md:space-y-8">
      {/* ==================== LUXURY MUSHAF HEADER ==================== */}
      <section className="relative overflow-hidden rounded-[2rem] md:rounded-[2.75rem] border border-emerald-500/20 bg-gradient-to-br from-[#071a18] via-[#091424] to-[#060d18] p-6 sm:p-8 md:p-10 shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
        <div className="pointer-events-none absolute inset-0 islamic-lattice opacity-50" />
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 bg-emerald-500/15 rounded-full blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 bg-amber-500/10 rounded-full blur-[100px]" />
        <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex flex-col items-center lg:items-start text-center lg:text-right space-y-3">
            <div className="flex items-center gap-2">
              <button
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-bold transition-all"
              >
                <ArrowRight size={14} />
                <span>الرئيسية</span>
              </button>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/25 text-amber-200 text-xs font-bold">
                <Sparkles size={12} className="text-amber-300" />
                كتاب الله المسطور
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black premium-text-gradient font-quran leading-tight">
              المصحف الشريف
            </h1>
            <p className="font-quran text-base sm:text-xl md:text-2xl text-emerald-200/70">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 text-xs text-slate-300 font-bold pt-1">
              <span className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/10">114 سورة</span>
              <span className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/10">30 جزءاً</span>
              <span className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/10">604 صفحة</span>
              {completedCount > 0 && (
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                  ✓ {completedCount} سورة محفوظة
                </span>
              )}
            </div>
          </div>

          {/* Resume Reading & Quick Shortcuts */}
          <div className="flex flex-col gap-3 lg:w-[360px] shrink-0">
            {lastRead && surahs.length > 0 && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => openPageDirectly(lastRead.page)}
                className="w-full flex items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-emerald-600/15 to-teal-500/10 border border-emerald-400/35 hover:border-emerald-300/60 text-right shadow-lg transition-all group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md shrink-0">
                    <BookOpen size={20} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-emerald-300">تابع القراءة من حيث توقفت</div>
                    <div className="text-sm md:text-base font-black text-white truncate">
                      {lastRead.surahName || 'المصحف الشريف'} • صفحة {lastRead.page}
                    </div>
                  </div>
                </div>
                <ChevronLeft size={18} className="text-emerald-300 group-hover:-translate-x-1 transition-transform shrink-0" />
              </motion.button>
            )}

            {/* Quick Surah Pills */}
            <div className="bg-black/25 border border-white/10 rounded-2xl p-3">
              <div className="text-[11px] font-bold text-slate-400 mb-2">انتقال سريع لسورة:</div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SURAHS.map((qs) => {
                  const found = surahs.find((s) => s.number === qs.number);
                  return (
                    <button
                      key={qs.number}
                      disabled={!found}
                      onClick={() => found && onSelectSurah(found)}
                      className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/40 text-xs font-bold text-slate-200 hover:text-emerald-200 transition-all"
                    >
                      {qs.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== SEARCH, TABS & FILTERS ==================== */}
      <div className="sticky top-2 md:top-28 z-30 rounded-2xl md:rounded-3xl bg-[#0b1322]/90 backdrop-blur-2xl border border-white/10 p-3 sm:p-4 shadow-[0_12px_40px_rgba(0,0,0,0.45)] space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          {/* Search Input */}
          <div className="relative flex-1 group">
            <Search
              className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-400/60 group-focus-within:text-emerald-400 transition-colors"
              size={18}
            />
            <input
              type="text"
              placeholder="ابحث باسم السورة، رقمها، رقم الصفحة (1-604)، الجزء، أو مكية/مدنية..."
              className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pr-11 pl-10 text-white text-sm md:text-base focus:outline-none focus:border-emerald-500/60 focus:bg-black/60 transition-all text-right"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-1 rounded-full bg-white/10 text-slate-300 hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Surahs / Juz Tab Switcher */}
          <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10 shrink-0">
            <button
              onClick={() => setActiveTab('surahs')}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-black transition-all ${
                activeTab === 'surahs'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              السور (114)
            </button>
            <button
              onClick={() => setActiveTab('juz')}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-black transition-all ${
                activeTab === 'juz'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              الأجزاء (30)
            </button>
          </div>
        </div>

        {/* Filter Chips & Direct Page Go */}
        {activeTab === 'surahs' && (
          <div className="flex items-center gap-2 flex-wrap">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'meccan', label: 'مكية' },
                { id: 'medinan', label: 'مدنية' },
                { id: 'in_progress', label: 'قيد الحفظ' },
                { id: 'completed', label: 'محفوظة' },
              ] as { id: QuickFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setQuickFilter(f.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                  quickFilter === f.id
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                {f.label}
              </button>
            ))}

            {filterLabel && (
              <span className="text-xs font-bold text-amber-300 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/25">
                {filterLabel}
              </span>
            )}

            {!loading && (searchTerm.trim() || quickFilter !== 'all') && (
              <span className="text-xs text-slate-400 font-bold">
                ({filteredSurahs.length} سورة)
              </span>
            )}

            {(() => {
              const t = searchTerm.trim();
              const nums = t.match(/\d+/);
              if (!nums) return null;
              const n = parseInt(nums[0], 10);
              if (n < 1 || n > 604) return null;
              return (
                <button
                  onClick={() => openPageDirectly(n)}
                  className="text-xs font-bold text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 px-3.5 py-1.5 rounded-full border border-amber-400/35 transition-all mr-auto whitespace-nowrap"
                >
                  ✦ افتح صفحة {n} مباشرة
                </button>
              );
            })()}
          </div>
        )}
      </div>

      {/* ==================== KHATMA CHALLENGE CARD ==================== */}
      {khatmaProgress && (
        <div className="glass-panel rounded-3xl p-5 md:p-6 border border-emerald-500/25 bg-gradient-to-l from-emerald-500/10 via-[#0a1626] to-transparent">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-900/40 shrink-0">
                <BookOpen size={20} className="text-white" />
              </div>
              <div>
                <h3 className="text-base md:text-lg font-black text-white">{khatmaProgress.title}</h3>
                <p className="text-xs text-emerald-300/80 font-bold">تحدي نشط • اقرأ لتكسب النقاط</p>
              </div>
            </div>
            <div className="text-right sm:text-left">
              <div className="text-2xl font-black text-emerald-400">
                {khatmaProgress.done}
                <span className="text-slate-500 text-sm font-bold">/{khatmaProgress.total}</span>
              </div>
              <p className="text-[11px] text-slate-400 font-bold">صفحة مقروءة</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-emerald-300">التقدم العام</span>
              <span className="text-slate-300">{Math.round((khatmaProgress.done / khatmaProgress.total) * 100)}%</span>
            </div>
            <div className="w-full h-2.5 bg-black/40 rounded-full overflow-hidden border border-white/5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(khatmaProgress.done / khatmaProgress.total) * 100}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-4">
            {(() => {
              const start = new Date(khatmaProgress.start);
              const end = new Date(start);
              end.setDate(end.getDate() + khatmaProgress.days);
              const now = new Date();
              const remaining = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
              const daysPassed = Math.max(1, Math.ceil((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
              const pagesPerDay = (khatmaProgress.done / daysPassed).toFixed(1);
              return (
                <>
                  <div className="bg-black/25 rounded-xl p-3 text-center border border-white/5">
                    <Clock size={14} className="inline text-emerald-400 mb-1" />
                    <p className="text-sm font-black text-white">{remaining}</p>
                    <p className="text-[10px] text-slate-400 font-bold">يوم متبقي</p>
                  </div>
                  <div className="bg-black/25 rounded-xl p-3 text-center border border-white/5">
                    <BookOpen size={14} className="inline text-emerald-400 mb-1" />
                    <p className="text-sm font-black text-white">{pagesPerDay}</p>
                    <p className="text-[10px] text-slate-400 font-bold">صفحة/يوم</p>
                  </div>
                  <div className="bg-black/25 rounded-xl p-3 text-center border border-white/5">
                    <Zap size={14} className="inline text-amber-400 mb-1" />
                    <p className="text-sm font-black text-white">+{khatmaProgress.reward}</p>
                    <p className="text-[10px] text-slate-400 font-bold">نقطة مكافأة</p>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ==================== CONTENT: JUZ GRID OR SURAH GRID ==================== */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <Loader2 className="animate-spin text-emerald-500" size={44} />
          <p className="text-slate-400 font-bold text-sm">جاري تحميل فهرس المصحف الشريف...</p>
        </div>
      ) : activeTab === 'juz' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
          {Array.from({ length: 30 }, (_, idx) => idx + 1).map((juzNum) => {
            const startPage = JUZ_START_PAGES[juzNum];
            const famous = Object.entries(JUZ_FAMOUS_NAMES).find(([, n]) => n === juzNum)?.[0] || '';
            return (
              <motion.button
                key={juzNum}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => openPageDirectly(startPage)}
                className="group relative overflow-hidden rounded-2xl p-4 text-right border border-white/10 bg-white/[0.03] hover:bg-emerald-500/[0.08] hover:border-emerald-400/40 transition-all shadow-lg"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 font-black text-sm flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                    {juzNum}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">ص {startPage}</span>
                </div>
                <div className="font-bold text-sm text-white">الجزء {juzNum}</div>
                {famous && <div className="text-xs text-amber-300/80 font-quran mt-0.5">{famous}</div>}
              </motion.button>
            );
          })}
        </div>
      ) : filteredSurahs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 rounded-3xl border border-white/10 bg-white/[0.02]">
          <Search size={40} className="text-slate-600" />
          <p className="text-slate-400 font-bold text-sm">لا توجد نتائج مطابقة لبحثك</p>
          <button
            onClick={() => {
              setSearchTerm('');
              setQuickFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-bold hover:bg-emerald-500/25 transition-colors"
          >
            إعادة ضبط البحث
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
          {filteredSurahs.map((surah) => {
            const status = getStatus(surah.number);
            const startPage = SURAH_START_PAGES[surah.number - 1];
            return (
              <motion.button
                key={surah.number}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectSurah(surah)}
                className="group relative text-right p-4 sm:p-5 rounded-2xl md:rounded-[1.5rem] border border-white/10 bg-white/[0.03] hover:bg-emerald-500/[0.07] hover:border-emerald-400/40 transition-all shadow-lg overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl -translate-x-1/2 -translate-y-1/2 group-hover:bg-emerald-500/15 transition-colors" />

                <div className="relative z-10 flex items-center gap-3.5">
                  {/* Surah Number Medallion */}
                  <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-300 font-black text-sm group-hover:from-emerald-500 group-hover:to-teal-600 group-hover:text-white group-hover:scale-105 transition-all shrink-0 shadow-inner">
                    {surah.number}
                  </div>

                  {/* Surah Name & Meta */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg sm:text-xl font-bold text-white font-quran group-hover:text-emerald-200 transition-colors truncate">
                        {surah.name}
                      </h3>
                      {status === 'completed' && (
                        <CheckCircle size={15} className="text-emerald-400 shrink-0" />
                      )}
                      {status === 'in_progress' && (
                        <Circle size={14} className="text-amber-400 animate-pulse shrink-0" />
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-[11px] font-bold text-slate-400">
                      <span className={surah.revelationType === 'Meccan' ? 'text-amber-300/80' : 'text-sky-300/80'}>
                        {surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}
                      </span>
                      <span className="w-1 h-1 rounded-full bg-slate-600" />
                      <span>{surah.numberOfAyahs} آية</span>
                      <span className="w-1 h-1 rounded-full bg-slate-600" />
                      <span>ص {startPage}</span>
                    </div>
                  </div>

                  {/* English Name & Arrow */}
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="hidden sm:block text-[10px] font-medium text-slate-500">
                      {surah.englishName}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-slate-400 group-hover:text-emerald-300 group-hover:bg-emerald-500/15 transition-all">
                      <ChevronLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   QURAN READER (MUSHAF EXPERIENCE — MOBILE & PC)
   ============================================================================ */

interface QuranReaderProps {
  initialPage: number;
  onBack: () => void;
  session: any;
  taskEndPage?: number | null;
  taskType?: string | null;
  isAdvance?: boolean;
  onFinishTask?: (type: string) => void;
}

type ReaderTheme = 'night' | 'parchment' | 'emerald';

const READER_THEMES: Record<
  ReaderTheme,
  {
    label: string;
    container: string;
    innerBorder: string;
    text: string;
    muted: string;
    ayahBadge: string;
    activeAyah: string;
    headerBg: string;
  }
> = {
  night: {
    label: 'ليلي فاخر',
    container: 'bg-[#091220]/95 border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.65)]',
    innerBorder: 'border-emerald-500/15',
    text: 'text-slate-100',
    muted: 'text-slate-400',
    ayahBadge: 'text-emerald-400',
    activeAyah: 'text-emerald-200 bg-emerald-500/15 ring-1 ring-emerald-400/40',
    headerBg: 'bg-white/[0.03] border-white/10',
  },
  parchment: {
    label: 'ورقي دافئ',
    container: 'bg-[#f7f0df] border-[#d6c5a3] shadow-[0_24px_80px_rgba(0,0,0,0.45)]',
    innerBorder: 'border-[#c5b085]/50',
    text: 'text-[#1e1b16]',
    muted: 'text-[#6c5e47]',
    ayahBadge: 'text-[#0d6e4e]',
    activeAyah: 'text-[#064e3b] bg-emerald-600/15 ring-1 ring-emerald-700/35',
    headerBg: 'bg-[#efe4cc] border-[#d6c5a3]',
  },
  emerald: {
    label: 'زمردي هادئ',
    container: 'bg-[#071917]/95 border-emerald-500/25 shadow-[0_24px_80px_rgba(0,0,0,0.65)]',
    innerBorder: 'border-amber-400/15',
    text: 'text-emerald-50',
    muted: 'text-emerald-300/70',
    ayahBadge: 'text-amber-300',
    activeAyah: 'text-amber-200 bg-amber-500/15 ring-1 ring-amber-400/40',
    headerBg: 'bg-emerald-950/60 border-emerald-500/20',
  },
};

export const QuranReader: React.FC<QuranReaderProps> = ({
  initialPage,
  onBack,
  session,
}) => {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageData, setPageData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [primarySurah, setPrimarySurah] = useState<Surah | null>(null);
  const [status, setStatus] = useState<'not_started' | 'in_progress' | 'completed'>('not_started');

  const [readerTheme, setReaderTheme] = useState<ReaderTheme>(() => {
    const saved = localStorage.getItem('quran_reader_theme') as ReaderTheme;
    return saved && READER_THEMES[saved] ? saved : 'night';
  });

  const [fontSize, setFontSize] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768 ? 20 : 28;
    }
    return 26;
  });

  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(2);
  const scrollRef = useRef<number | null>(null);
  const [isPanelExpanded, setIsPanelExpanded] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);

  const [selectedReciter, setSelectedReciter] = useState('Yasser_Ad-Dussary_128kbps');
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeAyahKey, setActiveAyahKey] = useState<string | null>(null);
  const [repeatCount, setRepeatCount] = useState(1);
  const currentRepeatRef = useRef(0);

  const [pageAyahsList, setPageAyahsList] = useState<{ key: string }[]>([]);
  const [currentAudioIndex, setCurrentAudioIndex] = useState(-1);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [tafseerModal, setTafseerModal] = useState<{
    title: string;
    text: string;
    ayahKey?: string;
    ayahText?: string;
    surahNum?: number;
    ayahNum?: number;
  } | null>(null);
  const [tafseerLoading, setTafseerLoading] = useState(false);
  const [selectedTafseer, setSelectedTafseer] = useState(() => localStorage.getItem('quran_tafseer') || 'ar.muyassar');
  const clickTimeoutRef = useRef<any>(null);

  const [bookmarkedAyahs, setBookmarkedAyahs] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem('quran_bookmarks') || '{}');
    } catch {
      return {};
    }
  });
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [showSurahJump, setShowSurahJump] = useState(false);
  const [pageJumpInput, setPageJumpInput] = useState('');
  const [showPageJump, setShowPageJump] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [surahs, setSurahs] = useState<Surah[]>([]);

  useEffect(() => {
    fetchSurahs().then((s) => setSurahs(s));
  }, []);

  useEffect(() => {
    localStorage.setItem('quran_reader_theme', readerTheme);
  }, [readerTheme]);

  useEffect(() => {
    localStorage.setItem('quran_last_page', String(currentPage));
    localStorage.setItem('quran_tafseer', selectedTafseer);
    if (primarySurah) localStorage.setItem('quran_last_surah', primarySurah.name);
    if (session?.user) {
      const timer = setTimeout(() => {
        syncService.saveToServer(session.user.id, {
          quran_last_page: currentPage,
          quran_last_surah: primarySurah?.name || '',
          quran_tafseer: selectedTafseer,
          quran_bookmarks: bookmarkedAyahs,
        });
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [currentPage, primarySurah, selectedTafseer, bookmarkedAyahs, session?.user]);

  const lastTrackedPage = useRef(0);
  const [trackingFeedback, setTrackingFeedback] = useState<string | null>(null);
  const [khatmaChallenges, setKhatmaChallenges] = useState<any[]>([]);
  const [celebration, setCelebration] = useState<{
    show: boolean;
    title: string;
    reward: number;
    pointsAdded: number;
  } | null>(null);

  const loadKhatmaChallenges = useCallback(async () => {
    if (!session?.user) return;
    try {
      const challs = await challengeService.getActiveChallengesByCategory(session.user.id, 'khatma');
      setKhatmaChallenges(
        challs.map((c: any) => ({
          id: c.id,
          title: c.challenge_details?.title || 'تحدي قرآني',
          done: c.pages_completed,
          total: c.challenge_details?.total_pages || 604,
          reward: c.challenge_details?.points_reward || 0,
        }))
      );
    } catch {
      setKhatmaChallenges([]);
    }
  }, [session]);

  useEffect(() => {
    loadKhatmaChallenges();
  }, [loadKhatmaChallenges]);

  const trackPage = async (pageNum: number) => {
    if (!session?.user) return;
    const result = await challengeService.autoTrackPageRead(session.user.id, pageNum, 10);
    if (result?.success) {
      setTrackingFeedback(`✅ سُجّلت الصفحة ${pageNum}`);
      await loadKhatmaChallenges();
      if (result.completedChallenges?.length > 0) {
        const cc = result.completedChallenges[0];
        setCelebration({
          show: true,
          title: cc.title,
          reward: cc.reward,
          pointsAdded: result.pointsAdded || 0,
        });
      }
    } else if (result?.error) {
      const err = String(result.error || '');
      if (!/لا يوجد تحدي نشط/.test(err)) {
        setTrackingFeedback(err);
      }
    }
    setTimeout(() => setTrackingFeedback(null), 3000);
    return result;
  };

  useEffect(() => {
    if (!session?.user || currentPage === lastTrackedPage.current) return;
    lastTrackedPage.current = currentPage;
    trackPage(currentPage);
  }, [currentPage, session?.user]);

  const stopAutoScroll = () => {
    setIsAutoScrolling(false);
    if (scrollRef.current) {
      cancelAnimationFrame(scrollRef.current);
      scrollRef.current = null;
    }
  };

  const resetAudio = () => {
    setIsPlaying(false);
    setCurrentAudioIndex(-1);
    setActiveAyahKey(null);
    currentRepeatRef.current = 0;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  useEffect(() => {
    loadPage(currentPage);
    getSurahForPage(currentPage).then((surah) => {
      setPrimarySurah(surah);
      if (surah) progressService.getSurahStatus(session?.user?.id, surah.number).then((s) => setStatus(s));
    });
    stopAutoScroll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    resetAudio();
  }, [currentPage, session]);

  useEffect(() => {
    if (!pageData?.ayahs) return;
    setPageAyahsList(pageData.ayahs.map((ayah: any) => ({ key: `${ayah.surah.number}:${ayah.numberInSurah}` })));
  }, [pageData]);

  const playAyahAtIndex = useCallback(
    async (index: number) => {
      if (index < 0 || index >= pageAyahsList.length) return;
      const audio = audioRef.current;
      if (!audio) return;
      audio.pause();
      currentRepeatRef.current = 0;
      setCurrentAudioIndex(index);
      const target = pageAyahsList[index];
      setActiveAyahKey(target.key);
      setIsPlaying(true);

      const element = document.getElementById(`ayah-${target.key.replace(':', '-')}`);
      if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });

      const url = await getAyahAudioUrl(selectedReciter, target.key);
      if (url) {
        audio.src = url;
        audio.play().catch(() => setIsPlaying(false));
      }
    },
    [pageAyahsList, selectedReciter]
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handleEnded = () => {
      if (currentRepeatRef.current < repeatCount - 1) {
        currentRepeatRef.current++;
        audio.currentTime = 0;
        audio.play();
      } else {
        currentRepeatRef.current = 0;
        if (currentAudioIndex < pageAyahsList.length - 1) playAyahAtIndex(currentAudioIndex + 1);
        else setIsPlaying(false);
      }
    };
    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, [currentAudioIndex, pageAyahsList, repeatCount, playAyahAtIndex]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      if (currentAudioIndex === -1) playAyahAtIndex(0);
      else audio.play().then(() => setIsPlaying(true));
    }
  }, [isPlaying, currentAudioIndex, playAyahAtIndex]);

  // PC Keyboard shortcuts: Left = Next page (RTL), Right = Prev page (RTL), Space = Play/Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') setCurrentPage((p) => Math.min(604, p + 1));
      else if (e.key === 'ArrowRight') setCurrentPage((p) => Math.max(1, p - 1));
      else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay]);

  const loadPage = async (pageNum: number) => {
    setLoading(true);
    const data = await fetchPageContent(pageNum);
    setPageData(data);
    setLoading(false);
  };

  const toggleAutoScroll = () => {
    if (isAutoScrolling) {
      stopAutoScroll();
    } else {
      setIsAutoScrolling(true);
      const scrollStep = () => {
        const pixelSpeeds = [0.4, 0.8, 1.5, 2.2, 3.5];
        window.scrollBy(0, pixelSpeeds[scrollSpeed - 1] || 1);
        scrollRef.current = requestAnimationFrame(scrollStep);
      };
      scrollRef.current = requestAnimationFrame(scrollStep);
    }
  };

  const toggleBookmark = (ayahKey: string) => {
    setBookmarkedAyahs((prev) => {
      const next = { ...prev };
      if (ayahKey in next) delete next[ayahKey];
      else next[ayahKey] = currentPage;
      localStorage.setItem('quran_bookmarks', JSON.stringify(next));
      return next;
    });
  };

  const copyAyahText = async (text: string, ayahKey: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyFeedback(ayahKey);
      setTimeout(() => setCopyFeedback(null), 1500);
    } catch {
      setCopyFeedback(null);
    }
  };

  const jumpToSurah = (surahNumber: number) => {
    const page = SURAH_START_PAGES[surahNumber - 1];
    if (page) setCurrentPage(page);
    setShowSurahJump(false);
  };

  const cleanAyahText = (text: string, surahNumber: number, ayahNumber: number) => {
    if (ayahNumber === 1 && surahNumber !== 9) {
      const words = text.split(' ');
      if (words.length >= 4 && (words[0].includes('بِسْمِ') || words[0].includes('بسم'))) {
        return words.slice(4).join(' ').trim();
      }
    }
    return text;
  };

  const handleAyahClick = (ayahKey: string) => {
    const idx = pageAyahsList.findIndex((a) => a.key === ayahKey);
    if (idx === -1) return;
    if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
    clickTimeoutRef.current = setTimeout(() => {
      playAyahAtIndex(idx);
      clickTimeoutRef.current = null;
    }, 240);
  };

  const handleAyahDoubleClick = async (surahNum: number, ayahNum: number, surahName: string, ayahText: string) => {
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
    const ayahKey = `${surahNum}:${ayahNum}`;
    setTafseerLoading(true);
    setTafseerModal({
      title: `الآية ${ayahNum} - ${surahName}`,
      text: '',
      ayahKey,
      ayahText,
      surahNum,
      ayahNum,
    });
    const tafseerText = await fetchTafseer(surahNum, ayahNum, selectedTafseer);
    setTafseerModal((prev) => (prev ? { ...prev, text: tafseerText } : null));
    setTafseerLoading(false);
  };

  const switchTafseerInModal = async (editionId: string) => {
    setSelectedTafseer(editionId);
    localStorage.setItem('quran_tafseer', editionId);
    if (!tafseerModal?.surahNum || !tafseerModal?.ayahNum) return;
    setTafseerLoading(true);
    const tafseerText = await fetchTafseer(tafseerModal.surahNum, tafseerModal.ayahNum, editionId);
    setTafseerModal((prev) => (prev ? { ...prev, text: tafseerText } : null));
    setTafseerLoading(false);
  };

  const updateStatus = async (newStatus: 'not_started' | 'in_progress' | 'completed') => {
    setStatus(newStatus);
    if (primarySurah) await progressService.updateStatus(session?.user?.id, primarySurah.number, newStatus);
  };

  const theme = READER_THEMES[readerTheme];
  const currentJuz = getJuzForPage(currentPage);
  const readingPercent = Math.round((currentPage / 604) * 100);
  const currentReciterName = RECITERS.find((r) => r.id === selectedReciter)?.name || 'القارئ';

  const renderPageContent = () => {
    if (!pageData || !pageData.ayahs) return null;
    const elements: React.ReactNode[] = [];

    pageData.ayahs.forEach((ayah: any) => {
      const ayahKey = `${ayah.surah.number}:${ayah.numberInSurah}`;
      const isActive = activeAyahKey === ayahKey;
      const cleanedText = cleanAyahText(ayah.text, ayah.surah.number, ayah.numberInSurah);

      if (ayah.numberInSurah === 1) {
        elements.push(
          <div key={`header-${ayah.surah.number}`} className="mt-6 mb-5 text-center select-none w-full block clear-both">
            <div className="relative inline-flex items-center justify-center w-full max-w-md mx-auto border-y-2 border-emerald-500/35 py-2.5 px-6 bg-emerald-500/[0.07] mb-4 rounded-xl">
              <span className={`font-quran text-2xl md:text-3xl ${readerTheme === 'parchment' ? 'text-emerald-900' : 'text-emerald-300'}`}>
                {ayah.surah.name}
              </span>
            </div>
            {ayah.surah.number !== 9 && (
              <div className={`font-quran text-xl md:text-2xl mb-5 ${readerTheme === 'parchment' ? 'text-emerald-800' : 'text-emerald-400'}`}>
                بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
              </div>
            )}
          </div>
        );
      }

      if (cleanedText !== '' || ayah.numberInSurah !== 1) {
        const isBookmarked = ayahKey in bookmarkedAyahs;
        elements.push(
          <span
            key={ayahKey}
            id={`ayah-${ayah.surah.number}-${ayah.numberInSurah}`}
            className={`inline group cursor-pointer transition-colors px-1 py-0.5 rounded-lg relative ${
              isActive ? theme.activeAyah : ''
            }`}
            onClick={() => handleAyahClick(ayahKey)}
            onDoubleClick={() => handleAyahDoubleClick(ayah.surah.number, ayah.numberInSurah, ayah.surah.name, cleanedText)}
          >
            {cleanedText}{' '}
            <span
              className={`inline-flex items-center mx-1 align-middle select-none relative justify-center ${theme.ayahBadge}`}
              style={{ width: `${fontSize * 1.75}px`, height: `${fontSize * 1.75}px` }}
            >
              {isBookmarked && (
                <BookmarkCheck size={Math.max(9, fontSize * 0.35)} className="text-amber-400 absolute -top-1 -right-1 z-10" />
              )}
              <span
                className="font-quran absolute inset-0 flex items-center justify-center"
                style={{ fontSize: `${fontSize * 1.45}px` }}
              >
                ۝
              </span>
              <span
                className="absolute font-sans font-bold flex items-center justify-center"
                style={{ fontSize: `${fontSize * 0.42}px`, marginTop: '2%' }}
              >
                {ayah.numberInSurah}
              </span>
            </span>
          </span>
        );
      }
    });

    return elements;
  };

  return (
    <div className="max-w-5xl mx-auto pb-40 px-2 sm:px-4 md:px-6 pt-3 md:pt-6">
      <audio ref={audioRef} className="hidden" />

      {/* ==================== TAFSEER MODAL ==================== */}
      {tafseerModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setTafseerModal(null)} />
          <div className="relative w-full max-w-xl bg-[#101a2d]/95 backdrop-blur-2xl border border-emerald-500/30 rounded-3xl p-5 sm:p-6 shadow-2xl z-10 space-y-4">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3 text-emerald-400">
                <BookOpenCheck size={22} />
                <h3 className="font-black text-lg sm:text-xl text-white">{tafseerModal.title}</h3>
              </div>
              <button onClick={() => setTafseerModal(null)} className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-slate-300">
                <X size={18} />
              </button>
            </div>

            {tafseerModal.ayahText && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 text-center">
                <p className="font-quran text-white text-lg sm:text-xl leading-relaxed" dir="rtl">
                  {tafseerModal.ayahText}
                </p>
              </div>
            )}

            {/* Tafseer Edition Switcher */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {TAFSEER_EDITIONS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => switchTafseerInModal(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all border ${
                    selectedTafseer === t.id
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            <div className="bg-black/30 rounded-2xl p-5 max-h-[36vh] overflow-y-auto custom-scrollbar text-base sm:text-lg leading-relaxed text-slate-100" dir="rtl">
              {tafseerLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="animate-spin text-emerald-500" />
                </div>
              ) : (
                tafseerModal.text
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {tafseerModal.ayahKey && (
                <button
                  onClick={() => {
                    const idx = pageAyahsList.findIndex((a) => a.key === tafseerModal.ayahKey);
                    if (idx !== -1) playAyahAtIndex(idx);
                    setTafseerModal(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <Volume2 size={14} /> استمع للآية
                </button>
              )}
              <div className="flex items-center gap-2 mr-auto">
                {tafseerModal.ayahKey && (
                  <>
                    <button
                      onClick={() => {
                        if (tafseerModal.ayahKey) toggleBookmark(tafseerModal.ayahKey);
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                        tafseerModal.ayahKey in bookmarkedAyahs
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/35'
                          : 'bg-white/5 text-slate-300 hover:text-amber-300 border border-white/10'
                      }`}
                    >
                      {tafseerModal.ayahKey in bookmarkedAyahs ? (
                        <>
                          <BookmarkCheck size={14} /> محفوظة
                        </>
                      ) : (
                        <>
                          <Bookmark size={14} /> حفظ
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => {
                        if (tafseerModal.ayahText) copyAyahText(tafseerModal.ayahText, 'modal');
                      }}
                      className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-emerald-300 text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      {copyFeedback === 'modal' ? (
                        <>
                          <Check size={14} className="text-emerald-400" /> تم النسخ
                        </>
                      ) : (
                        <>
                          <Copy size={14} /> نسخ
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== BOOKMARKS MODAL ==================== */}
      {showBookmarks && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setShowBookmarks(false)} />
          <div className="relative w-full max-w-lg max-h-[70vh] bg-[#101a2d]/95 backdrop-blur-xl border border-emerald-500/25 rounded-3xl p-5 shadow-2xl z-10 overflow-hidden flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-emerald-400 font-black text-lg flex items-center gap-2">
                <BookmarkCheck size={20} /> العلامات المرجعية ({Object.keys(bookmarkedAyahs).length})
              </h3>
              <button onClick={() => setShowBookmarks(false)} className="p-2 bg-white/5 rounded-full text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 space-y-2 custom-scrollbar">
              {Object.keys(bookmarkedAyahs).length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-10">اضغط مرتين على أي آية لحفظها هنا</p>
              ) : (
                Object.entries(bookmarkedAyahs)
                  .reverse()
                  .map(([key, page]) => {
                    const [surahNum, ayahNum] = key.split(':');
                    const surahName = surahs.find((s) => s.number === Number(surahNum))?.name || `سورة ${surahNum}`;
                    return (
                      <button
                        key={key}
                        onClick={() => {
                          setCurrentPage(page);
                          setShowBookmarks(false);
                        }}
                        className="w-full text-right p-3.5 rounded-xl bg-white/5 hover:bg-emerald-500/10 transition-colors border border-white/5 flex items-center justify-between"
                      >
                        <span className="text-emerald-300 text-sm font-bold">
                          {surahName} • الآية {ayahNum}
                        </span>
                        <span className="text-xs text-slate-400">صفحة {page}</span>
                      </button>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== SURAH JUMP MODAL ==================== */}
      {showSurahJump && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setShowSurahJump(false)} />
          <div className="relative w-full max-w-md max-h-[75vh] bg-[#101a2d]/95 backdrop-blur-xl border border-emerald-500/25 rounded-3xl p-5 shadow-2xl z-10 overflow-hidden flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-emerald-400 font-black text-lg flex items-center gap-2">
                <List size={20} /> الانتقال إلى سورة
              </h3>
              <button onClick={() => setShowSurahJump(false)} className="p-2 bg-white/5 rounded-full text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 space-y-1.5 custom-scrollbar">
              {surahs.map((s) => (
                <button
                  key={s.number}
                  onClick={() => jumpToSurah(s.number)}
                  className="w-full text-right p-3 rounded-xl hover:bg-emerald-500/10 transition-colors flex items-center justify-between border border-transparent hover:border-emerald-500/20"
                >
                  <span className="text-white text-sm font-bold font-quran">
                    {s.number}. {s.name}
                  </span>
                  <span className="text-xs text-slate-400">صفحة {SURAH_START_PAGES[s.number - 1]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TOP STICKY READER TOOLBAR ==================== */}
      <div className="sticky top-2 z-40 mb-5 rounded-2xl md:rounded-3xl bg-[#0b1322]/90 backdrop-blur-2xl border border-white/10 p-2.5 sm:p-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
        <div className="flex items-center justify-between gap-2">
          {/* Left/Right: Back + Surah & Juz Info */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={onBack}
              className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-white/5 hover:bg-emerald-500/15 border border-white/10 flex items-center justify-center text-slate-300 hover:text-emerald-300 transition-all shrink-0"
              title="العودة للفهرس"
            >
              <ArrowRight size={18} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm md:text-base font-black text-white font-quran truncate">
                  {primarySurah?.name || 'المصحف الشريف'}
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-[10px] font-bold">
                  الجزء {currentJuz}
                </span>
              </div>
              <div className="text-[10px] md:text-xs text-slate-400 font-bold">
                صفحة {currentPage} من 604 • {readingPercent}%
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Theme quick toggle */}
            <button
              onClick={() => {
                const order: ReaderTheme[] = ['night', 'parchment', 'emerald'];
                setReaderTheme(order[(order.indexOf(readerTheme) + 1) % order.length]);
              }}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-amber-300 transition-colors"
              title={`الوضع البصري: ${theme.label}`}
            >
              {readerTheme === 'parchment' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Surah Jump */}
            <button
              onClick={() => setShowSurahJump(true)}
              className="p-2 md:px-3 rounded-xl bg-white/5 hover:bg-emerald-500/15 border border-white/10 text-slate-300 hover:text-emerald-300 transition-colors flex items-center gap-1.5 text-xs font-bold"
              title="الانتقال إلى سورة"
            >
              <List size={16} />
              <span className="hidden md:inline">السور</span>
            </button>

            {/* Bookmarks */}
            <button
              onClick={() => setShowBookmarks(true)}
              className="relative p-2 rounded-xl bg-white/5 hover:bg-amber-500/15 border border-white/10 text-slate-300 hover:text-amber-300 transition-colors"
              title="العلامات المرجعية"
            >
              <BookmarkCheck size={16} />
              {Object.keys(bookmarkedAyahs).length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full text-[9px] flex items-center justify-center font-black text-white">
                  {Object.keys(bookmarkedAyahs).length}
                </span>
              )}
            </button>

            {/* Page Jump Toggle */}
            <button
              onClick={() => setShowPageJump((v) => !v)}
              className="px-2.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black tabular-nums hover:bg-emerald-500/25 transition-colors"
              title="انتقل لصفحة"
            >
              ص {currentPage}
            </button>

            {/* Memorization Status Toggle (PC) */}
            {primarySurah && (
              <button
                onClick={() => updateStatus(status === 'completed' ? 'in_progress' : 'completed')}
                className={`hidden sm:flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                  status === 'completed'
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
                title="تحديث حالة حفظ السورة"
              >
                <CheckCircle size={14} />
                <span className="hidden lg:inline">{status === 'completed' ? 'محفوظة' : 'تحديد كمحفوظة'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Direct Page Jump Bar */}
        <AnimatePresence>
          {showPageJump && (
            <motion.form
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              onSubmit={(e) => {
                e.preventDefault();
                const n = parseInt(pageJumpInput, 10);
                if (n >= 1 && n <= 604) {
                  setCurrentPage(n);
                  setShowPageJump(false);
                  setPageJumpInput('');
                }
              }}
              className="overflow-hidden pt-2.5 mt-2.5 border-t border-white/10 flex items-center gap-2"
            >
              <input
                type="number"
                min={1}
                max={604}
                placeholder="أدخل رقم الصفحة (1 - 604)..."
                value={pageJumpInput}
                onChange={(e) => setPageJumpInput(e.target.value)}
                className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                انتقال
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentPage(1);
                  setShowPageJump(false);
                }}
                className="p-2 rounded-xl bg-white/5 text-slate-300 hover:text-white"
                title="أول صفحة"
              >
                <ArrowUpToLine size={16} />
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Thin reading progress bar */}
        <div className="w-full h-1 bg-white/5 rounded-full mt-2.5 overflow-hidden">
          <div
            className="h-full bg-gradient-to-l from-emerald-400 to-amber-400 transition-all duration-300"
            style={{ width: `${readingPercent}%` }}
          />
        </div>
      </div>

      {/* ==================== MUSHAF PAGE FRAME ==================== */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-40 gap-4">
          <Loader2 className="animate-spin text-emerald-500" size={48} />
          <p className="text-slate-400 text-sm font-bold">جاري تحميل الصفحة {currentPage}...</p>
        </div>
      ) : (
        <div className={`rounded-[2rem] md:rounded-[2.75rem] border p-3 sm:p-5 md:p-8 mb-8 transition-colors duration-300 ${theme.container}`}>
          {/* Inner ornate frame */}
          <div className={`rounded-[1.5rem] md:rounded-[2rem] border p-4 sm:p-8 md:p-12 ${theme.innerBorder}`}>
            {/* Interactive Hint */}
            <div className={`flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b ${theme.innerBorder} text-[11px] font-bold ${theme.muted}`}>
              <span className="flex items-center gap-1.5">
                <Headphones size={13} className="text-emerald-400" />
                اضغط على الآية للاستماع • اضغط مرتين للتفسير والحفظ
              </span>
              <span className="hidden md:inline">الأسهم ◀ ▶ للتنقل بين الصفحات</span>
            </div>

            {trackingFeedback && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center mb-4 px-4 py-2 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs md:text-sm font-black"
              >
                {trackingFeedback}
              </motion.div>
            )}

            <div
              key={currentPage}
              className={`font-quran text-justify animate-page-enter ${theme.text}`}
              dir="rtl"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: fontSize < 22 ? '2.25' : '2.45',
              }}
            >
              {renderPageContent()}
            </div>

            <div className={`mt-10 pt-4 border-t ${theme.innerBorder} flex items-center justify-between text-xs font-bold ${theme.muted}`}>
              <span>{primarySurah?.name}</span>
              <span>الجزء {currentJuz} • صفحة {currentPage}</span>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CHALLENGE TRACKING CARDS ==================== */}
      {session?.user &&
        khatmaChallenges.length > 0 &&
        khatmaChallenges.map((kc, idx) => (
          <motion.div
            key={kc.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel rounded-2xl md:rounded-3xl p-4 md:p-6 border border-emerald-500/20 bg-gradient-to-l from-emerald-500/5 to-transparent mb-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br ${
                    idx > 0 ? 'from-amber-500 to-orange-600' : 'from-emerald-500 to-teal-600'
                  } rounded-xl md:rounded-2xl flex items-center justify-center shadow-lg`}
                >
                  <BookOpen size={18} className="text-white" />
                </div>
                <div>
                  <h4 className="text-xs md:text-sm font-black text-white">{kc.title}</h4>
                  <p className="text-[10px] md:text-xs text-emerald-400/80 font-bold">
                    {kc.done}/{kc.total} صفحة
                  </p>
                </div>
              </div>
            </div>
            <div className="w-full h-1.5 bg-white/5 rounded-full mt-3 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(kc.done / kc.total) * 100}%` }}
                className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-teal-500"
              />
            </div>
          </motion.div>
        ))}

      {/* ==================== CELEBRATION MODAL ==================== */}
      {celebration?.show && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" dir="rtl">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setCelebration(null)} />
          <motion.div
            initial={{ scale: 0, rotate: -10 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="relative w-full max-w-md bg-gradient-to-br from-emerald-900/90 via-teal-900/80 to-emerald-800/90 backdrop-blur-xl rounded-[3rem] p-8 md:p-10 shadow-2xl border border-emerald-400/30 text-center overflow-hidden"
          >
            <div className="relative z-10 space-y-6">
              <div className="w-24 h-24 mx-auto bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center shadow-2xl ring-4 ring-amber-400/30">
                <Trophy size={48} className="text-white" />
              </div>
              <div>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-black mb-3">
                  <Sparkles size={12} /> تهانينا! <Sparkles size={12} />
                </div>
                <h2 className="text-2xl md:text-3xl font-black text-white mb-2">أتممت التحدي 🎉</h2>
                <div className="bg-white/10 rounded-2xl p-4 border border-white/10 mb-4">
                  <p className="text-emerald-300 font-black text-lg mb-1">{celebration.title}</p>
                  <div className="flex items-center justify-center gap-2 text-gray-300 text-sm">
                    <BookOpenCheck size={16} className="text-emerald-400" />
                    <span>تم الإكمال بنجاح</span>
                  </div>
                </div>
                <div className="flex items-center justify-center gap-4">
                  <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-4 shadow-xl">
                    <Zap size={24} className="text-white mx-auto mb-1" fill="currentColor" />
                    <p className="text-white font-black text-2xl">+{celebration.pointsAdded}</p>
                    <p className="text-amber-200 text-[10px] font-bold">نقطة</p>
                  </div>
                  <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 shadow-xl">
                    <BadgeCheck size={24} className="text-white mx-auto mb-1" />
                    <p className="text-white font-black text-2xl">+{celebration.reward}</p>
                    <p className="text-emerald-200 text-[10px] font-bold">جائزة التحدي</p>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setCelebration(null)}
                className="bg-white/10 hover:bg-white/20 text-white font-black text-sm px-8 py-3 rounded-2xl border border-white/20 transition-all w-full"
              >
                🎊 أحسنت!
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ==================== FLOATING AUDIO & SETTINGS DOCK ==================== */}
      <div ref={playerRef} className="fixed bottom-4 sm:bottom-6 inset-x-3 sm:inset-x-auto sm:w-[560px] sm:left-1/2 sm:-translate-x-1/2 z-50">
        <div
          className={`bg-[#0b1322]/95 backdrop-blur-2xl border border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.75)] rounded-[2rem] overflow-hidden transition-all duration-300 ${
            isPanelExpanded ? 'max-h-[560px]' : 'max-h-[78px]'
          }`}
        >
          {/* Main Bar */}
          <div className="h-[78px] flex items-center justify-between px-4 gap-2">
            {/* Page Nav */}
            <div className="flex items-center gap-1 bg-white/5 rounded-2xl p-1 border border-white/10">
              <button
                onClick={() => setCurrentPage((p) => Math.min(604, p + 1))}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                title="الصفحة التالية"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-white font-black text-xs sm:text-sm px-2 tabular-nums">{currentPage}</span>
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                title="الصفحة السابقة"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Play / Pause + Reciter */}
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 active:scale-95 transition-transform ${
                  isPlaying ? 'animate-glow-pulse' : ''
                }`}
              >
                {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
              </button>
              <div className="hidden sm:block text-right max-w-[140px]">
                <div className="text-[11px] font-black text-emerald-300 truncate">{currentReciterName}</div>
                <div className="text-[10px] text-slate-400">
                  {activeAyahKey ? `الآية ${activeAyahKey.split(':')[1]}` : 'اضغط للتلاوة'}
                </div>
              </div>
            </div>

            {/* Settings Toggle */}
            <button
              onClick={() => setIsPanelExpanded(!isPanelExpanded)}
              className={`p-3 rounded-2xl border transition-colors ${
                isPanelExpanded
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
              }`}
              title="إعدادات القراءة والتلاوة"
            >
              <Settings2 size={20} />
            </button>
          </div>

          {/* Expanded Settings Drawer */}
          {isPanelExpanded && (
            <div className="px-5 pb-6 pt-3 space-y-4 border-t border-white/10">
              {/* Theme Picker */}
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-2">الوضع البصري للقراءة</label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(READER_THEMES) as ReaderTheme[]).map((tKey) => (
                    <button
                      key={tKey}
                      onClick={() => setReaderTheme(tKey)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                        readerTheme === tKey
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {READER_THEMES[tKey].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Auto Scroll + Speed */}
              <div className="flex items-center justify-between bg-white/5 p-3.5 rounded-2xl border border-white/10">
                <div className="flex items-center gap-2.5">
                  <MoveDown size={18} className={isAutoScrolling ? 'text-emerald-400' : 'text-slate-400'} />
                  <span className="text-xs sm:text-sm font-bold text-white">التمرير التلقائي</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 bg-black/30 rounded-lg p-1">
                    {[1, 2, 3, 4, 5].map((sp) => (
                      <button
                        key={sp}
                        onClick={() => setScrollSpeed(sp)}
                        className={`w-6 h-6 rounded-md text-[10px] font-black transition-colors ${
                          scrollSpeed === sp ? 'bg-emerald-500 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {sp}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={toggleAutoScroll}
                    className={`w-11 h-6 rounded-full transition-all relative ${isAutoScrolling ? 'bg-emerald-500' : 'bg-slate-700'}`}
                  >
                    <div
                      className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${
                        isAutoScrolling ? 'left-6' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Font Size & Repeat */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 block">حجم الخط</label>
                  <div className="flex items-center justify-between bg-black/30 border border-white/10 p-2 rounded-xl">
                    <button onClick={() => setFontSize((s) => Math.max(14, s - 2))} className="p-1 text-slate-300 hover:text-white">
                      <Minus size={14} />
                    </button>
                    <span className="font-black text-emerald-400 text-sm">{fontSize}</span>
                    <button onClick={() => setFontSize((s) => Math.min(54, s + 2))} className="p-1 text-slate-300 hover:text-white">
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 block">تكرار الآية</label>
                  <select
                    value={repeatCount}
                    onChange={(e) => setRepeatCount(parseInt(e.target.value, 10))}
                    className="w-full bg-black/30 border border-white/10 p-2.5 rounded-xl text-xs font-bold text-white outline-none"
                  >
                    {[1, 2, 3, 5, 10].map((n) => (
                      <option key={n} value={n} className="bg-[#0b1322]">
                        {n === 1 ? 'مرة واحدة' : `${n} مرات`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Reciter & Tafseer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 block">القارئ المفضل</label>
                  <select
                    value={selectedReciter}
                    onChange={(e) => setSelectedReciter(e.target.value)}
                    className="w-full bg-black/30 border border-white/10 p-2.5 rounded-xl text-xs font-bold text-white outline-none"
                  >
                    {RECITERS.map((r) => (
                      <option key={r.id} value={r.id} className="bg-[#0b1322]">
                        {r.name} ({r.style})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 block">كتاب التفسير</label>
                  <select
                    value={selectedTafseer}
                    onChange={(e) => {
                      setSelectedTafseer(e.target.value);
                      localStorage.setItem('quran_tafseer', e.target.value);
                    }}
                    className="w-full bg-black/30 border border-white/10 p-2.5 rounded-xl text-xs font-bold text-white outline-none"
                  >
                    {TAFSEER_EDITIONS.map((t) => (
                      <option key={t.id} value={t.id} className="bg-[#0b1322]">
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

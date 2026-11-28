import React, { useState } from 'react';
import { Share2, Copy, Check, Sparkles, BookOpen } from 'lucide-react';
import { motion } from 'motion/react';

const VERSES = [
  { text: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ", surahName: "الفاتحة", ayah: "٢" },
  { text: "اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ", surahName: "الفاتحة", ayah: "٦" },
  { text: "الَّذِينَ يُؤْمِنُونَ بِالْغَيْبِ وَيُقِيمُونَ الصَّلَاةَ", surahName: "البقرة", ayah: "٣" },
  { text: "وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ", surahName: "البقرة", ayah: "٤٣" },
  { text: "وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ", surahName: "البقرة", ayah: "٤٥" },
  { text: "وَقُولُوا لِلنَّاسِ حُسْنًا", surahName: "البقرة", ayah: "٨٣" },
  { text: "فَاذْكُرُونِي أَذْكُرْكُمْ", surahName: "البقرة", ayah: "١٥٢" },
  { text: "إِنَّ اللَّهَ مَعَ الصَّابِرِينَ", surahName: "البقرة", ayah: "١٥٣" },
  { text: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ", surahName: "البقرة", ayah: "٢٥٥" },
  { text: "وَاعْتَصِمُوا بِحَبْلِ اللَّهِ جَمِيعًا", surahName: "آل عمران", ayah: "١٠٣" },
  { text: "وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ", surahName: "الطلاق", ayah: "٣" },
  { text: "إِنَّ اللَّهَ يَأْمُرُ بِالْعَدْلِ وَالْإِحْسَانِ", surahName: "النحل", ayah: "٩٠" },
  { text: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", surahName: "الرعد", ayah: "٢٨" },
  { text: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا", surahName: "الشرح", ayah: "٥" },
  { text: "وَقُل رَّبِّ زِدْنِي عِلْمًا", surahName: "طه", ayah: "١١٤" },
];

export const DailyVerse: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const getDayOfYear = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now.getTime() - start.getTime() + (start.getTimezoneOffset() - now.getTimezoneOffset()) * 60 * 1000;
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  };

  const dayOfYear = getDayOfYear();
  const todayVerse = VERSES[dayOfYear % VERSES.length];

  const copyToClipboard = () => {
    navigator.clipboard.writeText(`${todayVerse.text} - ${todayVerse.surahName} ${todayVerse.ayah}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareVerse = async () => {
    try {
      await navigator.share({ title: 'آية اليوم', text: `${todayVerse.text}\n${todayVerse.surahName} ${todayVerse.ayah}` });
    } catch {
      copyToClipboard();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full"
    >
      <div className="relative rounded-[2rem] md:rounded-[2.75rem] p-6 sm:p-10 md:p-14 overflow-hidden border border-emerald-500/20 bg-gradient-to-br from-[#071917] via-[#091322] to-[#0b1728] shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
        {/* Top & Bottom hairline shimmer */}
        <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />
        <div className="absolute inset-x-10 bottom-0 h-px bg-gradient-to-r from-transparent via-emerald-400/30 to-transparent" />

        {/* Ambient glows */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 bg-emerald-500/12 rounded-full blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 bg-amber-500/10 rounded-full blur-[100px]" />

        {/* Subtle corner geometric ornaments */}
        <svg className="pointer-events-none absolute top-4 right-4 w-12 h-12 text-amber-400/20" viewBox="0 0 48 48" fill="none">
          <path d="M44 4H24C13 4 4 13 4 24V44" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="40" cy="8" r="2" fill="currentColor" />
        </svg>
        <svg className="pointer-events-none absolute bottom-4 left-4 w-12 h-12 text-emerald-400/20 rotate-180" viewBox="0 0 48 48" fill="none">
          <path d="M44 4H24C13 4 4 13 4 24V44" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="40" cy="8" r="2" fill="currentColor" />
        </svg>

        <div className="relative z-10 flex flex-col items-center gap-6 md:gap-8">
          {/* Header badge */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/25 shadow-inner">
            <Sparkles size={13} className="text-amber-300" />
            <span className="text-[11px] md:text-xs font-black tracking-wide text-amber-200">
              آيــة الــيــوم
            </span>
          </div>

          {/* Quranic Verse */}
          <div className="w-full text-center space-y-5 md:space-y-6 px-2">
            <p className="font-quran text-[28px] sm:text-4xl md:text-5xl lg:text-[54px] leading-[2.1] md:leading-[1.85] text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)]">
              <span className="text-amber-400/70 mx-2 font-sans text-2xl md:text-4xl">﴿</span>
              {todayVerse.text}
              <span className="text-amber-400/70 mx-2 font-sans text-2xl md:text-4xl">﴾</span>
            </p>

            <div className="flex items-center justify-center">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 md:px-5 md:py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs md:text-sm font-bold">
                <BookOpen size={14} className="text-emerald-400" />
                <span>سورة {todayVerse.surahName}</span>
                <span className="w-1 h-1 rounded-full bg-amber-400/70" />
                <span>الآية {todayVerse.ayah}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 bg-black/35 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
            <button
              onClick={copyToClipboard}
              className={`px-4 py-2 md:px-5 md:py-2.5 rounded-xl transition-all flex items-center gap-2 text-xs md:text-sm font-bold ${
                copied
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                  : 'hover:bg-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'تم النسخ' : 'نسخ الآية'}
            </button>
            <div className="w-px h-5 bg-white/10" />
            <button
              onClick={shareVerse}
              className="px-4 py-2 md:px-5 md:py-2.5 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-all flex items-center gap-2 text-xs md:text-sm font-bold"
            >
              <Share2 size={14} />
              مشاركة
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};


import React, { useState } from 'react';
import { ViewState } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen, Home, Sun, Clock, MapPin,
  Radio as RadioIcon, Sparkles, MoreHorizontal, X, ChevronLeft, Disc, Library, HelpCircle, Trophy, Layers, Wand2
} from 'lucide-react';

interface NavbarProps {
  currentView: ViewState;
  setView: (view: ViewState) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, setView }) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const primaryItems = [
    { id: ViewState.HOME, label: 'الرئيسية', icon: <Home size={20} /> },
    { id: ViewState.QURAN_LIST, label: 'المصحف', icon: <BookOpen size={20} /> },
    { id: ViewState.AZKAR, label: 'الأذكار', icon: <Sun size={20} /> },
    { id: ViewState.PRAYER_TIMES, label: 'الصلاة', icon: <Clock size={20} /> },
    { id: ViewState.RADIO, label: 'الراديو', icon: <RadioIcon size={20} /> },
  ];

  const moreItems = [
    {
      id: ViewState.FATAWA,
      label: 'الأحكام الشائعة',
      desc: 'موسوعة الفتاوى والأحكام',
      icon: <HelpCircle size={22} />,
      iconBg: 'bg-emerald-500/15 border-emerald-400/25 text-emerald-300',
      glow: 'hover:border-emerald-400/35 hover:bg-emerald-500/[0.07]',
    },
    {
      id: ViewState.HADITH,
      label: 'الموسوعة الحديثية',
      desc: 'البخاري ومسلم والسنن',
      icon: <Library size={22} />,
      iconBg: 'bg-amber-500/15 border-amber-400/25 text-amber-300',
      glow: 'hover:border-amber-400/35 hover:bg-amber-500/[0.07]',
    },
    {
      id: ViewState.TASBIH,
      label: 'المسبحة',
      desc: 'تسبيح وذكر وتثبيت',
      icon: <Disc size={22} />,
      iconBg: 'bg-cyan-500/15 border-cyan-400/25 text-cyan-300',
      glow: 'hover:border-cyan-400/35 hover:bg-cyan-500/[0.07]',
    },
    {
      id: ViewState.MOSQUES,
      label: 'المساجد القريبة',
      desc: 'ابحث عن أقرب بيت لله',
      icon: <MapPin size={22} />,
      iconBg: 'bg-teal-500/15 border-teal-400/25 text-teal-300',
      glow: 'hover:border-teal-400/35 hover:bg-teal-500/[0.07]',
    },
    {
      id: ViewState.REMIX,
      label: 'واحة الإبداع',
      desc: 'بطاقات تهنئة وتصاميم',
      icon: <Sparkles size={22} />,
      iconBg: 'bg-rose-500/15 border-rose-400/25 text-rose-300',
      glow: 'hover:border-rose-400/35 hover:bg-rose-500/[0.07]',
    },
    {
      id: ViewState.COMPETITIONS,
      label: 'المسابقات',
      desc: 'شارك واختبر معلوماتك',
      icon: <Trophy size={22} />,
      iconBg: 'bg-yellow-500/15 border-yellow-400/25 text-yellow-300',
      glow: 'hover:border-yellow-400/35 hover:bg-yellow-500/[0.07]',
    },
  ];

  const featuredItem = {
    id: ViewState.REELS_STUDIO,
    label: 'استوديو الريلز القرآني',
    desc: 'أنشئ فيديوهات قرآنية احترافية بالذكاء الاصطناعي',
    icon: <Layers size={24} />,
  };

  const handleNavClick = (view: ViewState) => {
    setView(view);
    setIsMoreOpen(false);
  };

  const isMoreActive = moreItems.some(item => item.id === currentView) || currentView === featuredItem.id;

  return (
    <>
      {/* More Menu Overlay & Sheet */}
      <AnimatePresence>
        {isMoreOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-md"
              onClick={() => setIsMoreOpen(false)}
            />

            <motion.div
              initial={{ y: '100%', opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0.5 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 inset-x-0 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:bottom-6 z-[70] w-full md:w-[540px]"
            >
              <div className="relative overflow-hidden mx-auto bg-gradient-to-b from-[#0e1a2b]/98 via-[#09121e]/98 to-[#060b14] border-t md:border border-white/15 rounded-t-[2.25rem] md:rounded-[2rem] px-5 pt-3.5 pb-8 md:p-6 shadow-[0_-24px_70px_rgba(0,0,0,0.75)]">
                {/* Ambient top glow */}
                <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-40 bg-emerald-500/20 blur-3xl rounded-full" />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />

                {/* Drag Handle (Mobile) */}
                <div className="w-11 h-1.5 bg-white/15 rounded-full mx-auto mb-4 md:hidden" />

                {/* Header */}
                <div className="relative flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-teal-500/10 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shadow-inner">
                      <Sparkles size={18} />
                    </div>
                    <div className="text-right">
                      <h3 className="text-lg font-black text-white leading-tight">المزيد من الأقسام</h3>
                      <p className="text-[11px] text-slate-400">استكشف جميع خدمات نور الإسلام</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsMoreOpen(false)}
                    aria-label="إغلاق"
                    className="w-9 h-9 flex items-center justify-center bg-white/[0.06] hover:bg-white/15 border border-white/10 rounded-full text-slate-300 hover:text-white transition-all active:scale-95"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Featured Spotlight Card: Reels Studio */}
                <button
                  onClick={() => handleNavClick(featuredItem.id)}
                  className={`relative w-full group flex items-center gap-3.5 p-3.5 mb-3.5 rounded-2xl border transition-all duration-300 text-right overflow-hidden active:scale-[0.985] ${
                    currentView === featuredItem.id
                      ? 'bg-gradient-to-l from-emerald-600/35 via-teal-600/20 to-amber-500/15 border-emerald-400/60 shadow-[0_8px_30px_rgba(16,185,129,0.22)]'
                      : 'bg-gradient-to-l from-emerald-500/15 via-teal-500/10 to-amber-500/5 border-emerald-400/25 hover:border-emerald-400/50'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-900/50 shrink-0 group-hover:scale-105 transition-transform">
                    {featuredItem.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                      <span className="font-black text-[13px] sm:text-sm text-white">{featuredItem.label}</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/15 text-amber-300 border border-amber-400/30 shrink-0">
                        <Wand2 size={10} /> AI
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300/80 leading-snug">{featuredItem.desc}</p>
                  </div>
                  <ChevronLeft size={18} className="text-emerald-300/70 group-hover:-translate-x-1 transition-transform shrink-0" />
                </button>

                {/* 2-Column Bento Grid for Other Sections */}
                <div className="grid grid-cols-2 gap-2.5 max-h-[55vh] overflow-y-auto no-scrollbar">
                  {moreItems.map((item) => {
                    const active = currentView === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNavClick(item.id)}
                        className={`relative group flex flex-col items-start gap-2.5 p-3.5 rounded-2xl border transition-all duration-200 text-right active:scale-[0.97] ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-400/50 shadow-[0_6px_24px_rgba(16,185,129,0.18)]'
                            : `bg-white/[0.035] border-white/[0.07] ${item.glow}`
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${item.iconBg}`}>
                            {item.icon}
                          </div>
                          {active ? (
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                          ) : (
                            <ChevronLeft size={15} className="text-slate-600 group-hover:text-slate-300 group-hover:-translate-x-0.5 transition-all" />
                          )}
                        </div>
                        <div className="w-full">
                          <p className={`font-extrabold text-[13px] leading-snug mb-0.5 ${active ? 'text-white' : 'text-slate-100'}`}>
                            {item.label}
                          </p>
                          <p className="text-[11px] text-slate-400 line-clamp-1">
                            {item.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Navbar */}
      <nav className="fixed bottom-4 safe-nav-bottom inset-x-3 z-50 md:top-6 md:bottom-auto pointer-events-none">
        <div className="relative glass-panel rounded-[2rem] md:rounded-3xl p-2 md:p-2 flex items-center shadow-[0_8px_40px_rgba(0,0,0,0.6)] pointer-events-auto mx-auto w-full max-w-5xl overflow-hidden border border-white/20 bg-[#0f172a]/80 backdrop-blur-3xl">
          {/* subtle top sheen */}
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent"></div>
          <div className="flex items-center gap-1 md:gap-4 w-full px-1 justify-between md:justify-center">
            {primaryItems.map((item) => {
              const isActive = currentView === item.id || (item.id === ViewState.QURAN_LIST && currentView === ViewState.QURAN_READ);

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`
                    relative flex items-center gap-2 px-3 py-2.5 md:px-6 md:py-3 rounded-2xl transition-colors duration-300 group shrink-0
                    ${isActive ? 'text-white z-10' : 'text-slate-400 hover:text-white'}
                  `}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl shadow-[0_4px_20px_rgba(16,185,129,0.45)]"
                      transition={{ type: 'spring', bounce: 0.35, duration: 0.6 }}
                    />
                  )}
                  <span className={`relative transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}>
                    {item.icon}
                  </span>

                  <span className={`relative text-[10px] md:text-sm font-black whitespace-nowrap transition-all duration-500 overflow-hidden ${isActive ? 'max-w-[70px] md:max-w-[100px] opacity-100' : 'max-w-0 opacity-0 hidden md:block md:max-w-[100px] md:opacity-100'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}

            {/* The "More" Button */}
            <button
              onClick={() => setIsMoreOpen(!isMoreOpen)}
              className={`
                relative flex items-center gap-2 px-3 py-2.5 md:px-6 md:py-3 rounded-2xl transition-colors duration-300 group shrink-0
                ${isMoreActive ? 'text-white z-10' : isMoreOpen ? 'text-white bg-white/10' : 'text-slate-400 hover:text-white'}
              `}
            >
              {isMoreActive && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl shadow-[0_4px_20px_rgba(16,185,129,0.45)]"
                  transition={{ type: 'spring', bounce: 0.35, duration: 0.6 }}
                />
              )}
              <MoreHorizontal size={20} className={`relative transition-transform duration-300 ${isMoreOpen ? 'rotate-90' : ''}`} />
              <span className={`relative text-[10px] md:text-sm font-black whitespace-nowrap transition-all duration-500 overflow-hidden ${isMoreActive ? 'max-w-[70px] md:max-w-[100px] opacity-100' : 'max-w-0 opacity-0 hidden md:block md:max-w-[100px] md:opacity-100'}`}>
                المزيد
              </span>
            </button>
          </div>
        </div>
      </nav>
    </>
  );
};
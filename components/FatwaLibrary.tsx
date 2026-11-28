
import React, { useState, useMemo } from 'react';
import { FATAWA_DATA, Fatwa } from '../data/fatawaData';
import { Search, ChevronDown, HelpCircle, BookOpen, X, Sparkles, Share2, Copy, Check, Scale, Gavel, Quote } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const FatwaLibrary: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const categories = useMemo(() => {
    const cats = new Set(FATAWA_DATA.map(f => f.category));
    return Array.from(cats);
  }, []);

  const filteredFatawa = useMemo(() => {
    return FATAWA_DATA.filter(f => {
      const matchesSearch = f.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           f.answer.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = !selectedCategory || f.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  const toggleExpand = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleCopy = (fatwa: Fatwa) => {
    navigator.clipboard.writeText(`${fatwa.question}\n\nالجواب: ${fatwa.answer}`);
    setCopiedId(fatwa.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 md:py-20 space-y-6 md:space-y-16 overflow-x-hidden">
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="text-center relative"
      >
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-80 bg-emerald-500/5 blur-[120px] rounded-full -z-10"></div>
        
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] md:text-xs font-black uppercase mx-auto mb-6 shadow-lg"
        >
          <Scale size={14} className="animate-pulse text-emerald-300" />
          <span>موسوعة الأحكام والفتاوى الموثقة</span>
        </motion.div>

        <h2 className="text-3xl md:text-8xl font-black leading-tight mb-4 tracking-tighter">
          <motion.span 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="block bg-gradient-to-b from-white via-white to-emerald-100 bg-clip-text text-transparent drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
          >
            الأحكام الشائعة
          </motion.span>
          <motion.span 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="block text-emerald-500/80 text-sm md:text-3xl mt-2 font-bold tracking-normal"
          >
            دليلك الفقهي الميسر والموثق
          </motion.span>
        </h2>
        
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          transition={{ delay: 0.8 }}
          className="text-gray-300 max-w-2xl mx-auto text-xs md:text-lg leading-relaxed px-4 font-medium"
        >
          أكثر من 200 سؤال وجواب في الأحكام الشرعية، موثقة ومبسطة بأسلوب عصري يجمع بين الأصالة والمعاصرة
        </motion.p>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="relative z-30"
      >
        <div className="glass-panel p-4 md:p-10 rounded-2xl md:rounded-[2.5rem] border border-white/5 shadow-2xl space-y-5 md:space-y-8">
          <div className="relative group">
            <Search className="absolute right-5 top-1/2 -translate-y-1/2 text-emerald-500/30 group-focus-within:text-emerald-400 transition-all duration-300" size={20} />
            <input
              type="text"
              placeholder="ابحث عن حكم شرعي..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/40 border border-white/5 rounded-2xl md:rounded-3xl py-4 md:py-6 pr-14 pl-6 text-white text-sm md:text-xl font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all duration-500 text-right shadow-inner"
            />
          </div>
          
          <div className="flex gap-2 md:gap-3 overflow-x-auto no-scrollbar pb-1 touch-pan-x">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedCategory(null)}
              className={`px-5 py-2.5 rounded-xl md:rounded-2xl font-black whitespace-nowrap transition-all duration-500 text-[10px] md:text-base border shadow-lg ${!selectedCategory ? 'bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-500 text-white' : 'bg-white/5 border-white/5 text-gray-500 hover:bg-white/10 hover:text-gray-300'}`}
            >
              جميع الأقسام
            </motion.button>
            {categories.map(cat => (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2.5 rounded-xl md:rounded-2xl font-black whitespace-nowrap transition-all duration-500 text-[10px] md:text-base border shadow-lg ${selectedCategory === cat ? 'bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-500 text-white' : 'bg-white/5 border-white/5 text-gray-500 hover:bg-white/10 hover:text-gray-300'}`}
              >
                {cat}
              </motion.button>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="flex items-center justify-between text-[9px] md:text-xs text-gray-600 px-2 font-black uppercase">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
          <span>{filteredFatawa.length} حكماً شرعياً</span>
        </div>
        {selectedCategory && (
          <div className="flex items-center gap-1.5">
            <span className="text-emerald-500/60">{selectedCategory}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
        <AnimatePresence mode="popLayout">
          {filteredFatawa.length > 0 ? (
            filteredFatawa.map((fatwa, index) => (
              <motion.div 
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: (index % 20) * 0.03 }}
                whileHover={{ y: -3, scale: 1.005 }}
                key={fatwa.id}
                className={`group relative glass-panel rounded-xl md:rounded-2xl border transition-all duration-500 overflow-hidden ${expandedId === fatwa.id ? 'border-emerald-500/50 bg-emerald-500/5 shadow-2xl shadow-emerald-500/20' : 'border-white/5 hover:border-emerald-500/30 shadow-xl hover:shadow-emerald-900/20'}`}
              >
                <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-l from-transparent to-transparent transition-all duration-500 ${expandedId === fatwa.id ? 'via-emerald-500/80' : 'via-emerald-500/0 group-hover:via-emerald-500/60'}`}></div>
                <div className="absolute -top-14 -left-14 w-36 h-36 bg-emerald-500/0 blur-3xl rounded-full transition-all duration-700 group-hover:bg-emerald-500/10 pointer-events-none"></div>
                <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-l from-transparent via-white/[0.04] to-transparent pointer-events-none"></div>

                <button 
                  onClick={() => toggleExpand(fatwa.id)}
                  className="w-full p-3.5 md:p-4 text-right flex items-center gap-3 md:gap-3 relative z-10"
                >
                  <div className={`relative p-2.5 md:p-3 rounded-xl transition-all duration-500 shadow-lg shrink-0 overflow-hidden ${expandedId === fatwa.id ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white rotate-6 scale-110 shadow-emerald-500/30' : 'bg-gradient-to-br from-emerald-500/10 to-teal-500/10 text-emerald-400 group-hover:from-emerald-500 group-hover:to-teal-600 group-hover:text-white group-hover:shadow-emerald-500/25'}`}>
                    <HelpCircle size={16} className="md:w-5 md:h-5" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[8px] md:text-[9px] font-black text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 uppercase whitespace-nowrap">
                        <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse"></span>
                        {fatwa.category}
                      </span>
                      <span className="text-[8px] md:text-[10px] font-mono text-gray-600 font-bold bg-white/[0.03] px-1.5 py-0.5 rounded-md border border-white/5">#{fatwa.id.toString().padStart(3, '0')}</span>
                    </div>
                    <h3 className={`text-xs md:text-sm font-black leading-snug line-clamp-2 transition-colors duration-500 ${expandedId === fatwa.id ? 'text-emerald-300' : 'text-white group-hover:text-emerald-100'}`}>
                      {fatwa.question}
                    </h3>
                  </div>
                  <div className={`p-1.5 md:p-2 rounded-lg border transition-all duration-500 shrink-0 ${expandedId === fatwa.id ? 'rotate-180 bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'border-white/5 bg-white/5 text-gray-600 group-hover:text-emerald-400 group-hover:border-emerald-500/25'}`}>
                    <ChevronDown size={12} className="md:w-4 md:h-4" />
                  </div>
                </button>
                
                <AnimatePresence>
                  {expandedId === fatwa.id && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 md:px-5 pb-5 md:pb-6 pt-0">
                        <div className="bg-gradient-to-br from-black/40 to-black/20 rounded-xl md:rounded-2xl p-4 md:p-5 border border-white/5 relative overflow-hidden shadow-inner">
                          <div className="absolute top-0 right-0 w-1.5 h-full bg-gradient-to-b from-emerald-600 to-teal-600"></div>
                          <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/5 blur-[80px] rounded-full"></div>
                          <div className="flex flex-col md:flex-row items-start gap-4 md:gap-4">
                            <div className="hidden md:flex p-3 bg-gradient-to-br from-emerald-500/10 to-teal-500/10 rounded-xl text-emerald-400 shrink-0 shadow-2xl border border-emerald-500/20">
                              <Gavel size={20} />
                            </div>
                            <div className="space-y-3 md:space-y-3 flex-1 relative z-10">
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] md:text-[10px] font-black uppercase">
                                  <BookOpen size={10} className="md:w-3 md:h-3" />
                                  الجواب الشرعي المعتمد
                                </span>
                              </div>
                              <div className="relative pr-4 md:pr-6">
                                <Quote size={20} className="absolute top-0 right-0 text-emerald-500/10" />
                                <p className="text-gray-200 leading-relaxed text-xs md:text-sm font-medium font-sans pt-3">
                                  {fatwa.answer}
                                </p>
                              </div>
                              <div className="pt-3 md:pt-4 flex flex-wrap items-center gap-3 md:gap-3 border-t border-white/5">
                                 <motion.button 
                                   whileHover={{ scale: 1.05 }}
                                   whileTap={{ scale: 0.95 }}
                                   onClick={(e) => {
                                     e.stopPropagation();
                                     handleCopy(fatwa);
                                   }}
                                   className={`flex items-center gap-2 px-4 py-2 md:px-4 md:py-2 rounded-lg transition-all duration-500 text-[10px] md:text-xs font-black shadow-lg ${copiedId === fatwa.id ? 'bg-emerald-500 text-white' : 'bg-gradient-to-r from-emerald-500/10 to-teal-500/10 text-emerald-400 hover:from-emerald-500 hover:to-teal-500 hover:text-white'}`}
                                 >
                                   {copiedId === fatwa.id ? <Check size={14} className="md:w-4 md:h-4" /> : <Copy size={14} className="md:w-4 md:h-4" />}
                                   {copiedId === fatwa.id ? 'تم النسخ' : 'نسخ الفتوى'}
                                 </motion.button>
                                 <motion.button 
                                   whileHover={{ scale: 1.05 }}
                                   whileTap={{ scale: 0.95 }}
                                   className="flex items-center gap-2 px-4 py-2 md:px-4 md:py-2 rounded-lg bg-white/5 text-gray-500 hover:bg-white/10 hover:text-white transition-all duration-500 text-[10px] md:text-xs font-black shadow-lg"
                                 >
                                   <Share2 size={14} className="md:w-4 md:h-4" />
                                   مشاركة
                                 </motion.button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))
          ) : (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-32 glass-panel rounded-[3rem] md:rounded-[5rem] border border-white/5 shadow-2xl"
            >
              <div className="inline-flex p-10 bg-white/5 rounded-full text-gray-700 mb-6 shadow-inner">
                <Search size={64} />
              </div>
              <h3 className="text-2xl md:text-4xl font-black text-white mb-4">لا توجد نتائج مطابقة</h3>
              <p className="text-gray-500 text-xs md:text-xl font-bold max-w-md mx-auto">جرب البحث بكلمات أخرى أو تغيير التصنيف للوصول إلى الحكم المطلوب</p>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {setSearchQuery(''); setSelectedCategory(null);}}
                className="mt-10 px-8 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-2xl md:rounded-3xl font-black hover:from-emerald-500 hover:to-teal-500 transition-all duration-500 shadow-2xl shadow-emerald-900/40 text-sm md:text-xl uppercase"
              >
                إعادة ضبط البحث
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <motion.div 
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        className="text-center py-16 border-t border-white/5"
      >
        <p className="text-sm md:text-base text-gray-600 max-w-xl mx-auto leading-relaxed">
          هذه الأحكام مستمدة من المصادر الفقهية المعتمدة وتراعي التيسير في الفتوى. نرجو دائماً مراجعة أهل العلم في المسائل الخاصة.
        </p>
      </motion.div>
    </div>
  );
};

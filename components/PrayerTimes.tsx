
import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Clock, Calendar, Bell, Volume2, Sun, Moon, Search, Globe, ChevronDown, CheckCircle2, Navigation, Settings2, RefreshCw, Sparkles, LocateFixed, AlarmClock } from 'lucide-react';
import { CountrySelector } from './CountrySelector';
import { CitySelector } from './CitySelector';
import { getMethodForCountry, getLocalDate, getNowInTz, fetchTimingsForDate } from '../services/prayerService';

const to12h = (t: string) => {
    if (!t) return t;
    const [h, m] = t.split(':').map(Number);
    const period = h >= 12 ? 'م' : 'ص';
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
};

const isPrayer = (name: string) => name !== 'الشروق' && name !== 'الغروب';

const geocodeCity = async (city: string, countryCode: string) => {
    const res = await fetch(
        `https://nominatim.openstreetmap.org/search?city=${encodeURIComponent(city)}&countrycodes=${countryCode.toLowerCase()}&format=json&limit=1&accept-language=en`
    );
    const data = await res.json();
    if (data?.[0]) return { lat: data[0].lat, lon: data[0].lon };
    return null;
};

export const PrayerTimes: React.FC = () => {
    const [prayerTimes, setPrayerTimes] = useState<any>(null);
    const [location, setLocation] = useState<string>('جاري تحديد الموقع...');
    const [country, setCountry] = useState<string>('');
    const [city, setCity] = useState<string>('');
    const [isAutoLocation, setIsAutoLocation] = useState(true);
    const [nextPrayer, setNextPrayer] = useState<{ name: string; time: string; remaining: { h: string; m: string }; percent: number } | null>(null);
    const [currentPrayer, setCurrentPrayer] = useState<{ name: string; time: string } | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isAlertActive, setIsAlertActive] = useState(false);
    const [notificationToast, setNotificationToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
    const [activeMethod, setActiveMethod] = useState<string>('رابطة العالم الإسلامي');
    const [prayerTimeZone, setPrayerTimeZone] = useState<string | null>(null);
    const [currentTime, setCurrentTime] = useState(new Date());
    const containerRef = useRef<HTMLDivElement>(null);
    const isFetching = useRef(false);

    useEffect(() => {
        const t = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(t);
    }, []);

    useEffect(() => {
        if (isAutoLocation) {
            handleAutoLocation();
        } else if (city && country) {
            fetchByCityCountry(city, country);
        }
    }, [isAutoLocation, city, country]);

    const handleAutoLocation = () => {
        if (isFetching.current) return;
        setIsAutoLocation(true);
        if (!navigator.geolocation) {
            setLocation('المتصفح لا يدعم تحديد الموقع');
            return;
        }
        setLoading(true);
        isFetching.current = true;
        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;
            try {
                const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=ar`);
                const geoData = await geoRes.json();
                const detectedLoc = geoData.address.city || geoData.address.town || geoData.address.state || 'موقع غير معروف';
                setLocation(detectedLoc);

                const countryCode = (geoData.address?.country_code || '').toUpperCase();
                const methodInfo = getMethodForCountry(countryCode);
                setActiveMethod(methodInfo.name);

                const result = await fetchTimingsForDate((date) => {
                    let url = `https://api.aladhan.com/v1/timings/${date}?latitude=${latitude}&longitude=${longitude}&method=${methodInfo.method}`;
                    if (methodInfo.school) url += `&school=${methodInfo.school}`;
                    return url;
                });

                if (result) {
                    setPrayerTimeZone(result.timezone);
                    setPrayerTimes(result.timings);
                } else {
                    throw new Error('No data');
                }
            } catch (error) {
                console.error('Error fetching data:', error);
                setLocation('خطأ في جلب البيانات');
                setNotificationToast({ message: 'تعذر الاتصال بالخادم، حاول مرة أخرى', type: 'info' });
            } finally {
                setLoading(false);
                isFetching.current = false;
            }
        }, (error) => {
            setLoading(false);
            isFetching.current = false;
            const msg = error.code === error.PERMISSION_DENIED
                ? 'يرجى السماح بالوصول إلى الموقع من إعدادات المتصفح'
                : 'تعذر تحديد الموقع، اختر المدينة يدوياً';
            setLocation(msg);
            setNotificationToast({ message: msg, type: 'info' });
        }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    };

    const fetchByCityCountry = async (cityName: string, countryCode: string) => {
        if (!cityName || !countryCode) return;
        setLoading(true);
        try {
            const methodInfo = getMethodForCountry(countryCode);
            setActiveMethod(methodInfo.name);

            let result = await fetchTimingsForDate((date) => {
                let url = `https://api.aladhan.com/v1/timingsByCity/${date}?city=${encodeURIComponent(cityName)}&country=${encodeURIComponent(countryCode)}&method=${methodInfo.method}`;
                if (methodInfo.school) url += `&school=${methodInfo.school}`;
                return url;
            });

            if (!result) {
                const coords = await geocodeCity(cityName, countryCode);
                if (!coords) throw new Error('لم نتمكن من تحديد إحداثيات المدينة');

                result = await fetchTimingsForDate((date) => {
                    let url = `https://api.aladhan.com/v1/timings/${date}?latitude=${coords.lat}&longitude=${coords.lon}&method=${methodInfo.method}`;
                    if (methodInfo.school) url += `&school=${methodInfo.school}`;
                    return url;
                });
            }

            if (!result) throw new Error('لم نتمكن من تحديد المدينة');

            setPrayerTimeZone(result.timezone);
            setPrayerTimes(result.timings);
            setLocation(`${cityName}، ${countryCode}`);
        } catch (error) {
            console.error('Error fetching by city:', error);
            setLocation('تعذر تحديد المدينة');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!prayerTimes) return;

        const timer = setInterval(() => {
            const now = getNowInTz(prayerTimeZone);
            const currentTime = now.h * 60 + now.m;

            const prayers = [
                { name: 'الفجر', id: 'Fajr', time: prayerTimes.Fajr },
                { name: 'الشروق', id: 'Sunrise', time: prayerTimes.Sunrise },
                { name: 'الظهر', id: 'Dhuhr', time: prayerTimes.Dhuhr },
                { name: 'العصر', id: 'Asr', time: prayerTimes.Asr },
                { name: 'المغرب', id: 'Maghrib', time: prayerTimes.Maghrib },
                { name: 'العشاء', id: 'Isha', time: prayerTimes.Isha }
            ];

            let next = null;
            let prev = null;

            for (let i = 0; i < prayers.length; i++) {
                const [h, m] = prayers[i].time.split(':').map(Number);
                const pTime = h * 60 + m;

                if (pTime > currentTime) {
                    next = prayers[i];
                    prev = prayers[i === 0 ? prayers.length - 1 : i - 1];
                    break;
                }
            }

            if (!next) {
                next = prayers[0];
                prev = prayers[prayers.length - 1];
            }

            const [nh, nm] = next.time.split(':').map(Number);
            const nextTotal = nh * 60 + nm;
            const diff = nextTotal > currentTime ? nextTotal - currentTime : (1440 - currentTime + nextTotal);

            const hours = Math.floor(diff / 60);
            const mins = diff % 60;

            const [ph, pm] = prev.time.split(':').map(Number);
            const prevTotal = ph * 60 + pm;
            const span = nextTotal > prevTotal ? nextTotal - prevTotal : (1440 - prevTotal + nextTotal);
            const passed = nextTotal > currentTime ? currentTime - prevTotal : (currentTime > prevTotal ? currentTime - prevTotal : 1440 - prevTotal + currentTime);
            const percent = (passed / span) * 100;

            setNextPrayer({
                name: next.name,
                time: next.time,
                remaining: { h: hours.toString(), m: mins.toString() },
                percent: Math.min(100, Math.max(0, percent))
            });

            setCurrentPrayer({ name: prev.name, time: prev.time });

            // Trigger notification at prayer time
            if (isAlertActive && hours === 0 && mins === 0) {
                const lastNotif = localStorage.getItem('last_prayer_notif');
                const uniqueKey = `${next.name}_${new Date().toDateString()}`;

                if (lastNotif !== uniqueKey) {
                    new Notification("نور الإسلام", {
                        body: `حان الآن موعد أذان ${next.name} (${next.time})`,
                        icon: "/logo.webp",
                        requireInteraction: true
                    });
                    localStorage.setItem('last_prayer_notif', uniqueKey);
                }
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [prayerTimes, isAlertActive, prayerTimeZone]);

    const prayerOrder = [
        { id: 'Fajr', name: 'الفجر', icon: <Sun className="opacity-50" /> },
        { id: 'Sunrise', name: 'الشروق', icon: <Sun /> },
        { id: 'Dhuhr', name: 'الظهر', icon: <Sun className="text-yellow-400" /> },
        { id: 'Asr', name: 'العصر', icon: <Sun className="text-orange-400" /> },
        { id: 'Maghrib', name: 'المغرب', icon: <Moon className="text-orange-300" /> },
        { id: 'Isha', name: 'العشاء', icon: <Moon className="text-blue-300" /> }
    ];

    const toggleNotifications = async () => {
        if (!isAlertActive) {
            // Check for notification permission
            if ("Notification" in window) {
                const permission = await Notification.requestPermission();
                if (permission === 'granted') {
                    setIsAlertActive(true);
                    setNotificationToast({ message: "تم تفعيل تنبيهات الأذان بنجاح", type: 'success' });
                    // Send a test notification
                    new Notification("نور الإسلام", {
                        body: "سيتم تنبيهك عند دخول وقت الصلاة بإذن الله",
                        icon: "/logo.webp"
                    });
                } else {
                    setNotificationToast({ message: "يرجى تفعيل صلاحيات التنبيهات من المتصفح", type: 'info' });
                }
            } else {
                setNotificationToast({ message: "هذا المتصفح لا يدعم التنبيهات", type: 'info' });
            }
        } else {
            setIsAlertActive(false);
            setNotificationToast({ message: "تم إيقاف التنبيهات", type: 'info' });
        }

        // Auto-hide toast
        setTimeout(() => setNotificationToast(null), 3000);
    };

    return (
        <div className="w-full relative min-h-screen" dir="rtl">
            <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
                <div className="absolute -top-[10%] -right-[10%] w-[60%] h-[60%] bg-emerald-500/10 rounded-full blur-[120px]"></div>
                <div className="absolute top-[40%] -left-[10%] w-[50%] h-[50%] bg-teal-500/10 rounded-full blur-[100px]"></div>
            </div>

            {notificationToast && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-top-10 duration-500">
                    <div className={`px-5 py-3 rounded-2xl border backdrop-blur-3xl shadow-2xl flex items-center gap-3 ${notificationToast.type === 'success' ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' : 'bg-white/5 border-white/10 text-white'}`}>
                        <Bell size={16} />
                        <span className="text-sm font-bold">{notificationToast.message}</span>
                    </div>
                </div>
            )}

            <div className="w-full max-w-4xl mx-auto px-3 md:px-4 pb-32 space-y-4 md:space-y-6">

                <div className="glass-panel rounded-2xl md:rounded-2xl border border-white/10">
                    <div className="p-4 md:p-5">
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${isSettingsOpen ? 'bg-emerald-500 text-white' : 'bg-white/5 text-gray-400 hover:text-emerald-400'}`}
                                >
                                    <Settings2 size={16} />
                                </button>
                                <button
                                    onClick={handleAutoLocation}
                                    className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-teal-400 hover:bg-teal-500/20 transition-all"
                                >
                                    <LocateFixed size={16} className={loading && isAutoLocation ? 'animate-spin' : ''} />
                                </button>
                            </div>

                            <div className="text-center flex-1 min-w-0">
                                <div className="flex items-center justify-center gap-2 text-emerald-400 font-black text-[9px] uppercase mb-0.5">
                                    <Sparkles size={10} />
                                    مواقيت الصلاة
                                </div>
                                <h2 className="text-lg md:text-2xl font-black text-white premium-text-gradient leading-tight">
                                    {nextPrayer ? nextPrayer.name : '--'}
                                </h2>
                            </div>

                            <div className="flex items-center gap-1.5">
                                <div className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[9px] font-bold flex items-center gap-1.5">
                                    <MapPin size={10} />
                                    <span className="truncate max-w-[80px] md:max-w-[120px]">{location}</span>
                                </div>
                            </div>
                        </div>

                        {nextPrayer && (
                            <div className="mt-3 flex items-center gap-3 bg-emerald-500/5 rounded-xl px-4 py-2.5 border border-emerald-500/10">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 text-[10px] text-emerald-400/70 font-bold mb-0.5">
                                        <Clock size={10} />
                                        <span>{currentTime.toLocaleDateString('ar-SA', { timeZone: prayerTimeZone || undefined, weekday: 'long', day: 'numeric', month: 'long' })}</span>
                                        <span className="w-px h-3 bg-emerald-500/20"></span>
                                        <span dir="ltr" className="tabular-nums">
                                            {(() => { const n = getNowInTz(prayerTimeZone); const h = n.h; const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h; return `${h12}:${n.m.toString().padStart(2, '0')}`; })()}
                                        </span>
                                        <span className="text-[8px]">{(() => { const n = getNowInTz(prayerTimeZone); return n.h >= 12 ? 'م' : 'ص'; })()}</span>
                                        <span className="w-px h-3 bg-emerald-500/20"></span>
                                        <span className="text-[8px] text-gray-500" dir="ltr">
                                            {prayerTimeZone || `UTC${currentTime.getTimezoneOffset() === 0 ? '' : (currentTime.getTimezoneOffset() > 0 ? '-' : '+')}${Math.abs(currentTime.getTimezoneOffset() / 60)}`}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-gray-500">المتبقي</span>
                                        <span className="text-sm md:text-base font-black text-white tabular-nums tracking-tight">
                                            {nextPrayer.remaining.h}<span className="text-[9px] text-emerald-400/60 mx-0.5">س</span>
                                            {nextPrayer.remaining.m}<span className="text-[9px] text-emerald-400/60 mx-0.5">د</span>
                                        </span>
                                        <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden max-w-[100px]">
                                            <div className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-1000" style={{ width: `${nextPrayer.percent}%` }}></div>
                                        </div>
                                        <span className="text-[9px] text-emerald-400/70 font-bold">{to12h(nextPrayer.time)}</span>
                                        <span className="text-[9px] text-gray-500">| {activeMethod}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={toggleNotifications}
                                    className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all ${isAlertActive ? 'bg-emerald-500 text-white' : 'bg-white/5 text-gray-400 hover:text-emerald-400'}`}
                                >
                                    <Bell size={15} className={isAlertActive ? 'animate-bounce' : ''} />
                                </button>
                            </div>
                        )}
                    </div>

                    <div className={`transition-all duration-500 ${isSettingsOpen ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                        <div className="border-t border-white/5 p-4 md:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-[9px] text-gray-500 font-bold mb-1.5 block">الدولة</label>
                                <CountrySelector value={country} onChange={(code) => { setCountry(code); setIsAutoLocation(false); }} />
                            </div>
                            <div>
                                <label className="text-[9px] text-gray-500 font-bold mb-1.5 block">المدينة</label>
                                <CitySelector countryCode={country} value={city} onChange={(name) => { setCity(name); setIsAutoLocation(false); }} />
                            </div>
                            <div className="md:col-span-2 flex justify-end">
                                <button onClick={() => { handleAutoLocation(); setIsSettingsOpen(false); }}
                                    className={`text-[10px] font-bold px-5 py-2 rounded-xl transition-all ${isAutoLocation ? 'bg-emerald-500 text-white' : 'bg-white/5 text-gray-400 hover:text-white'}`}>
                                    <Navigation size={14} className="inline ml-1" />
                                    الموقع التلقائي
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-16 space-y-4">
                        <div className="w-12 h-12 border-[5px] border-emerald-500/10 border-t-emerald-500 rounded-full animate-spin"></div>
                        <p className="text-sm font-bold text-gray-400">جاري التحديث</p>
                    </div>
                ) : nextPrayer && (
                    <>
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-2 md:gap-3">
                        {prayerOrder.map((prayer, idx) => {
                            const isNext = nextPrayer?.name === prayer.name;
                            return (
                                <div key={prayer.id}
                                    className={`rounded-2xl border transition-all duration-500 p-3 md:p-4 flex flex-col items-center justify-center gap-2 text-center
                                    ${isNext ? 'bg-emerald-500/15 border-emerald-500/40 scale-[1.03] shadow-lg shadow-emerald-500/10' : 'bg-white/[0.03] border-white/5 hover:bg-white/[0.06] hover:border-white/20'}`}>
                                    <div className={`w-8 h-8 md:w-10 md:h-10 rounded-xl flex items-center justify-center transition-all ${isNext ? 'bg-emerald-500 text-white' : 'bg-white/5 text-gray-500'}`}>
                                        {React.cloneElement(prayer.icon as any, { size: 16 })}
                                    </div>
                                    <p className={`text-[9px] md:text-[10px] font-black uppercase ${isNext ? 'text-emerald-300' : 'text-gray-600'}`}>
                                        {prayer.name}
                                    </p>
                                    <p className={`text-xs md:text-sm font-black tabular-nums tracking-tight ${isNext ? 'text-white' : 'text-gray-300'}`}>
                                        {to12h(prayerTimes[prayer.id])}
                                    </p>
                                    {isNext && <div className="w-1 h-1 bg-emerald-400 rounded-full animate-ping"></div>}
                                </div>
                            );
                        })}
                    </div>

                    {currentPrayer && (
                    <div className="relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-emerald-500/30 bg-gradient-to-br from-emerald-500/15 via-[#0f172a]/90 to-teal-500/10 p-5 md:p-8 shadow-2xl shadow-emerald-900/40 animate-in fade-in slide-in-from-bottom-8 duration-700">
                        <div className="absolute -top-16 -left-16 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>
                        <div className="absolute -bottom-20 -right-10 w-56 h-56 bg-teal-500/15 rounded-full blur-3xl pointer-events-none"></div>
                        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-l from-transparent via-emerald-400/70 to-transparent pointer-events-none"></div>

                        <div className="relative z-10">
                            <div className="flex items-center justify-between mb-5">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl md:rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-900/50">
                                        <AlarmClock size={20} />
                                    </div>
                                    <div>
                                        <p className="text-[9px] font-black text-emerald-400 uppercase mb-0.5">تتبّع صلواتك اليوم</p>
                                        <h3 className="text-base md:text-lg font-black text-white leading-tight">الصلاة الآن والقادمة</h3>
                                    </div>
                                </div>
                                <span className="hidden md:flex items-center gap-1.5 text-[9px] text-gray-500 font-bold bg-white/5 border border-white/10 px-2.5 py-1.5 rounded-full">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                    تحديث مباشر كل ثانية
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3 md:gap-5">
                                <div className="relative rounded-2xl md:rounded-3xl bg-black/30 border border-emerald-500/30 p-4 md:p-6 text-center overflow-hidden">
                                    <div className="absolute inset-x-0 -top-10 h-24 bg-emerald-500/10 blur-2xl rounded-full pointer-events-none"></div>
                                    <div className="relative z-10">
                                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] md:text-[10px] font-black mb-3">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                                            {isPrayer(currentPrayer.name) ? 'الصلاة الآن' : 'الآن'}
                                        </div>
                                        <p className="font-black text-white text-2xl md:text-4xl mb-1">{currentPrayer.name}</p>
                                        <p className="text-emerald-300 font-black text-xl md:text-3xl tabular-nums tracking-tight">{to12h(currentPrayer.time)}</p>
                                    </div>
                                </div>

                                <div className="relative rounded-2xl md:rounded-3xl bg-black/30 border border-teal-500/20 p-4 md:p-6 text-center overflow-hidden">
                                    <div className="absolute inset-x-0 -top-10 h-24 bg-teal-500/10 blur-2xl rounded-full pointer-events-none"></div>
                                    <div className="relative z-10">
                                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/15 border border-teal-500/40 text-teal-300 text-[9px] md:text-[10px] font-black mb-3">
                                            <Clock size={10} />
                                            {isPrayer(nextPrayer.name) ? 'الصلاة القادمة' : 'القادمة'}
                                        </div>
                                        <p className="font-black text-white text-2xl md:text-4xl mb-1">{nextPrayer.name}</p>
                                        <p className="text-teal-300 font-black text-xl md:text-3xl tabular-nums tracking-tight">{to12h(nextPrayer.time)}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 md:mt-6">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] md:text-xs font-black text-gray-400">متبقي على {isPrayer(nextPrayer.name) ? `صلاة ${nextPrayer.name}` : nextPrayer.name}</span>
                                    <span className="flex items-center gap-1.5 text-emerald-400 font-black text-base md:text-xl tabular-nums">
                                        <span className="bg-emerald-500/15 border border-emerald-500/30 rounded-lg px-2 py-0.5 min-w-[2.2ch] text-center">{nextPrayer.remaining.h.padStart(2, '0')}</span>
                                        <span className="text-[9px] text-emerald-400/60">س</span>
                                        <span className="bg-emerald-500/15 border border-emerald-500/30 rounded-lg px-2 py-0.5 min-w-[2.2ch] text-center">{nextPrayer.remaining.m.padStart(2, '0')}</span>
                                        <span className="text-[9px] text-emerald-400/60">د</span>
                                    </span>
                                </div>
                                <div className="w-full h-2.5 md:h-3 bg-black/40 rounded-full overflow-hidden border border-white/5">
                                    <div className="h-full rounded-full bg-gradient-to-l from-emerald-400 via-emerald-500 to-teal-400 shadow-[0_0_12px_rgba(16,185,129,0.5)] transition-all duration-1000" style={{ width: `${Math.min(100, Math.max(0, 100 - nextPrayer.percent))}%` }}></div>
                                </div>
                                <div className="flex justify-between mt-1.5 text-[8px] md:text-[9px] font-bold text-gray-600">
                                    <span>{currentPrayer.name}</span>
                                    <span>{nextPrayer.name}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    )}
                    </>
                )}
            </div>
        </div>
    );
};

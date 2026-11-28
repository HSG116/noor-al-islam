
import { PrayerTimes } from '../types';

export const COUNTRY_METHODS: Record<string, { method: number; name: string; school?: number }> = {
    SA: { method: 4, name: 'أم القرى' },
    EG: { method: 5, name: 'المصرية العامة' },
    SY: { method: 3, name: 'رابطة العالم الإسلامي' },
    LB: { method: 3, name: 'رابطة العالم الإسلامي' },
    JO: { method: 3, name: 'رابطة العالم الإسلامي' },
    PS: { method: 3, name: 'رابطة العالم الإسلامي' },
    IQ: { method: 3, name: 'رابطة العالم الإسلامي' },
    AE: { method: 8, name: 'دبي - الخليج' },
    KW: { method: 9, name: 'الكويت' },
    QA: { method: 10, name: 'قطر' },
    BH: { method: 4, name: 'أم القرى' },
    OM: { method: 8, name: 'الخليج' },
    YE: { method: 3, name: 'رابطة العالم الإسلامي' },
    SD: { method: 5, name: 'المصرية العامة' },
    LY: { method: 5, name: 'المصرية العامة' },
    TN: { method: 3, name: 'رابطة العالم الإسلامي' },
    DZ: { method: 3, name: 'رابطة العالم الإسلامي' },
    MA: { method: 3, name: 'رابطة العالم الإسلامي' },
    MR: { method: 3, name: 'رابطة العالم الإسلامي' },
    TR: { method: 13, name: 'ديانيت التركية' },
    IR: { method: 7, name: 'طهران' },
    PK: { method: 1, name: 'كراتشي' },
    IN: { method: 1, name: 'كراتشي' },
    BD: { method: 1, name: 'كراتشي' },
    AF: { method: 1, name: 'كراتشي' },
    ID: { method: 3, name: 'رابطة العالم الإسلامي' },
    MY: { method: 3, name: 'رابطة العالم الإسلامي' },
    RU: { method: 14, name: 'روسيا' },
    CN: { method: 3, name: 'رابطة العالم الإسلامي' },
};

export const getMethodForCountry = (code: string) => COUNTRY_METHODS[code] || { method: 3, name: 'رابطة العالم الإسلامي' };

export const getLocalDate = (tz?: string | null): string => {
    if (!tz) return new Date().toISOString().split('T')[0];
    try {
        return new Date().toLocaleDateString('en-CA', { timeZone: tz });
    } catch {
        return new Date().toISOString().split('T')[0];
    }
};

export const getNowInTz = (tz?: string | null): { h: number; m: number } => {
    const fallback = () => {
        const d = new Date();
        return { h: d.getHours(), m: d.getMinutes() };
    };
    if (!tz) return fallback();
    try {
        const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
        const h = parseInt(parts.find(p => p.type === 'hour')?.value || '0', 10) % 24;
        const m = parseInt(parts.find(p => p.type === 'minute')?.value || '0', 10);
        return { h, m };
    } catch {
        return fallback();
    }
};

export interface PrayerTimesResult {
    timings: PrayerTimes;
    timezone: string | null;
}

export const fetchTimingsForDate = async (buildUrl: (date: string) => string): Promise<PrayerTimesResult | null> => {
    const fetchFor = async (date: string) => {
        try {
            const res = await fetch(buildUrl(date));
            if (!res.ok) return null;
            const json = await res.json();
            return json?.data || null;
        } catch {
            return null;
        }
    };

    const utcDate = getLocalDate();
    let data = await fetchFor(utcDate);
    if (!data?.timings) return null;

    const tz = data.meta?.timezone || null;
    const localDate = getLocalDate(tz);
    if (tz && localDate !== utcDate) {
        const fixed = await fetchFor(localDate);
        if (fixed?.timings) data = fixed;
    }

    return { timings: data.timings, timezone: data.meta?.timezone || tz };
};

export const prayerService = {
    async getPrayerTimes(city: string, country: string): Promise<PrayerTimesResult | null> {
        if (!city || !country) return null;

        const methodInfo = getMethodForCountry(country);
        return fetchTimingsForDate((date) => {
            let url = `https://api.aladhan.com/v1/timingsByCity/${date}?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${methodInfo.method}`;
            if (methodInfo.school) url += `&school=${methodInfo.school}`;
            return url;
        });
    },

    getNextPrayer(timings: PrayerTimes, timezone?: string | null): { name: string, arabicName: string, time: string, timeLeft: string } | null {
        const now = getNowInTz(timezone);
        const currentTime = now.h * 60 + now.m;

        const prayers = [
            { name: 'Fajr', ar: 'الفجر' },
            { name: 'Dhuhr', ar: 'الظهر' },
            { name: 'Asr', ar: 'العصر' },
            { name: 'Maghrib', ar: 'المغرب' },
            { name: 'Isha', ar: 'العشاء' }
        ];

        let nextPrayer = null;

        for (const p of prayers) {
            const timeStr = timings[p.name];
            const [hours, minutes] = timeStr.split(':').map(Number);
            const prayerTimeMinutes = hours * 60 + minutes;

            if (prayerTimeMinutes > currentTime) {
                nextPrayer = {
                    name: p.name,
                    arabicName: p.ar,
                    time: timeStr,
                    timeLeft: this.formatTimeLeft(prayerTimeMinutes - currentTime)
                };
                break;
            }
        }

        // If no prayer is left today, next is Fajr tomorrow
        if (!nextPrayer) {
             const fajrStr = timings['Fajr'];
             const [fHours, fMinutes] = fajrStr.split(':').map(Number);
             const fajrMinutes = fHours * 60 + fMinutes;
             const minutesUntilMidnight = (24 * 60) - currentTime;

             nextPrayer = {
                 name: 'Fajr',
                 arabicName: 'الفجر',
                 time: fajrStr,
                 timeLeft: this.formatTimeLeft(minutesUntilMidnight + fajrMinutes)
             };
        }

        return nextPrayer;
    },

    formatTimeLeft(minutes: number): string {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        if (h > 0) return `${h} ساعة و ${m} دقيقة`;
        return `${m} دقيقة`;
    },

    convertTo12Hour(time24: string): string {
        const [hours, minutes] = time24.split(':').map(Number);
        const suffix = hours >= 12 ? 'م' : 'ص';
        const hours12 = hours % 12 || 12;
        return `${hours12}:${minutes.toString().padStart(2, '0')} ${suffix}`;
    }
};

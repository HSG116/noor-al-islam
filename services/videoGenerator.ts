declare var AudioEncoder: any;
declare var AudioData: any;
declare var VideoEncoder: any;
declare var VideoFrame: any;
import * as Muxer from 'mp4-muxer';
import { getAyahAudio, getSurahTranslations, getSurahMeta, AyahAudio } from './quranVideoClient';
import { calcEndAyah, estimateAudioDuration, getBackgroundKeywords, SmartPassage, SmartReciter } from './reelsAiPicker';
import { searchMultipleBackgrounds, searchBackgroundVideos } from './reelsPexelsClient';

export interface GenerateOptions {
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  reciterEdition: string;
  backgroundVideoUrl: string;
  outroId?: string;
  fontSize?: number;
  fontColor?: string;
  showTranslation?: boolean;
  resolution?: string;
  fps?: number;
}

interface Segment {
  text: string;
  start: number;
  end: number;
  surahNameArabic: string;
  ayahNumber: number;
  isLastPartOfAyah: boolean;
  isFirstPartOfAyah: boolean;
  translation?: string;
  codeV2?: string;
  v2Page?: number;
}

function toEasternArabicNumeral(n: number): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(n).replace(/[0-9]/g, (c) => map[Number(c)]);
}

// Quranic waqf (pause) marks where the reciter naturally pauses
const WAQF_MARKS = /([\u06D6-\u06DC\u06DE\u06DF])/;

function splitAyahForDisplay(text: string): string[] {
  // For short ayahs (under ~60 chars), keep as one segment
  if (text.length <= 60) return [text];

  // Split at Quranic waqf (pause) marks — these are where the reciter naturally pauses
  const parts: string[] = [];
  let remaining = text;

  // Try splitting at waqf marks first
  while (remaining.length > 60) {
    // Find the best split point: a waqf mark near the middle
    let bestSplit = -1;
    for (let i = 30; i < Math.min(remaining.length - 10, 120); i++) {
      if (WAQF_MARKS.test(remaining[i])) {
        bestSplit = i + 1; // Include the waqf mark in the first part
        break;
      }
    }
    // If no waqf mark found, split at a space near ~50 chars
    if (bestSplit === -1) {
      for (let i = 50; i > 20; i--) {
        if (remaining[i] === ' ') {
          bestSplit = i;
          break;
        }
      }
    }
    if (bestSplit === -1) break; // Can't split further
    parts.push(remaining.slice(0, bestSplit).trim());
    remaining = remaining.slice(bestSplit).trim();
  }
  if (remaining.trim()) parts.push(remaining.trim());
  return parts.length > 0 ? parts : [text];
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) { current = w; continue; }
    if (current.length + w.length + 1 > maxChars) {
      lines.push(current);
      current = w;
    } else {
      current += ' ' + w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Rewrite a cdn.islamic.network audio URL to go through our local proxy
 * (/audio-proxy in dev via Vite, or /audio-proxy via Vercel rewrites in prod).
 */
function proxyAudioUrl(originalUrl: string): string {
  return originalUrl.replace(
    'https://cdn.islamic.network/quran/audio',
    '/audio-proxy'
  );
}

/**
 * Fetch a URL through a CORS proxy (for non-audio resources like Pexels videos).
 * Tries direct fetch first, then falls back to allorigins.
 */
async function fetchWithCorsProxy(targetUrl: string): Promise<Response> {
  // Try direct fetch first (some CDNs like Pexels do support CORS)
  try {
    const res = await fetch(targetUrl, { mode: 'cors' });
    if (res.ok) return res;
  } catch { /* CORS blocked, try proxy */ }

  // Fallback: allorigins
  const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;
  const res = await fetch(proxyUrl);
  if (res.ok) return res;
  
  throw new Error('فشل تحميل الملف — جرب مرة ثانية');
}

export async function generateReelClientSide(
  opts: GenerateOptions,
  onProgress: (p: number, msg: string) => void
): Promise<Blob> {
  onProgress(5, 'جلب الآيات والصوت...');

  const ayahAudios: AyahAudio[] = [];
  for (let i = opts.startAyah; i <= opts.endAyah; i++) {
    const a = await getAyahAudio(opts.surahNumber, i, opts.reciterEdition);
    ayahAudios.push(a);
    onProgress(5 + Math.round((10 * (i - opts.startAyah + 1)) / (opts.endAyah - opts.startAyah + 1)), 'جلب الآيات والصوت...');
  }

  // 1. Download & Decode Audios via local proxy (no CORS issues)
  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 44100 });
  const audioBuffers: AudioBuffer[] = [];
  
  for (let i = 0; i < ayahAudios.length; i++) {
    onProgress(15 + Math.round((10 * (i + 1)) / ayahAudios.length), `تحميل الصوت (${i + 1}/${ayahAudios.length})...`);
    const localUrl = proxyAudioUrl(ayahAudios[i].audioUrl);
    const res = await fetch(localUrl);
    if (!res.ok) throw new Error(`فشل تحميل الصوت: ${res.status}`);
    const arrayBuffer = await res.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    audioBuffers.push(audioBuffer);
  }

  // Concatenate Audio Buffers
  let totalLength = 0;
  audioBuffers.forEach(ab => totalLength += ab.length);
  const mergedAudio = audioCtx.createBuffer(
    audioBuffers[0].numberOfChannels,
    totalLength,
    audioCtx.sampleRate
  );
  for (let channel = 0; channel < mergedAudio.numberOfChannels; channel++) {
    const channelData = mergedAudio.getChannelData(channel);
    let offset = 0;
    for (let i = 0; i < audioBuffers.length; i++) {
      channelData.set(audioBuffers[i].getChannelData(channel), offset);
      offset += audioBuffers[i].length;
    }
  }

  // Fetch Surah Meta & Translations (1 single request to avoid 429 rate limit)
  onProgress(30, 'جلب بيانات السورة والترجمة...');
  const surahMeta = await getSurahMeta(opts.surahNumber);
  const translationMap = (opts.showTranslation !== false)
    ? await getSurahTranslations(opts.surahNumber)
    : {};

  // Build Segments
  const segments: Segment[] = [];
  let cursor = 0;

  for (let i = 0; i < ayahAudios.length; i++) {
    const durSecs = audioBuffers[i].duration;
    const parts = splitAyahForDisplay(ayahAudios[i].text);
    const ayahNum = ayahAudios[i].numberInSurah;
    const trans = translationMap[ayahNum];

    if (parts.length === 1) {
      segments.push({
        text: parts[0], start: cursor, end: cursor + durSecs,
        surahNameArabic: surahMeta.name, ayahNumber: ayahNum, isLastPartOfAyah: true, isFirstPartOfAyah: true,
        translation: trans
      });
    } else {
      const totalChars = parts.reduce((a, b) => a + b.length, 0);
      let partCursor = cursor;

      for (let j = 0; j < parts.length; j++) {
        const share = parts[j].length / totalChars;
        const partDur = j === parts.length - 1 ? (cursor + durSecs - partCursor) : durSecs * share;

        segments.push({
          text: parts[j], start: partCursor, end: partCursor + partDur,
          surahNameArabic: surahMeta.name, ayahNumber: ayahNum, isLastPartOfAyah: j === parts.length - 1, isFirstPartOfAyah: j === 0,
          translation: trans
        });
        partCursor += partDur;
      }
    }
    cursor += durSecs;
  }

  // Load Uthmanic font for Quranic text
  onProgress(35, 'تهيئة الخط العثماني والتصميم...');
  try {
    if (!document.fonts.check('12px Uthmanic')) {
      const font = new FontFace('Uthmanic', 'url(/fonts/Uthmanic.otf)');
      await font.load();
      document.fonts.add(font);
    }
  } catch (e) {
    console.warn('Could not load Uthmanic font', e);
  }

  // Fetch Per-Ayah Background Videos (Multi-clip nature scenes per ayah)
  onProgress(38, 'تحميل خلفيات الطبيعة لكل آية...');
  const segmentQueries = segments.map(s => getBackgroundKeywords(s.text));
  let pexelsResults = await searchMultipleBackgrounds(segmentQueries);
  if (!pexelsResults || pexelsResults.length === 0) {
    pexelsResults = [{ videoFile: opts.backgroundVideoUrl } as any];
  }

  // Download & prepare video elements for each segment
  const bgVidElements: HTMLVideoElement[] = [];
  for (let idx = 0; idx < segments.length; idx++) {
    onProgress(38 + Math.round((7 * (idx + 1)) / segments.length), `تجهيز فيديو الآية ${idx + 1}...`);
    const targetBgUrl = (pexelsResults[idx] && pexelsResults[idx].videoFile) || opts.backgroundVideoUrl;

    try {
      const v = document.createElement('video');
      v.crossOrigin = 'anonymous';
      v.loop = true;
      v.muted = true;

      const bgRes = await fetchWithCorsProxy(targetBgUrl);
      const bgBlob = await bgRes.blob();
      v.src = URL.createObjectURL(bgBlob);

      await new Promise<void>((resolve) => {
        v.oncanplay = () => resolve();
        v.onerror = () => resolve();
        v.load();
      });
      // Do NOT play the video — we manually seek it to match the MP4 currentTime.
      // This keeps the background perfectly in sync with the audio, no matter
      // how slow (or fast) the render loop is running.
      bgVidElements.push(v);
    } catch {
      bgVidElements.push(bgVidElements[bgVidElements.length - 1] || bgVidElements[0]);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
  if (!ctx) throw new Error('لا يمكن إنشاء Canvas');

  // Load watermark logo
  const logoImg = new Image();
  logoImg.src = '/logo/image.webp';
  await new Promise(r => { logoImg.onload = r; logoImg.onerror = r; });

  const fps = 30;
  let muxer = new Muxer.Muxer({
    target: new Muxer.ArrayBufferTarget(),
    video: {
      codec: 'avc',
      width: 1080,
      height: 1920,
    },
    audio: {
      codec: 'aac',
      sampleRate: audioCtx.sampleRate,
      numberOfChannels: mergedAudio.numberOfChannels,
    },
    fastStart: 'in-memory',
  });

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta as any),
    error: (e) => console.error('Video encoder error:', e),
  });
  
  videoEncoder.configure({
    codec: 'avc1.640028',
    width: 1080,
    height: 1920,
    bitrate: 4_000_000,
    framerate: fps,
    hardwareAcceleration: 'prefer-hardware'
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta as any),
    error: (e) => console.error('Audio encoder error:', e),
  });

  audioEncoder.configure({
    codec: 'mp4a.40.2',
    sampleRate: audioCtx.sampleRate,
    numberOfChannels: mergedAudio.numberOfChannels,
    bitrate: 192_000,
  });

  onProgress(45, 'تشفير الصوت (Audio Encoding)...');
  // Encode Audio fully
  const audioData = mergedAudio.getChannelData(0); // Assuming mono/stereo mix is ok, actually AudioData requires planar data
  const sampleRate = audioCtx.sampleRate;
  const channels = mergedAudio.numberOfChannels;
  const framesPerChunk = 1024 * 4; // Arbitrary chunk size
  
  for (let i = 0; i < audioData.length; i += framesPerChunk) {
    const end = Math.min(i + framesPerChunk, audioData.length);
    const frameCount = end - i;
    const planarData = new Float32Array(frameCount * channels);
    for (let c = 0; c < channels; c++) {
      const chData = mergedAudio.getChannelData(c);
      planarData.set(chData.subarray(i, end), c * frameCount);
    }
    
    const ad = new AudioData({
      format: 'f32-planar',
      sampleRate,
      numberOfFrames: frameCount,
      numberOfChannels: channels,
      timestamp: (i / sampleRate) * 1_000_000,
      data: planarData,
    });
    audioEncoder.encode(ad);
    ad.close();
  }
  await audioEncoder.flush();
  audioEncoder.close();

  onProgress(50, 'تسجيل وتركيب الفيديو (الرجاء عدم إغلاق هذه الصفحة)...');
  
  // Rendering loop
  const totalDurationSecs = mergedAudio.duration;
  let frameCount = 0;
  const totalFrames = Math.ceil(totalDurationSecs * fps);

  // Offscreen canvas for text caching to dramatically improve performance
  const textOffscreen = document.createElement('canvas');
  textOffscreen.width = 1080;
  textOffscreen.height = 1920;
  const tctx = textOffscreen.getContext('2d');
  let currentRenderedSegment = -1;

  // ─── CONTROLLED RENDER LOOP ───
  // We use a while-loop instead of requestAnimationFrame to ensure frames are
  // generated sequentially with correct timestamps. requestAnimationFrame would
  // fire at 60fps+ browser rate, making frameCount race ahead of the audio timeline.
  
  onProgress(50, 'تسجيل وتركيب الفيديو (الرجاء عدم إغلاق هذه الصفحة)...');

  while (frameCount < totalFrames) {
    const currentTime = frameCount / fps;
    if (currentTime >= totalDurationSecs) break;

    // Back-pressure: wait for encoder to catch up before sending more frames
    while (videoEncoder.encodeQueueSize > 10) {
      await new Promise(r => setTimeout(r, 1));
    }

    if (frameCount % 30 === 0) {
      onProgress(50 + Math.round((50 * frameCount) / totalFrames), `جاري التركيب والتصدير... (${Math.round(currentTime)}/${Math.round(totalDurationSecs)} ثانية)`);
      // Yield to the browser every second of video to keep UI responsive
      await new Promise(r => setTimeout(r, 0));
    }

    // Find current segment index and its active background video
    const segIndex = segments.findIndex(s => currentTime >= s.start && currentTime <= s.end);
    const activeSegIndex = segIndex >= 0 ? segIndex : 0;
    const seg = segments[activeSegIndex];

    // Smooth Crossfade Transition Logic (0.7 seconds)
    const transitionDuration = 0.7;
    const timeInSeg = currentTime - seg.start;
    
    let prevBgVid: HTMLVideoElement | null = null;
    let crossfadeOpacity = 1;

    if (timeInSeg < transitionDuration && activeSegIndex > 0) {
      prevBgVid = bgVidElements[activeSegIndex - 1];
      const t = timeInSeg / transitionDuration;
      crossfadeOpacity = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    }

    ctx!.globalAlpha = 1;
    
    // Draw Previous Background Video if transitioning
    if (prevBgVid && prevBgVid.videoWidth) {
      const canvasAspect = 1080 / 1920;
      const vidAspect = prevBgVid.videoWidth / prevBgVid.videoHeight;
      let drawW = 1080; let drawH = 1920; let drawX = 0; let drawY = 0;
      if (vidAspect > canvasAspect) {
        drawW = 1920 * vidAspect; drawX = (1080 - drawW) / 2;
      } else {
        drawH = 1080 / vidAspect; drawY = (1920 - drawH) / 2;
      }
      ctx!.drawImage(prevBgVid, drawX, drawY, drawW, drawH);
    } else {
      ctx!.fillStyle = '#000';
      ctx!.fillRect(0, 0, 1080, 1920);
    }

    // Draw Current Background Video (manually seeked to match the exact MP4 time)
    const currentBgVid = bgVidElements[activeSegIndex] || bgVidElements[0];
    if (currentBgVid && currentBgVid.videoWidth) {
      // EXACT SYNC: force the DOM video to the exact MP4 playback time.
      // Prevents the background from running fast/slow when rendering is slow.
      if (isFinite(currentBgVid.duration) && currentBgVid.duration > 0) {
        currentBgVid.currentTime = (currentTime % currentBgVid.duration);
      }
      const canvasAspect = 1080 / 1920;
      const vidAspect = currentBgVid.videoWidth / currentBgVid.videoHeight;
      let drawW = 1080; let drawH = 1920; let drawX = 0; let drawY = 0;
      if (vidAspect > canvasAspect) {
        drawW = 1920 * vidAspect; drawX = (1080 - drawW) / 2;
      } else {
        drawH = 1080 / vidAspect; drawY = (1920 - drawH) / 2;
      }
      
      if (prevBgVid) ctx!.globalAlpha = crossfadeOpacity;
      ctx!.drawImage(currentBgVid, drawX, drawY, drawW, drawH);
      ctx!.globalAlpha = 1;
    }

    // Draw Text Cache (Only update offscreen canvas when segment changes)
    if (currentRenderedSegment !== activeSegIndex && seg) {
      currentRenderedSegment = activeSegIndex;
      tctx!.clearRect(0, 0, 1080, 1920);

      // Cinematic dark overlay (stronger for better readability)
      tctx!.fillStyle = 'rgba(0, 0, 0, 0.55)';
      tctx!.fillRect(0, 0, 1080, 1920);

      const centerX = 540;
      let rawText = seg.text.trim();
      // Only show ornament on the LAST part of the ayah (end of ayah marker)
      const showOrnament = seg.isLastPartOfAyah;

      // Dynamic font size based on text length
      let arabicFs = 80;
      if (rawText.length <= 25) arabicFs = 90;
      else if (rawText.length <= 50) arabicFs = 78;
      else if (rawText.length <= 80) arabicFs = 65;
      else if (rawText.length <= 120) arabicFs = 55;
      else arabicFs = 46;

      tctx!.textAlign = 'center';
      tctx!.textBaseline = 'middle';
      tctx!.direction = 'rtl';

      // === AYAH TEXT (Uthmanic font, white, with glow + shadow) ===
      tctx!.font = `bold ${arabicFs}px Uthmanic, "Scheherazade New", Amiri, serif`;

      const words = rawText.split(/\s+/);
      const ayahLines: string[] = [];
      let curLine = '';
      for (const w of words) {
        const testLine = curLine ? `${curLine} ${w}` : w;
        if (tctx!.measureText(testLine).width > 920) {
          ayahLines.push(curLine);
          curLine = w;
        } else {
          curLine = testLine;
        }
      }
      if (curLine) ayahLines.push(curLine);

      const lineHeight = arabicFs * 1.5;
      // Ornament now sits inline beside the end of the ayah (no reserved space below)
      const ornamentExtraH = 0;
      const totalAyahH = ayahLines.length * lineHeight + ornamentExtraH;
      const ayahCenterY = 850;
      const ayahStartY = ayahCenterY - (totalAyahH / 2);

      // Glow pass
      ayahLines.forEach((line, idx) => {
        const y = ayahStartY + (idx * lineHeight);
        tctx!.shadowColor = 'rgba(255,255,255,0.15)';
        tctx!.shadowBlur = 25;
        tctx!.shadowOffsetY = 0;
        tctx!.fillStyle = 'rgba(255,255,255,0.3)';
        tctx!.fillText(line, centerX, y);
      });

      // Main text pass
      ayahLines.forEach((line, idx) => {
        const y = ayahStartY + (idx * lineHeight);
        tctx!.shadowColor = 'rgba(0,0,0,0.9)';
        tctx!.shadowBlur = 12;
        tctx!.shadowOffsetY = 3;
        tctx!.fillStyle = '#FFFFFF';
        tctx!.fillText(line, centerX, y);
      });
      tctx!.shadowBlur = 0;
      tctx!.shadowOffsetY = 0;

      // === ORNAMENT (۝ end-of-ayah mark placed BESIDE the ayah, not over it) ===
      if (showOrnament) {
        const ornFs = Math.round(arabicFs * 0.72);
        tctx!.font = `${ornFs}px Uthmanic, "Scheherazade New", Amiri, serif`;

        // Measure the last ayah line. The ayah is centered at centerX, so:
        //  - leftEnd  = end of reading  (LEFT side in RTL)  → marker belongs here
        //  - rightEnd = start of reading (RIGHT side)
        const lastLine = ayahLines[ayahLines.length - 1];
        const lastLineWidth = tctx!.measureText(lastLine).width;
        const HALF = lastLineWidth / 2;
        const leftEnd  = centerX - HALF;
        const rightEnd = centerX + HALF;

        // Clear breathing room so the ornament never touches the words.
        const gap = ornFs * 0.55;
        const ornHalf = ornFs * 0.5;

        // Prefer placing on the LEFT (mus'haf style, at the end of the ayah).
        // If the left side has no room (would cross the safe area), switch to the RIGHT.
        let side: 'left' | 'right' = 'left';
        if (leftEnd - gap - ornHalf < 40) side = 'right';

        const ornX = side === 'left'
          ? leftEnd - gap - ornHalf   // just past the end of the ayah
          : rightEnd + gap + ornHalf; // just after the start of the ayah

        const lastLineY = ayahStartY + ((ayahLines.length - 1) * lineHeight);
        const ornY = lastLineY + arabicFs * 0.1;

        // Decorative end-of-ayah mark (U+06DD) — strong glow for a premium look
        tctx!.shadowColor = 'rgba(0,0,0,0.85)';
        tctx!.shadowBlur = 14;
        tctx!.shadowOffsetY = 3;
        tctx!.fillStyle = '#FFFFFF';
        tctx!.fillText('\u06DD', ornX, ornY);
        tctx!.shadowBlur = 0;
        tctx!.shadowOffsetY = 0;

        // Verse number centered inside the ornament — same elegant Quranic font
        const numFs = Math.round(ornFs * 0.42);
        tctx!.font = `bold ${numFs}px Uthmanic, "Scheherazade New", Amiri, serif`;
        tctx!.fillStyle = '#FFFFFF';
        tctx!.fillText(toEasternArabicNumeral(seg.ayahNumber), ornX, ornY + 2);
      }

      // === ENGLISH TRANSLATION ===
      let nextY = ayahStartY + totalAyahH + 30;
      if (seg.translation && opts.showTranslation !== false) {
        const transFs = Math.round(arabicFs * 0.38);
        tctx!.font = `${transFs}px Inter, "Segoe UI", sans-serif`;
        tctx!.direction = 'ltr';
        const tLines = wrapText(seg.translation, 55);
        tctx!.shadowColor = 'rgba(0,0,0,0.8)';
        tctx!.shadowBlur = 6;
        tctx!.shadowOffsetY = 2;
        tctx!.fillStyle = 'rgba(230,230,230,0.9)';
        tLines.slice(0, 3).forEach((line, idx) => {
          tctx!.fillText(line, centerX, nextY + (idx * (transFs + 10)));
        });
        nextY += tLines.slice(0, 3).length * (transFs + 10) + 20;
        tctx!.shadowBlur = 0;
        tctx!.shadowOffsetY = 0;
        tctx!.direction = 'rtl';
      }

      // === SURAH INFO ===
      const surahFs = Math.round(arabicFs * 0.38);
      const cleanName = seg.surahNameArabic.replace(/^سُورَةُ\s*/, '').replace(/^سورة\s*/, '');
      const infoText = `${cleanName}  ·  الآية ${toEasternArabicNumeral(seg.ayahNumber)}`;
      const infoY = Math.max(nextY + 15, ayahStartY + totalAyahH + 100);

      tctx!.font = `bold ${surahFs}px Cairo, "Noto Kufi Arabic", Amiri, sans-serif`;
      tctx!.shadowColor = 'rgba(0,0,0,0.7)';
      tctx!.shadowBlur = 8;
      tctx!.shadowOffsetY = 2;
      tctx!.fillStyle = 'rgba(224,255,224,0.85)';
      tctx!.fillText(infoText, centerX, infoY);
      tctx!.shadowBlur = 0;
      tctx!.shadowOffsetY = 0;

      // Watermark
      tctx!.shadowColor = 'rgba(0,0,0,0.6)';
      tctx!.shadowBlur = 8;
      tctx!.shadowOffsetY = 2;
      tctx!.globalAlpha = 0.9;
      if (logoImg.width > 0) {
        tctx!.drawImage(logoImg, 1080 - 60 - 40, 40, 60, 60);
      }
      tctx!.font = 'bold 24px Arial';
      tctx!.fillStyle = 'white';
      tctx!.textAlign = 'right';
      tctx!.textBaseline = 'middle';
      tctx!.fillText('موقع نور الاسلام', 1080 - 110, 70);
      tctx!.globalAlpha = 1;
    }

    // Animate the text layer: fade in at the very start of the video and at
    // every segment change (smooth, calm — no bounce).
    const TEXT_FADE = 0.55;
    let textAlpha = 1;
    if (timeInSeg < TEXT_FADE) {
      textAlpha = timeInSeg / TEXT_FADE; // fade in for each new ayah segment
    }
    if (activeSegIndex === 0 && currentTime < TEXT_FADE) {
      textAlpha = Math.min(textAlpha, currentTime / TEXT_FADE); // video start fade
    }
    ctx!.globalAlpha = Math.max(0, Math.min(1, textAlpha));

    // Draw the cached text layer over the background
    ctx!.drawImage(textOffscreen, 0, 0);
    ctx!.globalAlpha = 1;

    // Create VideoFrame and encode
    const frame = new VideoFrame(canvas, { 
      timestamp: (frameCount / fps) * 1_000_000,
      duration: (1 / fps) * 1_000_000
    });
    videoEncoder.encode(frame, { keyFrame: frameCount % 60 === 0 });
    frame.close();

    frameCount++;
  }

  // Flush remaining frames
  bgVidElements.forEach(v => v.pause());
  await videoEncoder.flush();
  videoEncoder.close();

  onProgress(99, 'إنهاء الملف وإعداده للتحميل...');
  muxer.finalize();
  return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}

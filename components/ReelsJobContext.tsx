import React, { createContext, useContext, useState, useEffect } from 'react';

export interface JobStatusData {
  status: 'queued' | 'fetching' | 'rendering' | 'processing' | 'done' | 'error';
  progress?: number;
  message?: string;
  error?: string;
  outputs?: any[];
  caption?: { title: string; description: string; hashtags: string };
  ready?: boolean;
}

interface ReelsJobContextProps {
  jobId: string | null;
  jobStatus: JobStatusData | null;
  resultUrl: string | null;
  genError: string | null;
  setJobId: (id: string | null) => void;
  clearJob: () => void;
  startClientJob: () => void;
  updateClientProgress: (progress: number, message: string) => void;
  finishClientJob: (blobUrl: string, caption?: any) => void;
  setClientError: (error: string) => void;
}

const ReelsJobContext = createContext<ReelsJobContextProps | undefined>(undefined);

export const ReelsJobProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [jobId, setJobIdState] = useState<string | null>(() => {
    const saved = localStorage.getItem('active_reels_job_id');
    return saved && saved !== 'client-job' ? saved : null;
  });
  const [jobStatus, setJobStatus] = useState<JobStatusData | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [genError, setGenError] = useState<string | null>(null);

  const setJobId = (id: string | null) => {
    setJobIdState(id);
    if (id) {
      localStorage.setItem('active_reels_job_id', id);
      setJobStatus({ status: 'queued', progress: 2, message: 'جاري بدء المعالجة...' });
    } else {
      localStorage.removeItem('active_reels_job_id');
      setJobStatus(null);
    }
    setResultUrl(null);
    setGenError(null);
  };

  const clearJob = () => {
    setJobId(null);
  };

  // Poll backend /api/reels/status/:jobId whenever we have a real server jobId
  useEffect(() => {
    if (!jobId || jobId === 'client-job') return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const poll = async () => {
      try {
        const res = await fetch(`/api/reels/status/${jobId}`);
        if (res.status === 404) {
          if (!cancelled) clearJob();
          return;
        }
        const data: JobStatusData = await res.json();
        if (cancelled) return;

        setJobStatus(data);

        if (data.status === 'done') {
          setResultUrl(`/reels-media/${jobId}.mp4`);
          return;
        }
        if (data.status === 'error') {
          setGenError(data.error || data.message || 'حدث خطأ أثناء إنشاء الفيديو');
          return;
        }
      } catch {
        // Keep polling on transient network hiccups
      }
      if (!cancelled) {
        timer = setTimeout(poll, 1200);
      }
    };

    poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [jobId]);

  const startClientJob = () => {
    setJobIdState('client-job');
    setJobStatus({ status: 'processing', progress: 0, message: 'بدء تهيئة المهمة...' });
    setResultUrl(null);
    setGenError(null);
  };

  const updateClientProgress = (progress: number, message: string) => {
    setJobStatus((prev) => (prev ? { ...prev, progress, message } : { status: 'processing', progress, message }));
  };

  const finishClientJob = (blobUrl: string, caption?: any) => {
    setJobStatus({ status: 'done', progress: 100, message: 'اكتمل الفيديو بنجاح!', caption });
    setResultUrl(blobUrl);
  };

  const setClientError = (error: string) => {
    setJobStatus({ status: 'error', progress: 0, message: 'حدث خطأ' });
    setGenError(error);
  };

  return (
    <ReelsJobContext.Provider
      value={{
        jobId,
        jobStatus,
        resultUrl,
        genError,
        setJobId,
        clearJob,
        startClientJob,
        updateClientProgress,
        finishClientJob,
        setClientError,
      }}
    >
      {children}
    </ReelsJobContext.Provider>
  );
};

export const useReelsJob = () => {
  const context = useContext(ReelsJobContext);
  if (context === undefined) {
    throw new Error('useReelsJob must be used within a ReelsJobProvider');
  }
  return context;
};

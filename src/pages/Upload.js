import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { UploadCloud, FileAudio, X, Loader2, Mic2, Sparkles, ListChecks, ShieldCheck } from 'lucide-react';
import { uploadCall } from '../services/api';
import { Button } from '../components/ui/button';
import { PageHeader, cx } from '../components/common';
import { formatFileSize } from '../lib/callUtils';

const MAX_BYTES = 100 * 1024 * 1024;
const ACCEPT = {
  'audio/mpeg': ['.mp3'],
  'audio/wav': ['.wav'],
  'audio/x-wav': ['.wav'],
  'audio/mp4': ['.m4a'],
  'audio/x-m4a': ['.m4a'],
  'audio/webm': ['.webm'],
  'audio/ogg': ['.ogg'],
  'video/mp4': ['.mp4'],
  'video/webm': ['.webm'],
};

const STEPS = [
  { icon: Mic2, title: 'Transcribe', text: 'Speech-to-text with speaker labels (Agent / Customer).' },
  { icon: Sparkles, title: 'Summarise', text: 'Purpose, key topics, action items and next steps.' },
  { icon: ListChecks, title: 'Score', text: 'Checked against quality criteria with reasons.' },
];

export default function Upload() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback((accepted, rejected) => {
    if (rejected?.length) {
      const code = rejected[0].errors?.[0]?.code;
      toast.error(code === 'file-too-large' ? 'That file is over 100 MB' : 'Please choose an audio or video file (mp3, wav, m4a, mp4, webm, ogg)');
      return;
    }
    if (accepted?.[0]) setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: ACCEPT,
    maxSize: MAX_BYTES,
    multiple: false,
    noClick: !!file,
    disabled: uploading,
  });

  const start = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    try {
      const data = await uploadCall(file, (p) => setProgress(p));
      toast.success('Uploaded — analysing now');
      navigate(`/call/${data.callId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Upload failed. Please try again.');
      setUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl animate-in fade-in duration-300">
      <PageHeader title="Upload a call" description="Add a sales or support recording. You'll be taken to the results as soon as it's uploaded." />

      <div
        {...getRootProps()}
        className={cx(
          'relative rounded-2xl border-2 border-dashed bg-white p-10 text-center transition-all',
          isDragActive ? 'scale-[1.01] border-indigo-400 bg-indigo-50/60' : file ? 'border-slate-200' : 'cursor-pointer border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30'
        )}
      >
        <input {...getInputProps()} />
        {!file ? (
          <>
            <div className={cx('mx-auto grid h-16 w-16 place-items-center rounded-2xl transition', isDragActive ? 'bg-indigo-600' : 'bg-indigo-50')}>
              <UploadCloud className={cx('h-8 w-8', isDragActive ? 'text-white' : 'text-indigo-600')} />
            </div>
            <p className="mt-5 text-base font-semibold text-slate-900">
              {isDragActive ? 'Drop it here' : 'Drag & drop your call recording'}
            </p>
            <p className="mt-1 text-sm text-slate-500">or <span className="font-medium text-indigo-600">browse your files</span></p>
            <p className="mt-4 text-xs text-slate-400">MP3, WAV, M4A, MP4, WEBM or OGG · up to 100 MB</p>
          </>
        ) : (
          <div className="mx-auto max-w-md text-left">
            <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-100">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-indigo-600">
                <FileAudio className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{file.name}</p>
                <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
              </div>
              {!uploading && (
                <button onClick={() => setFile(null)} className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-slate-700" aria-label="Remove file">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {uploading && (
              <div className="mt-5">
                <div className="mb-1.5 flex justify-between text-xs text-slate-500">
                  <span>{progress < 100 ? 'Uploading…' : 'Starting analysis…'}</span>
                  <span className="tabular-nums">{progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            <div className="mt-5 flex gap-2">
              <Button onClick={start} disabled={uploading} className="flex-1 bg-indigo-600 text-white hover:bg-indigo-700">
                {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                {uploading ? 'Uploading…' : 'Analyse call'}
              </Button>
              {!uploading && <Button variant="outline" onClick={open}>Change</Button>}
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <div key={title} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-50"><Icon className="h-4 w-4 text-indigo-600" /></span>
              <span className="text-xs font-semibold text-slate-400">STEP {i + 1}</span>
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
            <p className="mt-1 text-sm text-slate-500">{text}</p>
          </div>
        ))}
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5" />Your recordings are only visible to your account.
      </p>
    </div>
  );
}

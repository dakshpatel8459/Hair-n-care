import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload as UploadIcon,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  X,
  Sun,
  Focus,
  Image as ImageIcon,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { useToast } from '../hooks/useToast';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { analysisApi } from '../services/api';
import { getErrorMessage } from '../utils/formatters';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const PHOTO_TIPS = [
  { icon: Sun, label: 'Natural daylight' },
  { icon: Focus, label: 'Sharp, unblurred focus' },
  { icon: ImageIcon, label: 'No filters or edits' },
];

export default function Upload() {
  usePageMetadata(
    'Upload Hair Photo',
    'Upload a clear, naturally lit hair or scalp photograph with consent for HairVision AI analysis.'
  );

  const navigate = useNavigate();
  const { showToast } = useToast();

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      setDimensions('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    const img = new window.Image();
    img.onload = () => setDimensions(`${img.naturalWidth} × ${img.naturalHeight} px`);
    img.src = objectUrl;

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const validateAndSelectFile = (selected) => {
    setError('');
    if (!selected) {
      setFile(null);
      return;
    }

    if (!ACCEPTED_TYPES.includes(selected.type)) {
      setFile(null);
      setError('Please choose a JPG, PNG, or WEBP photograph.');
      return;
    }

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setFile(null);
      setError('Image size must be 5 MB or less.');
      return;
    }

    setFile(selected);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const droppedFile = event.dataTransfer?.files?.[0];
    if (droppedFile) {
      validateAndSelectFile(droppedFile);
    }
  };

  const handleUploadAndProceed = async (e) => {
    e.preventDefault();
    setError('');

    if (!file) {
      setError('Please select a hair or scalp photograph first.');
      return;
    }

    if (!consent) {
      setError('Explicit consent is required before uploading your photo.');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('consent', 'true');

      const uploaded = await analysisApi.upload(formData);
      showToast('Photo uploaded securely. Ready for AI analysis!', 'success');

      navigate('/analysis', {
        state: {
          imageUrl: uploaded.imageUrl,
          imagePublicId: uploaded.imagePublicId,
          fileName: file.name,
          consent: true,
        },
      });
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to upload image.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  const fileSizeMb = file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : '';

  return (
    <DashboardLayout
      title="Upload Hair or Scalp Photo"
      subtitle="Drag and drop or select a clear, well-lit photograph. JPG, PNG, and WEBP up to 5 MB."
    >
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap gap-2.5">
          {PHOTO_TIPS.map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 rounded-full border border-purple-100 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm"
            >
              <Icon className="h-3.5 w-3.5 text-purple-600" />
              <span>{label}</span>
            </span>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <form onSubmit={handleUploadAndProceed} className="space-y-6">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all duration-300 ${
                isDragging
                  ? 'scale-[1.01] border-purple-500 bg-purple-50/70 shadow-inner'
                  : 'border-slate-300 bg-slate-50/70 hover:border-purple-400 hover:bg-purple-50/30'
              }`}
            >
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 ${
                  isDragging
                    ? 'scale-110 bg-purple-600 text-white'
                    : 'bg-purple-100 text-purple-700'
                }`}
              >
                <UploadIcon className="h-6 w-6" />
              </div>
              <span className="mt-4 text-sm font-semibold text-slate-900">
                {file
                  ? file.name
                  : isDragging
                    ? 'Drop your photograph here'
                    : 'Drag & drop or click to select a photo'}
              </span>
              <span className="mt-1 text-xs text-slate-500">
                {file
                  ? `${fileSizeMb}${dimensions ? ` • ${dimensions}` : ''}`
                  : 'JPG, PNG, WEBP up to 5 MB'}
              </span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
                className="sr-only"
              />
            </label>

            {previewUrl && (
              <div className="animate-scale-in relative overflow-hidden rounded-2xl border border-purple-100 bg-slate-50 p-3">
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  title="Remove selected photo"
                  className="absolute right-5 top-5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-600 shadow-sm transition hover:bg-red-50 hover:text-red-600"
                >
                  <X className="h-4 w-4" />
                </button>
                <img
                  src={previewUrl}
                  alt="Selected hair photograph preview"
                  className="max-h-80 w-full rounded-xl object-contain"
                />
              </div>
            )}

            <label className="flex items-start gap-3 rounded-xl border border-purple-100 bg-purple-50/60 p-4 text-sm text-slate-700 transition hover:border-purple-200">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
              />
              <span>
                I give consent for HairVision AI to process this photograph with our on-device AI
                analyst to generate non-diagnostic visual observations. I understand this does not
                replace a medical or dermatological evaluation.
              </span>
            </label>

            {error && (
              <div className="animate-fade-in flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <div className="inline-flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 text-purple-600" />
                <span>Stored privately under your account</span>
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                <span>{uploading ? 'Uploading...' : 'Upload & Continue to AI Analysis'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

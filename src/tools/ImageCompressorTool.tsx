import { Download, Image as ImageIcon, Lock, Trash2, Unlock, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

type OutputFormat = 'image/webp' | 'image/jpeg' | 'image/png';
type CropPreset = 'full' | '1:1' | '16:9' | '4:3' | '9:16';

const FORMAT_OPTIONS: { value: OutputFormat; label: string; ext: string }[] = [
  { value: 'image/webp', label: 'WebP', ext: 'webp' },
  { value: 'image/jpeg', label: 'JPEG', ext: 'jpg' },
  { value: 'image/png', label: 'PNG', ext: 'png' },
];

const CROP_PRESETS: { value: CropPreset; label: string; ratio: number | null }[] = [
  { value: 'full', label: 'Full', ratio: null },
  { value: '1:1', label: '1:1', ratio: 1 },
  { value: '16:9', label: '16:9', ratio: 16 / 9 },
  { value: '4:3', label: '4:3', ratio: 4 / 3 },
  { value: '9:16', label: '9:16', ratio: 9 / 16 },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ImageCompressorTool() {
  const [format, setFormat] = useLocalStorage<OutputFormat>(
    'localtools:img:format',
    'image/webp',
  );
  const [quality, setQuality] = useLocalStorage<number>('localtools:img:quality', 82);
  const [cropPreset, setCropPreset] = useLocalStorage<CropPreset>('localtools:img:crop', 'full');
  const [lockAspect, setLockAspect] = useLocalStorage<boolean>('localtools:img:lock', true);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [targetWidth, setTargetWidth] = useState<number>(0);
  const [targetHeight, setTargetHeight] = useState<number>(0);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputSize, setOutputSize] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const getCropRect = useCallback(
    (img: HTMLImageElement, preset: CropPreset) => {
      const ratioDef = CROP_PRESETS.find((p) => p.value === preset)?.ratio ?? null;
      if (!ratioDef) {
        return { sx: 0, sy: 0, sw: img.naturalWidth, sh: img.naturalHeight };
      }
      const imgRatio = img.naturalWidth / img.naturalHeight;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (imgRatio > ratioDef) {
        sw = Math.round(img.naturalHeight * ratioDef);
      } else {
        sh = Math.round(img.naturalWidth / ratioDef);
      }
      const sx = Math.round((img.naturalWidth - sw) / 2);
      const sy = Math.round((img.naturalHeight - sh) / 2);
      return { sx, sy, sw, sh };
    },
    [],
  );

  const loadFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file (PNG, JPEG, WebP, GIF, etc.).');
        return;
      }
      setError(null);
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      const nextUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        setSourceFile(file);
        setSourceImg(img);
        setSourceUrl(nextUrl);
        const rect = getCropRect(img, cropPreset);
        setTargetWidth(rect.sw);
        setTargetHeight(rect.sh);
      };
      img.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        setError('Could not decode this image file.');
      };
      img.src = nextUrl;
    },
    [cropPreset, getCropRect, sourceUrl],
  );

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-sync dimensions when crop preset changes
  useEffect(() => {
    if (!sourceImg) return;
    const rect = getCropRect(sourceImg, cropPreset);
    setTargetWidth(rect.sw);
    setTargetHeight(rect.sh);
  }, [cropPreset, getCropRect, sourceImg]);

  // Render processed image onto canvas and create downloadable blob
  useEffect(() => {
    if (!sourceImg || !canvasRef.current || targetWidth <= 0 || targetHeight <= 0) return;

    const canvas = canvasRef.current;
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, targetWidth, targetHeight);
    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    }

    const { sx, sy, sw, sh } = getCropRect(sourceImg, cropPreset);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);

    let cancelled = false;
    const q = format === 'image/png' ? undefined : quality / 100;
    canvas.toBlob(
      (blob) => {
        if (cancelled || !blob) return;
        const url = URL.createObjectURL(blob);
        setOutputUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setOutputSize(blob.size);
      },
      format,
      q,
    );

    return () => {
      cancelled = true;
    };
  }, [cropPreset, format, getCropRect, quality, sourceImg, targetHeight, targetWidth]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadFile(file);
  };

  const handleWidthChange = (value: number) => {
    const clamped = Math.max(1, Math.min(8000, Math.round(value || 1)));
    setTargetWidth(clamped);
    if (lockAspect && sourceImg) {
      const { sw, sh } = getCropRect(sourceImg, cropPreset);
      setTargetHeight(Math.max(1, Math.round((clamped * sh) / sw)));
    }
  };

  const handleHeightChange = (value: number) => {
    const clamped = Math.max(1, Math.min(8000, Math.round(value || 1)));
    setTargetHeight(clamped);
    if (lockAspect && sourceImg) {
      const { sw, sh } = getCropRect(sourceImg, cropPreset);
      setTargetWidth(Math.max(1, Math.round((clamped * sw) / sh)));
    }
  };

  const applyScale = (factor: number) => {
    if (!sourceImg) return;
    const { sw, sh } = getCropRect(sourceImg, cropPreset);
    setTargetWidth(Math.max(1, Math.round(sw * factor)));
    setTargetHeight(Math.max(1, Math.round(sh * factor)));
  };

  const handleDownload = () => {
    if (!outputUrl || !sourceFile) return;
    const ext = FORMAT_OPTIONS.find((f) => f.value === format)?.ext ?? 'webp';
    const baseName = sourceFile.name.replace(/\.[^.]+$/, '');
    const link = document.createElement('a');
    link.href = outputUrl;
    link.download = `${baseName}-toolry.${ext}`;
    link.click();
  };

  const clearImage = () => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setSourceFile(null);
    setSourceImg(null);
    setSourceUrl(null);
    setOutputUrl(null);
    setOutputSize(0);
    setTargetWidth(0);
    setTargetHeight(0);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const savingsPct =
    sourceFile && outputSize > 0
      ? Math.round(((sourceFile.size - outputSize) / sourceFile.size) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {!sourceImg ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center transition ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10'
              : 'border-slate-300 bg-white hover:border-indigo-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:border-indigo-500/60'
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Upload className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Drop an image here, or click to browse
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Supports PNG, JPEG, WebP, GIF, BMP, and SVG. Processed 100% locally in your browser.
          </p>
          {error && <p className="mt-3 text-xs font-medium text-rose-500">{error}</p>}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Controls */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-5">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {sourceFile?.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Original: {sourceImg.naturalWidth} × {sourceImg.naturalHeight} px ·{' '}
                  {sourceFile ? formatBytes(sourceFile.size) : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={clearImage}
                title="Remove image"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-rose-500 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {/* Format */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Output Format
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {FORMAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFormat(opt.value)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      format === opt.value
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality */}
            {format !== 'image/png' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Quality</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100">{quality}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            )}

            {/* Crop Aspect */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Crop Ratio (centered)
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {CROP_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setCropPreset(preset.value)}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                      cropPreset === preset.value
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Resize */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Resize Dimensions (px)
                </label>
                <button
                  type="button"
                  onClick={() => setLockAspect((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {lockAspect ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                  {lockAspect ? 'Aspect locked' : 'Unlocked'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  max={8000}
                  value={targetWidth}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  aria-label="Width"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <input
                  type="number"
                  min={1}
                  max={8000}
                  value={targetHeight}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  aria-label="Height"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div className="flex gap-1.5">
                {[0.25, 0.5, 0.75, 1].map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => applyScale(scale)}
                    className="flex-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    {scale * 100}%
                  </button>
                ))}
              </div>
            </div>

            {/* Output Stats */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Output Size</div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formatBytes(outputSize)}
                </div>
              </div>
              <div
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  savingsPct >= 0
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {savingsPct >= 0 ? `-${savingsPct}% saved` : `+${Math.abs(savingsPct)}% larger`}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={!outputUrl}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Download Image
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ImageIcon className="h-4 w-4" />
                Replace
              </button>
            </div>
          </div>

          {/* Preview */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-7">
            <div className="mb-2 flex w-full items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Live Output Preview</span>
              <span className="font-mono">
                {targetWidth} × {targetHeight} px
              </span>
            </div>
            <div className="flex max-h-[420px] w-full items-center justify-center overflow-auto rounded-xl border border-slate-200 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#f8fafc_0%_50%)] bg-[length:16px_16px] p-3 dark:border-slate-800 dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)]">
              <canvas
                ref={canvasRef}
                className="max-h-[380px] max-w-full rounded-md object-contain shadow-sm"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


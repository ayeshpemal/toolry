import { Download, Link2, User, Wifi } from 'lucide-react';
import { useMemo } from 'react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  buildVCardPayload,
  buildWifiPayload,
  generateQrMatrix,
  qrToSvg,
  type ErrorCorrectionLevel,
  type VCardData,
} from '../utils/qrcode';

type QrMode = 'text' | 'wifi' | 'vcard';

const MODES: { id: QrMode; label: string; icon: typeof Link2 }[] = [
  { id: 'text', label: 'URL / Text', icon: Link2 },
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { id: 'vcard', label: 'vCard', icon: User },
];

const INITIAL_VCARD: VCardData = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  org: 'Analytical Engine Lab',
  title: 'Engineer',
  phone: '+1 555 010 0199',
  email: 'ada@example.com',
  website: 'https://toolry.ayesha.live',
};

export function QrCodeTool() {
  const [mode, setMode] = useLocalStorage<QrMode>('localtools:qr:mode', 'text');
  const [textValue, setTextValue] = useLocalStorage<string>(
    'localtools:qr:text',
    'https://toolry.ayesha.live',
  );

  const [wifiSsid, setWifiSsid] = useLocalStorage<string>('localtools:qr:wifi-ssid', '');
  const [wifiPassword, setWifiPassword] = useLocalStorage<string>('localtools:qr:wifi-pass', '');
  const [wifiEnc, setWifiEnc] = useLocalStorage<'WPA' | 'WEP' | 'nopass'>(
    'localtools:qr:wifi-enc',
    'WPA',
  );
  const [wifiHidden, setWifiHidden] = useLocalStorage<boolean>('localtools:qr:wifi-hidden', false);

  const [vcard, setVcard] = useLocalStorage<VCardData>('localtools:qr:vcard', INITIAL_VCARD);

  const [ecLevel, setEcLevel] = useLocalStorage<ErrorCorrectionLevel>('localtools:qr:ec', 'M');
  const [fgColor, setFgColor] = useLocalStorage<string>('localtools:qr:fg', '#0f172a');
  const [bgColor, setBgColor] = useLocalStorage<string>('localtools:qr:bg', '#ffffff');
  const [size, setSize] = useLocalStorage<number>('localtools:qr:size', 512);
  const [margin, setMargin] = useLocalStorage<number>('localtools:qr:margin', 3);

  const payload = useMemo(() => {
    if (mode === 'wifi') {
      return buildWifiPayload(wifiSsid, wifiPassword, wifiEnc, wifiHidden);
    }
    if (mode === 'vcard') {
      return buildVCardPayload(vcard);
    }
    return textValue;
  }, [mode, textValue, vcard, wifiEnc, wifiHidden, wifiPassword, wifiSsid]);

  const qrResult = useMemo(() => {
    try {
      const matrix = generateQrMatrix(payload || ' ', ecLevel);
      const svg = qrToSvg(matrix, { fgColor, bgColor, margin, size });
      return { matrix, svg, error: null };
    } catch (err) {
      return {
        matrix: null,
        svg: '',
        error: err instanceof Error ? err.message : 'Failed to generate QR code.',
      };
    }
  }, [bgColor, ecLevel, fgColor, margin, payload, size]);

  const downloadSvg = () => {
    if (!qrResult.svg) return;
    const blob = new Blob([qrResult.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `toolry-qr-${mode}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadPng = () => {
    if (!qrResult.matrix) return;
    const { matrix } = qrResult;
    const totalModules = matrix.size + margin * 2;
    const scale = Math.max(1, Math.floor(size / totalModules));
    const canvasSize = totalModules * scale;

    const canvas = document.createElement('canvas');
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvasSize, canvasSize);
    ctx.fillStyle = fgColor;

    for (let r = 0; r < matrix.size; r++) {
      for (let c = 0; c < matrix.size; c++) {
        if (matrix.modules[r][c]) {
          ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
        }
      }
    }

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `toolry-qr-${mode}.png`;
    link.click();
  };

  const updateVCard = (field: keyof VCardData, value: string) => {
    setVcard((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Input & Style */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-7">
        {/* Mode Switcher */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
          {MODES.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  mode === m.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Mode Forms */}
        {mode === 'text' && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              URL or Text
            </label>
            <textarea
              rows={4}
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              placeholder="https://example.com or any text"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        )}

        {mode === 'wifi' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Network Name (SSID)
              </label>
              <input
                type="text"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                placeholder="MyHomeWiFi"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Encryption
              </label>
              <select
                value={wifiEnc}
                onChange={(e) => setWifiEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None (Open)</option>
              </select>
            </div>
            {wifiEnc !== 'nopass' && (
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Password
                </label>
                <input
                  type="text"
                  value={wifiPassword}
                  onChange={(e) => setWifiPassword(e.target.value)}
                  placeholder="Enter Wi-Fi password (stays local)"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            )}
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 sm:col-span-2">
              <input
                type="checkbox"
                checked={wifiHidden}
                onChange={(e) => setWifiHidden(e.target.checked)}
                className="accent-indigo-600"
              />
              Hidden network
            </label>
          </div>
        )}

        {mode === 'vcard' && (
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ['firstName', 'First Name'],
                ['lastName', 'Last Name'],
                ['org', 'Organization'],
                ['title', 'Job Title'],
                ['phone', 'Phone'],
                ['email', 'Email'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {label}
                </label>
                <input
                  type="text"
                  value={vcard[key]}
                  onChange={(e) => updateVCard(key, e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            ))}
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Website
              </label>
              <input
                type="url"
                value={vcard.website}
                onChange={(e) => updateVCard('website', e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {/* Style & Options */}
        <div className="grid gap-4 border-t border-slate-200 pt-4 dark:border-slate-800 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Error Correction
            </label>
            <div className="grid grid-cols-4 gap-1">
              {(['L', 'M', 'Q', 'H'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setEcLevel(lvl)}
                  className={`rounded-lg border py-1 text-xs font-semibold transition ${
                    ecLevel === lvl
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
              <input
                type="color"
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
                className="h-6 w-6 cursor-pointer border-0 bg-transparent"
              />
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                Foreground
              </span>
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-6 w-6 cursor-pointer border-0 bg-transparent"
              />
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                Background
              </span>
            </label>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Export Size</span>
              <span className="font-mono">{size} px</span>
            </div>
            <input
              type="range"
              min={256}
              max={1024}
              step={64}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Quiet Zone Margin</span>
              <span className="font-mono">{margin} modules</span>
            </div>
            <input
              type="range"
              min={1}
              max={8}
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>
        </div>

        {/* Raw Payload */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
          <code className="truncate font-mono text-[11px] text-slate-700 dark:text-slate-300">
            {payload || '(empty)'}
          </code>
          <CopyButton text={payload} label="Copy payload" />
        </div>
      </div>

      {/* Preview & Download */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-5">
        <div className="flex w-full items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Preview</span>
          {qrResult.matrix && (
            <span className="font-mono">
              V{qrResult.matrix.version} · {qrResult.matrix.size}×{qrResult.matrix.size}
            </span>
          )}
        </div>

        {qrResult.error ? (
          <div className="flex h-64 w-full items-center justify-center rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-xs text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
            {qrResult.error}
          </div>
        ) : (
          <div
            className="flex aspect-square w-full max-w-[300px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 p-2 shadow-sm dark:border-slate-700"
            style={{ backgroundColor: bgColor }}
            dangerouslySetInnerHTML={{
              __html: qrResult.svg.replace(
                `width="${size}" height="${size}"`,
                'width="100%" height="100%"',
              ),
            }}
          />
        )}

        <div className="flex w-full gap-2">
          <button
            type="button"
            onClick={downloadPng}
            disabled={!!qrResult.error}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Download PNG
          </button>
          <button
            type="button"
            onClick={downloadSvg}
            disabled={!!qrResult.error}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-4 w-4" />
            Download SVG
          </button>
        </div>
      </div>
    </div>
  );
}


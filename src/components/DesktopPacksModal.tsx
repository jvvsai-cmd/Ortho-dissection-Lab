import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import {
  CheckCircle2,
  Download,
  FolderOpen,
  HardDrive,
  Laptop,
  Upload,
  X,
} from 'lucide-react';
import { BLENDER_Z_ANATOMY_EXPORT_SCRIPT } from '../bodybook';

interface DesktopPacksModalProps {
  open: boolean;
  onClose: () => void;
  desktopFolderPath: string | null;
  localFolderCount: number;
  customOverlayName: string | null;
  onSelectDesktopFolder: () => void;
  onMountBrowserFolder: (files: FileList) => void;
  onClearLocalFolder: () => void;
  onUploadCustomGlb: (file: File) => void;
  onClearCustomGlb: () => void;
}

const COVERAGE_ROWS = [
  {
    region: 'Hip & Proximal Femur',
    pack: 'hip (58 meshes)',
    tissues: 'Femur, Pelvis, Labrum, Ilio/Ischio/Pubofemoral ligs, Gluteals, Short Ext. Rotators, Thigh',
    motion: 'OpenSim -15° to 90°',
    nv: 'Sciatic, Sup. Gluteal, MFCA, Femoral, LFCN',
  },
  {
    region: 'Forearm & Wrist',
    pack: 'forearm (66) / hand_wrist (110)',
    tissues: 'Radius, Ulna, Carpals, IOM, 30 Forearm Muscles (Brachioradialis, FCR, Supinator, PQ, ECRB, EDC)',
    motion: 'OpenSim -90° to 90°',
    nv: 'Radial Art., Superficial Radial N., PIN, Median N.',
  },
  {
    region: 'Elbow',
    pack: 'elbow (68 meshes)',
    tissues: 'Humerus, Radius, Ulna, UCL, RCL, Annular lig., Triceps, Biceps, Anconeus, ECU, Supinator',
    motion: 'OpenSim 0° to 135°',
    nv: 'PIN, Ulnar N. (Cubital Tunnel), Brachial Art.',
  },
  {
    region: 'Shoulder',
    pack: 'shoulder (88 meshes)',
    tissues: 'Scapula, Clavicle, Humerus, Labrum, SGHL/MGHL/IGHL, Deltoid, Pec Major, Rotator Cuff, Conjoint',
    motion: 'OpenSim 0° to 90°',
    nv: 'Axillary N., Cephalic Vein, Musculocutaneous N.',
  },
  {
    region: 'Knee',
    pack: 'knee (86 meshes)',
    tissues: 'Femur, Patella, Tibia, Fibula, ACL, PCL, Menisci, MCL, LCL, Retinacula, Quads, Hamstrings',
    motion: 'OpenSim -10° to 100°',
    nv: 'Common Peroneal N., Popliteal Art., Infrapatellar N.',
  },
  {
    region: 'Ankle & Foot',
    pack: 'ankle (110 meshes)',
    tissues: 'Tibia, Fibula, Talus, Calcaneus, Tarsals, Metatarsals, ATFL, CFL, AITFL/PITFL, Deltoid, Peroneals, FHL',
    motion: 'OpenSim -40° to 20°',
    nv: 'Sural N., Superficial Peroneal N., Post. Tibial, Dorsalis Pedis',
  },
  {
    region: 'Spine (Lumbar / Cervical)',
    pack: 'spine (40) / neck (70+)',
    tissues: 'L1–L5, Discs, ALL, PLL, Ligamenta Flava, Supraspinous, Multifidus, Longissimus, Iliocostalis',
    motion: 'OpenSim -15° to 50°',
    nv: 'Cauda Equina / L3–L5 Roots, Dorsal Rami',
  },
  {
    region: 'Hand',
    pack: 'hand (110) / hand_thumb',
    tissues: 'Carpals, Metacarpals, Phalanges, Flexor/Extensor Retinacula, Thenar, Hypothenar, Interossei',
    motion: 'OpenSim Grip & Opposition',
    nv: 'Median N. + Recurrent Motor Branch, Superficial Palmar Arch',
  },
];

export function DesktopPacksModal({
  open,
  onClose,
  desktopFolderPath,
  localFolderCount,
  customOverlayName,
  onSelectDesktopFolder,
  onMountBrowserFolder,
  onClearLocalFolder,
  onUploadCustomGlb,
  onClearCustomGlb,
}: DesktopPacksModalProps) {
  const dirInputRef = useRef<HTMLInputElement | null>(null);
  const glbInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const isElectron = Boolean(window.orthoDesktop?.isDesktop);

  const handleDownloadBlenderScript = async () => {
    if (window.orthoDesktop?.saveBlenderScript) {
      await window.orthoDesktop.saveBlenderScript(BLENDER_Z_ANATOMY_EXPORT_SCRIPT);
      return;
    }
    const blob = new Blob([BLENDER_Z_ANATOMY_EXPORT_SCRIPT], {
      type: 'text/x-python;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'export_z_anatomy_regions.py';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleFolderChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onMountBrowserFolder(e.target.files);
    }
    e.target.value = '';
  };

  const handleGlbChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadCustomGlb(file);
    e.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="desktop-packs-title"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="desktop-packs-title" className="text-base font-semibold text-slate-900">
              Local Desktop App, BodyBook10 Packs &amp; Z-Anatomy Overlay
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Powered by snorelion/BodyBook10-data (Z-Anatomy CC BY-SA 4.0 + OpenSim Rajagopal 2016)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Local Pack Streaming Card */}
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <HardDrive className="w-4 h-4 text-sky-600" />
                Local BodyBook10 Pack Streaming
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                All 14 regional Z-Anatomy packs (211 MB) are already bundled in this app. To stream
                updated or custom packs straight from your local disk without re-uploading, mount
                your local <code className="font-mono text-[11px] bg-slate-200 px-1 rounded">BodyBook10-data/packs</code> folder.
              </p>

              {isElectron ? (
                <div className="space-y-2">
                  <div className="text-xs text-slate-700 bg-white border border-slate-200 rounded px-2.5 py-1.5 font-mono truncate">
                    {desktopFolderPath ?? 'Using bundled public/bodybook10/packs'}
                  </div>
                  <button
                    type="button"
                    onClick={onSelectDesktopFolder}
                    className="px-3 py-1.5 rounded-md bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 flex items-center gap-1.5"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Choose Local Packs Folder (Desktop)
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    ref={dirInputRef}
                    type="file"
                    webkitdirectory=""
                    multiple
                    onChange={handleFolderChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => dirInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-md bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 flex items-center gap-1.5"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Mount Local Packs Folder
                    </button>
                    {localFolderCount > 0 && (
                      <button
                        type="button"
                        onClick={onClearLocalFolder}
                        className="px-2.5 py-1.5 rounded-md bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100"
                      >
                        Reset ({localFolderCount} files)
                      </button>
                    )}
                  </div>
                  <div className="p-2.5 rounded bg-white border border-slate-200 text-[11px] text-slate-600 space-y-1">
                    <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Laptop className="w-3.5 h-3.5 text-sky-600" />
                      Run as Standalone Local Desktop App (Electron)
                    </div>
                    <p>
                      After downloading this project locally, run:
                    </p>
                    <pre className="font-mono text-[10px] bg-slate-900 text-slate-100 rounded p-2 overflow-x-auto">
{`npm install
npm install -D electron
npm run desktop:dev`}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            {/* Z-Anatomy Blender Neurovascular Overlay Card */}
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Upload className="w-4 h-4 text-sky-600" />
                Full Z-Anatomy Neurovascular .GLB Overlay
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Every region includes calibrated 3D peripheral nerves and major arteries anchored to
                BodyBook10 landmarks. Need complete fine branches straight from Z-Anatomy&apos;s{' '}
                <code className="font-mono text-[11px] bg-slate-200 px-1 rounded">Startup.blend</code>?
                Export a regional <code className="font-mono text-[11px] bg-slate-200 px-1 rounded">.glb</code> with our Blender script and drop it here.
              </p>

              <input
                ref={glbInputRef}
                type="file"
                accept=".glb,.gltf"
                onChange={handleGlbChange}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => glbInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Load Regional .GLB Overlay
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBlenderScript}
                  className="px-3 py-1.5 rounded-md bg-white border border-slate-300 text-slate-800 text-xs font-medium hover:bg-slate-100 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Blender Script (.py)
                </button>
                {customOverlayName && (
                  <button
                    type="button"
                    onClick={onClearCustomGlb}
                    className="px-2.5 py-1.5 rounded-md bg-amber-50 border border-amber-300 text-amber-900 text-xs font-medium hover:bg-amber-100"
                  >
                    Remove: {customOverlayName}
                  </button>
                )}
              </div>

              <pre className="font-mono text-[10px] bg-slate-900 text-slate-100 rounded p-2 overflow-x-auto">
{`blender --background Startup.blend \\
  --python export_z_anatomy_regions.py -- \\
  --systems Nervous,Cardiovascular \\
  --regions hip,forearm,elbow,shoulder,knee,ankle,spine,hand`}
              </pre>
            </div>
          </div>

          {/* Transparent Regional Tissue Coverage Matrix */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Verified BodyBook10 Regional Anatomy Coverage
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-[11px] text-slate-600">
                    <th className="py-2 px-3 font-semibold">Region</th>
                    <th className="py-2 px-3 font-semibold">Pack</th>
                    <th className="py-2 px-3 font-semibold">Z-Anatomy Musculoskeletal Meshes</th>
                    <th className="py-2 px-3 font-semibold">OpenSim ROM</th>
                    <th className="py-2 px-3 font-semibold">Anchored Nerves &amp; Vessels</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {COVERAGE_ROWS.map((row) => (
                    <tr key={row.region} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                        {row.region}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-sky-700 whitespace-nowrap">
                        {row.pack}
                      </td>
                      <td className="py-2 px-3 text-slate-600">{row.tissues}</td>
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap tabular-nums">
                        {row.motion}
                      </td>
                      <td className="py-2 px-3 text-slate-600">{row.nv}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            Attribution: BodyBook10 (snorelion) · Z-Anatomy (CC BY-SA 4.0) · BodyParts3D · OpenSim Rajagopal 2016
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

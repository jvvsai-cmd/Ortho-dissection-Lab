import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { DissectionLabView } from './components/DissectionLabView';
import { TopBar } from './components/TopBar';
import { performanceTelemetry } from './bodybook/assetManifest';
import type { DissectionRegionId } from './dissection/types';
import type { AppSection } from './orthopedics/types';

const FractureStudioView = lazy(() =>
  import('./components/FractureStudioView').then((m) => ({ default: m.FractureStudioView })),
);
const ImplantCatalogView = lazy(() =>
  import('./components/ImplantCatalogView').then((m) => ({ default: m.ImplantCatalogView })),
);
const OperativeBookView = lazy(() =>
  import('./components/OperativeBookView').then((m) => ({ default: m.OperativeBookView })),
);

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('dissection');

  useEffect(() => {
    performanceTelemetry.markInitialLaunchReady();
  }, []);

  const [dissectionLink, setDissectionLink] = useState<{
    regionId: DissectionRegionId;
    approachId: string | null;
    stageIndex: number;
    seq: number;
  }>({
    regionId: 'hip',
    approachId: 'hp-app-hardinge',
    stageIndex: 0,
    seq: 0,
  });

  const [studioLink, setStudioLink] = useState<{
    regionId: DissectionRegionId;
    implantId: string | null;
    variantId: string | null;
    seq: number;
  }>({
    regionId: 'hip',
    implantId: null,
    variantId: null,
    seq: 0,
  });

  const dissectionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fractureStudioCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleMountImplantInStudio = (
    regionId: DissectionRegionId,
    implantId: string,
    variantId?: string,
  ) => {
    setStudioLink((prev) => ({
      regionId,
      implantId,
      variantId: variantId ?? null,
      seq: prev.seq + 1,
    }));
    setActiveSection('studio');
  };

  const handleExportPng = () => {
    if (activeSection === 'dissection') {
      const glCanvas = dissectionCanvasRef.current;
      if (!glCanvas) return;
      const link = document.createElement('a');
      link.download = 'orthoatlas-surgical-dissection.png';
      link.href = glCanvas.toDataURL('image/png');
      link.click();
      return;
    }

    if (activeSection === 'studio') {
      const glCanvas = fractureStudioCanvasRef.current;
      if (!glCanvas) return;
      const link = document.createElement('a');
      link.download = 'orthoatlas-fracture-studio.png';
      link.href = glCanvas.toDataURL('image/png');
      link.click();
    }
  };

  const lockDesktopViewport = activeSection === 'studio';

  return (
    <div
      className={`min-h-screen flex flex-col bg-slate-50 text-slate-900 overflow-x-clip ${
        lockDesktopViewport ? 'lg:h-screen lg:overflow-hidden' : ''
      }`}
    >
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onExportPng={handleExportPng}
        exportDisabled={activeSection === 'operative' || activeSection === 'catalog'}
      />

      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center bg-slate-50 text-xs font-semibold text-slate-500">
            Loading orthopaedic workspace module…
          </div>
        }
      >
        {activeSection === 'studio' && (
          <FractureStudioView
            initialRegionId={studioLink.regionId}
            initialImplantId={studioLink.implantId}
            initialVariantId={studioLink.variantId}
            navigationSeq={studioLink.seq}
            canvasRef={fractureStudioCanvasRef}
          />
        )}

        {activeSection === 'catalog' && (
          <ImplantCatalogView onMountInStudio={handleMountImplantInStudio} />
        )}

        {activeSection === 'dissection' && (
          <DissectionLabView
            initialRegionId={dissectionLink.regionId}
            initialApproachId={dissectionLink.approachId}
            initialStageIndex={dissectionLink.stageIndex}
            navigationSeq={dissectionLink.seq}
            onOpenOperativeBook={(regionId, approachId) => {
              setDissectionLink((prev) => ({
                regionId,
                approachId,
                stageIndex: 0,
                seq: prev.seq + 1,
              }));
              setActiveSection('operative');
            }}
            canvasRef={dissectionCanvasRef}
          />
        )}

        {activeSection === 'operative' && (
          <OperativeBookView
            initialRegionId={dissectionLink.regionId}
            initialApproachId={dissectionLink.approachId}
            onOpenIn3DDissection={(regionId, approachId, stageIndex = 0) => {
              setDissectionLink((prev) => ({
                regionId,
                approachId,
                stageIndex,
                seq: prev.seq + 1,
              }));
              setActiveSection('dissection');
            }}
          />
        )}
      </Suspense>
    </div>
  );
}

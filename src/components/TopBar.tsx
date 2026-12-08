import { Download } from 'lucide-react';
import type { AppSection } from '../orthopedics/types';

interface TopBarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  onExportPng: () => void;
  exportDisabled?: boolean;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'studio', label: 'Fracture Studio' },
  { id: 'skeleton', label: 'Full Skeleton' },
  { id: 'dissection', label: '3D Dissection' },
  { id: 'operative', label: 'Operative Book' },
  { id: 'reference', label: 'Angles & Lines' },
];

export function TopBar({
  activeSection,
  onSelectSection,
  onExportPng,
  exportDisabled = false,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 md:gap-8 px-4 md:px-6 h-14 bg-white border-b border-slate-200">
      {/* Zone 1: Single-element Brand Wordmark */}
      <button
        type="button"
        onClick={() => onSelectSection('studio')}
        className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 rounded"
      >
        OrthoAtlas
      </button>

      {/* Zone 2: Clean single-line navigation links */}
      <nav
        aria-label="Primary navigation"
        className="flex items-center gap-4 md:gap-6 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                isActive
                  ? 'text-sky-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-600"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onExportPng}
          disabled={exportDisabled}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Export View</span>
          <span className="sm:hidden">Export</span>
        </button>
      </div>
    </header>
  );
}

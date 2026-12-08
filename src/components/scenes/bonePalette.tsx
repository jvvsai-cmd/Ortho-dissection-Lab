import type { DisplayMode, RadiologicalMetric, RegionParams } from '../../orthopedics/types';

export interface SceneProps {
  params: RegionParams;
  mode: DisplayMode;
  visibleLines: Record<string, boolean>;
  showLabels: boolean;
  metrics: RadiologicalMetric[];
}

export interface BonePalette {
  boneFill: string;
  boneFillSecondary: string;
  cortexStroke: string;
  medullaryFill: string;
  cartilageStroke: string;
  labelText: string;
  labelHalo: string;
  fractureStroke: string;
  guideMuted: string;
}

export function getBonePalette(mode: DisplayMode): BonePalette {
  if (mode === 'xray') {
    return {
      boneFill: 'url(#xrayBoneGrad)',
      boneFillSecondary: 'rgba(203, 213, 225, 0.14)',
      cortexStroke: '#dce6f2',
      medullaryFill: 'rgba(15, 23, 42, 0.42)',
      cartilageStroke: 'rgba(148, 163, 184, 0.25)',
      labelText: '#cbd5e1',
      labelHalo: '#090e16',
      fractureStroke: '#f87171',
      guideMuted: 'rgba(148, 163, 184, 0.45)',
    };
  }
  return {
    boneFill: 'url(#clinicalBoneGrad)',
    boneFillSecondary: '#e8e2d5',
    cortexStroke: '#334155',
    medullaryFill: '#ded7c8',
    cartilageStroke: '#7dd3fc',
    labelText: '#334155',
    labelHalo: '#f8fafc',
    fractureStroke: '#dc2626',
    guideMuted: '#94a3b8',
  };
}

export function describeArcPath(
  cx: number,
  cy: number,
  radius: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const startRad = (startAngleDeg * Math.PI) / 180;
  const endRad = (endAngleDeg * Math.PI) / 180;
  const x1 = cx + radius * Math.cos(startRad);
  const y1 = cy + radius * Math.sin(startRad);
  const x2 = cx + radius * Math.cos(endRad);
  const y2 = cy + radius * Math.sin(endRad);
  const diff = (((endAngleDeg - startAngleDeg) % 360) + 360) % 360;
  const largeArc = diff > 180 ? 1 : 0;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export function SvgCallout({
  x,
  y,
  text,
  color,
  mode,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  mode: DisplayMode;
  anchor?: 'start' | 'middle' | 'end';
}) {
  const bg = mode === 'xray' ? 'rgba(9, 14, 22, 0.88)' : 'rgba(255, 255, 255, 0.94)';
  const width = Math.max(54, text.length * 6.8 + 16);
  const rectX = anchor === 'middle' ? x - width / 2 : anchor === 'start' ? x : x - width;
  const textX = rectX + width / 2;
  return (
    <g pointerEvents="none">
      <rect
        x={rectX}
        y={y - 11}
        width={width}
        height={22}
        rx={4}
        fill={bg}
        stroke={color}
        strokeWidth={1.25}
      />
      <text
        x={textX}
        y={y + 4}
        textAnchor="middle"
        fontSize={11}
        fontWeight={600}
        fontFamily="IBM Plex Mono, monospace"
        fill={mode === 'xray' ? '#f8fafc' : '#0f172a'}
      >
        {text}
      </text>
    </g>
  );
}

export function BoneLabel({
  x,
  y,
  text,
  mode,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  text: string;
  mode: DisplayMode;
  anchor?: 'start' | 'middle' | 'end';
}) {
  const p = getBonePalette(mode);
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={11}
      fontWeight={500}
      fontFamily="DM Sans, sans-serif"
      fill={p.labelText}
      stroke={p.labelHalo}
      strokeWidth={3}
      paintOrder="stroke"
      pointerEvents="none"
    >
      {text}
    </text>
  );
}

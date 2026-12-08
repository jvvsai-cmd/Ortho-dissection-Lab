import type {
  CanvasAnnotation,
  DisplayMode,
  Point2D,
} from '../orthopedics/types';
import { distanceMm, threePointAngleDeg } from '../orthopedics/geometry';

interface AnnotationLayerProps {
  annotations: CanvasAnnotation[];
  activeStrokePoints: Point2D[];
  activeRuler: { start: Point2D; end: Point2D } | null;
  pendingAnglePoints: Point2D[];
  hoverPoint: Point2D | null;
  activeColor: string;
  pxPerMm: number;
  mode: DisplayMode;
}

function pointsToSvgPath(points: Point2D[]): string {
  if (points.length === 0) return '';
  return points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
}

function AngleGraphic({
  a,
  vertex,
  b,
  color,
  mode,
}: {
  a: Point2D;
  vertex: Point2D;
  b: Point2D;
  color: string;
  mode: DisplayMode;
}) {
  const deg = threePointAngleDeg(a, vertex, b);
  const bg = mode === 'xray' ? 'rgba(9, 14, 22, 0.9)' : 'rgba(255, 255, 255, 0.94)';
  const textFill = mode === 'xray' ? '#f8fafc' : '#0f172a';

  // Position label slightly along angle bisector
  const v1x = a.x - vertex.x;
  const v1y = a.y - vertex.y;
  const v2x = b.x - vertex.x;
  const v2y = b.y - vertex.y;
  const m1 = Math.hypot(v1x, v1y) || 1;
  const m2 = Math.hypot(v2x, v2y) || 1;
  const bx = v1x / m1 + v2x / m2;
  const by = v1y / m1 + v2y / m2;
  const bm = Math.hypot(bx, by) || 1;
  const lx = vertex.x + (bx / bm) * 34;
  const ly = vertex.y + (by / bm) * 34;

  return (
    <g pointerEvents="none">
      <line x1={vertex.x} y1={vertex.y} x2={a.x} y2={a.y} stroke={color} strokeWidth={2.2} />
      <line x1={vertex.x} y1={vertex.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={2.2} />
      <circle cx={a.x} cy={a.y} r={3.5} fill={color} />
      <circle cx={vertex.x} cy={vertex.y} r={4.5} fill="#ffffff" stroke={color} strokeWidth={2} />
      <circle cx={b.x} cy={b.y} r={3.5} fill={color} />
      <rect x={lx - 26} y={ly - 10} width={52} height={20} rx={4} fill={bg} stroke={color} strokeWidth={1.2} />
      <text
        x={lx}
        y={ly + 4}
        textAnchor="middle"
        fontSize={11}
        fontWeight={600}
        fontFamily="IBM Plex Mono, monospace"
        fill={textFill}
      >
        {deg}°
      </text>
    </g>
  );
}

function RulerGraphic({
  start,
  end,
  color,
  pxPerMm,
  mode,
}: {
  start: Point2D;
  end: Point2D;
  color: string;
  pxPerMm: number;
  mode: DisplayMode;
}) {
  const mm = distanceMm(start, end, pxPerMm);
  const mx = (start.x + end.x) / 2;
  const my = (start.y + end.y) / 2 - 14;
  const bg = mode === 'xray' ? 'rgba(9, 14, 22, 0.9)' : 'rgba(255, 255, 255, 0.94)';
  const textFill = mode === 'xray' ? '#f8fafc' : '#0f172a';
  const label = `${mm} mm`;
  const width = Math.max(54, label.length * 7 + 12);

  return (
    <g pointerEvents="none">
      <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke={color} strokeWidth={2.2} />
      <circle cx={start.x} cy={start.y} r={3.5} fill={color} />
      <circle cx={end.x} cy={end.y} r={3.5} fill={color} />
      <rect
        x={mx - width / 2}
        y={my - 10}
        width={width}
        height={20}
        rx={4}
        fill={bg}
        stroke={color}
        strokeWidth={1.2}
      />
      <text
        x={mx}
        y={my + 4}
        textAnchor="middle"
        fontSize={11}
        fontWeight={600}
        fontFamily="IBM Plex Mono, monospace"
        fill={textFill}
      >
        {label}
      </text>
    </g>
  );
}

export function AnnotationLayer({
  annotations,
  activeStrokePoints,
  activeRuler,
  pendingAnglePoints,
  hoverPoint,
  activeColor,
  pxPerMm,
  mode,
}: AnnotationLayerProps) {
  return (
    <g data-testid="annotation-layer">
      {/* Committed annotations */}
      {annotations.map((item) => {
        if (item.type === 'draw') {
          return (
            <path
              key={item.id}
              d={pointsToSvgPath(item.points)}
              fill="none"
              stroke={item.color}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          );
        }
        if (item.type === 'ruler') {
          return (
            <RulerGraphic
              key={item.id}
              start={item.start}
              end={item.end}
              color={item.color}
              pxPerMm={pxPerMm}
              mode={mode}
            />
          );
        }
        return (
          <AngleGraphic
            key={item.id}
            a={item.a}
            vertex={item.vertex}
            b={item.b}
            color={item.color}
            mode={mode}
          />
        );
      })}

      {/* In-progress freehand stroke */}
      {activeStrokePoints.length > 1 && (
        <path
          d={pointsToSvgPath(activeStrokePoints)}
          fill="none"
          stroke={activeColor}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
      )}

      {/* In-progress ruler */}
      {activeRuler && (
        <RulerGraphic
          start={activeRuler.start}
          end={activeRuler.end}
          color={activeColor}
          pxPerMm={pxPerMm}
          mode={mode}
        />
      )}

      {/* In-progress 3-point angle protractor */}
      {pendingAnglePoints.length === 1 && (
        <g pointerEvents="none">
          <circle
            cx={pendingAnglePoints[0].x}
            cy={pendingAnglePoints[0].y}
            r={4}
            fill={activeColor}
          />
          {hoverPoint && (
            <line
              x1={pendingAnglePoints[0].x}
              y1={pendingAnglePoints[0].y}
              x2={hoverPoint.x}
              y2={hoverPoint.y}
              stroke={activeColor}
              strokeWidth={1.8}
              strokeDasharray="4 4"
            />
          )}
        </g>
      )}
      {pendingAnglePoints.length === 2 && hoverPoint && (
        <AngleGraphic
          a={pendingAnglePoints[0]}
          vertex={pendingAnglePoints[1]}
          b={hoverPoint}
          color={activeColor}
          mode={mode}
        />
      )}
      {pendingAnglePoints.length === 2 && !hoverPoint && (
        <g pointerEvents="none">
          <line
            x1={pendingAnglePoints[0].x}
            y1={pendingAnglePoints[0].y}
            x2={pendingAnglePoints[1].x}
            y2={pendingAnglePoints[1].y}
            stroke={activeColor}
            strokeWidth={2.2}
          />
          <circle cx={pendingAnglePoints[0].x} cy={pendingAnglePoints[0].y} r={3.5} fill={activeColor} />
          <circle cx={pendingAnglePoints[1].x} cy={pendingAnglePoints[1].y} r={4.5} fill="#ffffff" stroke={activeColor} strokeWidth={2} />
        </g>
      )}
    </g>
  );
}

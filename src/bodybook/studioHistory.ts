/**
 * Pure Immutable Undo / Redo History Ring Buffer for Fracture Studio.
 * Tracks fracture selection, reduction progress, per-fragment overrides,
 * placed implants, gizmo transforms, side mirroring, and screw edits.
 */

import type { PlacedImplantInstance } from './implantCatalog';
import type { FragmentTransformDelta } from './fractureMeshSplitter';

export interface FractureStudioSnapshot {
  activeFractureId: string | null;
  fractureReduction: number;
  fragmentOverrides: Record<string, Partial<FragmentTransformDelta>>;
  placedImplants: PlacedImplantInstance[];
  selectedImplantInstanceId: string | null;
}

export interface UndoRedoHistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  maxEntries: number;
}

export function cloneSnapshot<T>(snapshot: T): T {
  return JSON.parse(JSON.stringify(snapshot)) as T;
}

export function createUndoRedoHistory<T>(
  initial: T,
  maxEntries = 40,
): UndoRedoHistoryState<T> {
  return {
    past: [],
    present: cloneSnapshot(initial),
    future: [],
    maxEntries: Math.max(2, maxEntries),
  };
}

export function pushHistorySnapshot<T>(
  history: UndoRedoHistoryState<T>,
  nextPresent: T,
): UndoRedoHistoryState<T> {
  const prevSerialized = JSON.stringify(history.present);
  const nextSerialized = JSON.stringify(nextPresent);
  if (prevSerialized === nextSerialized) return history;

  const nextPast = [...history.past, cloneSnapshot(history.present)];
  const trimmedPast =
    nextPast.length > history.maxEntries
      ? nextPast.slice(nextPast.length - history.maxEntries)
      : nextPast;

  return {
    past: trimmedPast,
    present: cloneSnapshot(nextPresent),
    future: [],
    maxEntries: history.maxEntries,
  };
}

export function undoHistory<T>(history: UndoRedoHistoryState<T>): UndoRedoHistoryState<T> {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: cloneSnapshot(previous),
    future: [cloneSnapshot(history.present), ...history.future].slice(0, history.maxEntries),
    maxEntries: history.maxEntries,
  };
}

export function redoHistory<T>(history: UndoRedoHistoryState<T>): UndoRedoHistoryState<T> {
  if (history.future.length === 0) return history;
  const next = history.future[0];
  return {
    past: [...history.past, cloneSnapshot(history.present)].slice(-history.maxEntries),
    present: cloneSnapshot(next),
    future: history.future.slice(1),
    maxEntries: history.maxEntries,
  };
}

export function canUndo<T>(history: UndoRedoHistoryState<T>): boolean {
  return history.past.length > 0;
}

export function canRedo<T>(history: UndoRedoHistoryState<T>): boolean {
  return history.future.length > 0;
}

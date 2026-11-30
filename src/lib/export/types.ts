import type maplibregl from 'maplibre-gl';
import type { LabelPlacement } from '../../types';
import type { ExportSnapshot } from '../exportSnapshot';

export type RendererAssets = {
  clouds: HTMLImageElement[];
  markerImages: Map<string, HTMLImageElement>;
  vehicleImages: Map<string, HTMLImageElement>;
};

export type ExportRendererOptions = {
  snapshot: ExportSnapshot;
  onFrame: (currentFrame: number, totalFrames: number) => void;
  onStage?: (message: string, currentFrame: number, totalFrames: number) => void;
  signal: AbortSignal;
};

export type ExportMapSession = {
  map: maplibregl.Map;
  stage: HTMLDivElement;
};

export type CameraInstruction = {
  center: { lng: number; lat: number };
  zoom: number;
  bearing: number;
  pitch: number;
};

export type ScreenPoint = { x: number; y: number };

export type StopScreenPosition = {
  place: ExportSnapshot['places'][number];
  alongKm: number;
  screen: ScreenPoint;
  inFront: boolean;
  placement: LabelPlacement;
  progressRatio: number;
};

export const CINEMATIC_TAIL_SECONDS = 4;
export const LABEL_GAP = 20;

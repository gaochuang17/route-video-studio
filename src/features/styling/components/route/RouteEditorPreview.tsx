import type { ResolvedRouteAppearance } from '../../../../types';
import { RoutePreviewLane } from '../previews/RoutePreviewLane';

export function RouteEditorPreview({ theme }: { theme: ResolvedRouteAppearance }) {
  return <RoutePreviewLane theme={theme} showStartMarker />;
}

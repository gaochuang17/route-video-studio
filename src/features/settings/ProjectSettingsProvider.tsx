import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { loadStoredApiKeys, storeApiKeys } from '../../lib/apiKeys';
import {
  DEFAULT_BASEMAP_SOURCE,
  getApiKeyProvider,
} from '../../lib/basemaps';
import { DEFAULT_ASPECT_RATIO, DEFAULT_RESOLUTION_TIER } from '../../lib/outputFormats';
import { DEFAULT_ATMOSPHERE, DEFAULT_VIEW_MODE, QUICK_PRESET_OPTIONS } from '../../lib/videoStyles';
import { DEFAULT_CAMERA_MODE } from '../../lib/cameraModes';
import { DEFAULT_MARKER_STYLE } from '../../graphics/StopMarker';
import { DEFAULT_VEHICLE_ICON } from '../../graphics/VehicleMarker';
import type { QuickPreset } from '../../types';
import type { CameraZoomKeyframe } from '../../lib/timeline';
import type { BasemapApiKeyProvider } from '../../types';
import type {
  ProjectSettings,
  ProjectSettingsController,
} from './settingsTypes';

const ProjectSettingsContext = createContext<ProjectSettingsController | null>(
  null,
);

const INITIAL_SETTINGS: ProjectSettings = {
  output: {
    durationSeconds: 10,
    aspectRatio: DEFAULT_ASPECT_RATIO,
    resolutionTier: DEFAULT_RESOLUTION_TIER,
  },
  map: {
    basemapSource: DEFAULT_BASEMAP_SOURCE,
    apiKeys: loadStoredApiKeys(),
    atmosphere: DEFAULT_ATMOSPHERE,
    viewMode: DEFAULT_VIEW_MODE,
    cameraMode: DEFAULT_CAMERA_MODE,
    showBasemapLabels: true,
  },
  visual: {
    markerStyle: DEFAULT_MARKER_STYLE,
    labelAppearance: {},
    vehicleIcon: DEFAULT_VEHICLE_ICON,
    routeAppearance: {},
  routeShapeMode: 'navigation',
  routeSimplificationStrength: 'standard',
  },
  preview: {
    showClouds: false,
    showNearbyCities: false,
    smoothCameraElevation: false,
    dwellCameraMotion: false,
  },
  timeline: {
    timingMode: 'auto',
    legDurationOverrides: {},
    cameraZoomKeyframes: [],
  },
};

export function ProjectSettingsProvider({ children }: {
  children: ReactNode;
}) {
  const [settings, setSettings] = useState<ProjectSettings>(INITIAL_SETTINGS);

  const updateOutput = useCallback((patch: Partial<ProjectSettings['output']>) => {
    setSettings((current) => ({
      ...current,
      output: { ...current.output, ...patch },
    }));
  }, []);

  const updateMapSettings = useCallback(
    (patch: Partial<Omit<ProjectSettings['map'], 'apiKeys'>>) => {
      setSettings((current) => ({
        ...current,
        map: { ...current.map, ...patch },
      }));
    },
    [],
  );

  const updateVisualSettings = useCallback(
    (
      patch: Partial<
        Omit<ProjectSettings['visual'], 'labelAppearance' | 'routeAppearance'>
      >,
    ) => {
      setSettings((current) => ({
        ...current,
        visual: { ...current.visual, ...patch },
      }));
    },
    [],
  );

  const updatePreviewSettings = useCallback(
    (patch: Partial<ProjectSettings['preview']>) => {
      setSettings((current) => ({
        ...current,
        preview: { ...current.preview, ...patch },
      }));
    },
    [],
  );

  const updateCameraZoomKeyframes = useCallback(
    (cameraZoomKeyframes: CameraZoomKeyframe[]) => {
      setSettings((current) => ({
        ...current,
        timeline: {
          ...current.timeline,
          cameraZoomKeyframes,
        },
      }));
    },
    [],
  );

  const updateTimelineTiming = useCallback(
    (patch: Partial<Pick<
      ProjectSettings['timeline'],
      'timingMode' | 'legDurationOverrides'
    >>) => {
      setSettings((current) => ({
        ...current,
        timeline: {
          ...current.timeline,
          ...patch,
        },
      }));
    },
    [],
  );

  const updateLabelAppearance = useCallback(
    (patch: Partial<ProjectSettings['visual']['labelAppearance']>) => {
      setSettings((current) => ({
        ...current,
        visual: {
          ...current.visual,
          labelAppearance: Object.keys(patch).length > 0
            ? {
              ...current.visual.labelAppearance,
              ...patch,
            }
            : {},
        },
      }));
    },
    [],
  );

  const updateRouteAppearance = useCallback(
    (patch: ProjectSettings['visual']['routeAppearance']) => {
      setSettings((current) => ({
        ...current,
        visual: {
          ...current.visual,
          routeAppearance: Object.keys(patch).length > 0
            ? {
              planned: {
                ...current.visual.routeAppearance.planned,
                ...patch.planned,
              },
              traveled: {
                ...current.visual.routeAppearance.traveled,
                ...patch.traveled,
              },
              effects: {
                ...current.visual.routeAppearance.effects,
                ...patch.effects,
              },
            }
            : {},
        },
      }));
    },
    [],
  );

  const changeApiKey = useCallback(
    (provider: BasemapApiKeyProvider, value: string) => {
      const trimmed = value.trim();

      setSettings((current) => {
        const nextApiKeys = { ...current.map.apiKeys };

        if (trimmed) {
          nextApiKeys[provider] = trimmed;
        } else {
          delete nextApiKeys[provider];
        }

        const shouldResetBasemap =
          getApiKeyProvider(current.map.basemapSource) === provider && !trimmed;

        return {
          ...current,
          map: {
            ...current.map,
            apiKeys: nextApiKeys,
            basemapSource: shouldResetBasemap
              ? DEFAULT_BASEMAP_SOURCE
              : current.map.basemapSource,
          },
        };
      });
    },
    [],
  );

  const changeQuickPreset = useCallback((preset: QuickPreset) => {
    const option = QUICK_PRESET_OPTIONS.find((item) => item.id === preset);

    if (!option) {
      return;
    }

    setSettings((current) => ({
      ...current,
      map: {
        ...current.map,
        basemapSource: option.basemapSource,
        atmosphere: option.atmosphere,
        viewMode: option.viewMode,
      },
    }));
  }, []);

  useEffect(() => {
    storeApiKeys(settings.map.apiKeys);
  }, [settings.map.apiKeys]);

  const actions = useMemo(
    () => ({
      updateOutput,
      updateMapSettings,
      updateVisualSettings,
      updatePreviewSettings,
      updateCameraZoomKeyframes,
      updateTimelineTiming,
      updateLabelAppearance,
      updateRouteAppearance,
      changeApiKey,
      changeQuickPreset,
    }),
    [
      changeApiKey,
      changeQuickPreset,
      updateLabelAppearance,
      updateMapSettings,
      updateOutput,
      updatePreviewSettings,
      updateCameraZoomKeyframes,
      updateTimelineTiming,
      updateRouteAppearance,
      updateVisualSettings,
    ],
  );

  const value = useMemo(
    () => ({ ...settings, actions }),
    [actions, settings],
  );

  return (
    <ProjectSettingsContext.Provider value={value}>
      {children}
    </ProjectSettingsContext.Provider>
  );
}

export function useProjectSettings() {
  const controller = useContext(ProjectSettingsContext);

  if (!controller) {
    throw new Error('useProjectSettings 必须在 ProjectSettingsProvider 内使用。');
  }

  return controller;
}

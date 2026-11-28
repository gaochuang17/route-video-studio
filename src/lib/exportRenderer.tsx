import maplibregl from 'maplibre-gl';
import { easeOutCubic } from './animation';
import {
  buildSmoothedElevationProfile,
  sampleSmoothedElevation,
} from './followCamera';
import { createRouteSampler } from './geo';
import { resolveRouteAppearance } from './routeAppearance';
import { selectNearbyCities } from './nearbyCities';
import {
  createExportFileName,
  findSupportedExportCodec,
  getExportFrameCount,
} from './exportConfig';
import { getOutputSize } from './outputFormats';
import { resolveAtmosphere } from './export/atmosphere';
import {
  createExportCameraPath,
  getFollowCamera,
  getOverviewCamera,
  warmExportTiles,
} from './export/camera';
import { drawClouds } from './export/cloudCanvas';
import { loadExportAssets, createRendererAssets } from './export/assets';
import { createExportEncoder } from './export/encoder';
import { drawNearbyCities, drawRouteStatus } from './export/overlayCanvas';
import { drawRouteAndVehicle } from './export/routeCanvas';
import { createExportMap, sleep, waitForMapIdle } from './export/session';
import {
  createStopPositions,
  drawStopLabels,
  drawStopMarkers,
} from './export/stopCanvas';
import {
  CINEMATIC_TAIL_SECONDS,
  type ExportRendererOptions,
} from './export/types';
import {
  createItineraryTimeline,
  createTimelineStops,
  sampleItineraryTimeline,
  applyCameraMotion,
  createDwellCameraMotion,
  sampleCameraMotion,
  sampleCameraZoom,
} from './timeline';

async function exportRouteToVideo(
  options: ExportRendererOptions,
): Promise<{ blob: Blob; fileName: string }> {
  const { snapshot } = options;
  const settings = snapshot.settings;
  const outputSize = getOutputSize(
    settings.aspectRatio,
    settings.resolutionTier,
  );
  const totalDuration = snapshot.durationSeconds +
    (snapshot.cameraMode === 'cinematic' ? CINEMATIC_TAIL_SECONDS : 0);
  const totalFrames = getExportFrameCount(totalDuration, settings.fps);
  const canvas = document.createElement('canvas');
  canvas.width = outputSize.width;
  canvas.height = outputSize.height;
  const context = canvas.getContext('2d', { alpha: false });

  if (!context) {
    throw new Error('无法创建导出画布。');
  }

  options.onStage?.('正在创建离线渲染地图', 0, totalFrames);
  const session = await createExportMap(
    snapshot,
    outputSize.width,
    outputSize.height,
    options.signal,
  );
  const { map, stage } = session;
  const sampler = createRouteSampler(snapshot.routeLine);
  const itineraryTimeline = createItineraryTimeline({
    durationSeconds: snapshot.durationSeconds,
    totalDistanceKm: sampler.totalDistanceKm,
    stops: createTimelineStops(snapshot.routeLine, snapshot.places),
    timingMode: snapshot.timelineTiming.timingMode,
    legDurationOverrides: snapshot.timelineTiming.legDurationOverrides,
  });
  const nearbyCities = selectNearbyCities(snapshot.routeLine, snapshot.places);
  const visibleCities = snapshot.showNearbyCities ? nearbyCities : [];
  const assets = await createRendererAssets(snapshot);
  await document.fonts.ready;
  const routeTheme = resolveRouteAppearance(snapshot.routeAppearance);
  const atmosphere = resolveAtmosphere(snapshot.atmosphere);
  const codec = await findSupportedExportCodec(settings);

  if (!codec) {
    map.remove();
    stage.remove();
    throw new Error('当前浏览器没有可用的视频编码器。');
  }

  const pipeline = createExportEncoder(settings, codec, outputSize);

  try {
    await loadExportAssets(snapshot, routeTheme, assets);

    const overview = getOverviewCamera(
      map,
      snapshot,
      visibleCities,
      outputSize.width,
      outputSize.height,
    );
    const cameraPath = snapshot.cameraMode === 'overview'
      ? null
      : createExportCameraPath(
        map,
        sampler,
        overview,
        outputSize.width,
        outputSize.height,
      );

    await warmExportTiles({
      session,
      snapshot,
      overview,
      sampler,
      cameraPath,
      signal: options.signal,
      onStage: options.onStage,
      totalFrames,
    });

    // 平稳相机高度：瓦片加载完成后沿轨道采样 DEM 并平滑，供逐帧覆盖相机高度。
    if (
      snapshot.smoothCameraElevation &&
      cameraPath &&
      snapshot.viewMode !== 'flat'
    ) {
      const profile = buildSmoothedElevationProfile(map, cameraPath);
      if (profile) {
        cameraPath.elevationProfile = profile;
      }
    }

    for (let frameIndex = 0; frameIndex < totalFrames; frameIndex += 1) {
      if (options.signal.aborted) {
        throw new DOMException('导出已取消。', 'AbortError');
      }

      const encoderError = pipeline.getEncoderError();
      if (encoderError) {
        throw encoderError;
      }

      const virtualTime = frameIndex / settings.fps;
      const timelineSample = sampleItineraryTimeline(
        itineraryTimeline,
        Math.min(snapshot.durationSeconds, virtualTime),
      );
      const travelProgress = timelineSample.travelProgress;
      const traveledDistanceKm = sampler.totalDistanceKm * travelProgress;
      const cameraZoomOverride = sampleCameraZoom(
        snapshot.cameraZoomKeyframes,
        timelineSample.elapsedSeconds,
      );
      const cameraMotion = sampleCameraMotion(
        snapshot.cameraZoomKeyframes,
        timelineSample.elapsedSeconds,
      );
      const dwellCameraMotion = snapshot.dwellCameraMotion
        ? createDwellCameraMotion(itineraryTimeline, timelineSample.elapsedSeconds)
        : null;

      if (snapshot.cameraMode === 'overview') {
        map.jumpTo({
          ...applyCameraMotion(
            overview,
            {
              ...cameraMotion,
              zoom: cameraZoomOverride ?? cameraMotion?.zoom,
            },
            dwellCameraMotion,
          ),
        });
      } else {
        const followBase = getFollowCamera(
          cameraPath,
          traveledDistanceKm,
          snapshot.viewMode,
        );
        const follow = {
          ...applyCameraMotion(
            followBase,
            {
              ...cameraMotion,
              zoom: cameraZoomOverride ?? cameraMotion?.zoom,
            },
            dwellCameraMotion,
          ),
        };

        // 开关打开且剖面可用时冻结自动地形抬升；否则恢复默认跟随。
        const smoothElevation =
          snapshot.smoothCameraElevation && cameraPath
            ? sampleSmoothedElevation(cameraPath, traveledDistanceKm)
            : null;
        (map as unknown as { _elevationFreeze?: boolean })._elevationFreeze =
          smoothElevation !== null;
        if (smoothElevation !== null) {
          map.transform.elevation = smoothElevation;
        }

        if (
          snapshot.cameraMode === 'follow' ||
          virtualTime <= snapshot.durationSeconds
        ) {
          map.jumpTo(follow);
        } else {
          const tailRatio = easeOutCubic(
            Math.min(
              1,
              (virtualTime - snapshot.durationSeconds) /
                CINEMATIC_TAIL_SECONDS,
            ),
          );
          map.jumpTo({
            center: new maplibregl.LngLat(
              follow.center.lng +
                (overview.center.lng - follow.center.lng) * tailRatio,
              follow.center.lat +
                (overview.center.lat - follow.center.lat) * tailRatio,
            ),
            zoom: follow.zoom + (overview.zoom - follow.zoom) * tailRatio,
            bearing: follow.bearing,
            pitch: follow.pitch + (overview.pitch - follow.pitch) * tailRatio,
          });
        }
      }

      await waitForMapIdle(map, options.signal, 7000);

      context.fillStyle = '#101713';
      context.fillRect(0, 0, canvas.width, canvas.height);

      const mapCanvas = map.getCanvas();
      context.filter = atmosphere.map;
      context.drawImage(mapCanvas, 0, 0, canvas.width, canvas.height);
      context.filter = 'none';

      if (snapshot.showClouds) {
        drawClouds(
          context,
          assets.clouds,
          canvas.width,
          canvas.height,
          virtualTime,
          atmosphere,
        );
      }

      drawRouteAndVehicle(
        context,
        map,
        snapshot,
        assets,
        routeTheme,
        sampler,
        traveledDistanceKm,
        travelProgress,
        canvas.width,
        canvas.height,
      );

      const stopPositions = createStopPositions(
        map,
        snapshot,
        sampler,
        canvas.width,
        canvas.height,
      );
      drawStopMarkers(
        context,
        snapshot,
        assets,
        stopPositions,
        canvas.width,
      );
      drawStopLabels(
        context,
        snapshot,
        stopPositions,
        travelProgress,
        virtualTime,
        canvas.width,
      );

      if (snapshot.showNearbyCities) {
        drawNearbyCities(
          context,
          map,
          nearbyCities,
          canvas.width,
          canvas.height,
        );
      }

      drawRouteStatus(
        context,
        snapshot,
        traveledDistanceKm,
        canvas.width,
        canvas.height,
      );

      const frame = new VideoFrame(canvas, {
        timestamp: Math.round(frameIndex * 1_000_000 / settings.fps),
        duration: Math.round(1_000_000 / settings.fps),
      });
      pipeline.encoder.encode(frame, {
        keyFrame: frameIndex % settings.fps === 0,
      });
      frame.close();

      while (pipeline.encoder.encodeQueueSize > 5) {
        await sleep(8);
        const currentEncoderError = pipeline.getEncoderError();
        if (currentEncoderError) {
          throw currentEncoderError;
        }
        if (options.signal.aborted) {
          throw new DOMException('导出已取消。', 'AbortError');
        }
      }

      options.onFrame(frameIndex + 1, totalFrames);
    }

    await pipeline.encoder.flush();
    pipeline.finalize();
    return {
      blob: pipeline.getBlob(settings),
      fileName: createExportFileName(snapshot.projectName, settings),
    };
  } finally {
    try {
      pipeline.closeEncoder();
    } catch {
      // 关闭失败的编码器不能阻塞隐藏地图清理。
    }
    try {
      map.remove();
    } catch {
      // MapLibre 在 WebGL 上下文异常时可能清理失败，仍然移除舞台节点。
    }
    stage.remove();
  }
}

export { exportRouteToVideo };

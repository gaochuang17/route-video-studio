import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Download, Film, Loader2, X } from 'lucide-react';
import type {
  AspectRatio,
  BasemapApiKeys,
  BasemapSource,
  ResolutionTier,
} from '../../../types';
import { getApiKeyProvider } from '../../../lib/basemaps';
import type { ExportSettings } from '../../../lib/exportConfig';
import {
  EXPORT_FPS_OPTIONS,
  EXPORT_FORMAT_OPTIONS,
  EXPORT_QUALITY_OPTIONS,
  detectExportCapabilities,
  getExportEstimates,
  type ExportCapability,
} from '../../../lib/exportConfig';
import { formatOutputSize } from '../../../lib/outputFormats';
import { Button } from '../../../ui/Button';
import { IconButton } from '../../../ui/IconButton';
import type { ExportProgress } from '../useVideoExport';
import styles from './ExportDialog.module.css';

type ExportDialogProps = {
  open: boolean;
  routeReady: boolean;
  projectName: string;
  durationSeconds: number;
  cameraMode: 'overview' | 'follow' | 'cinematic';
  aspectRatio: AspectRatio;
  resolutionTier: ResolutionTier;
  basemapSource: BasemapSource;
  apiKeys: BasemapApiKeys;
  exportSettings: ExportSettings;
  progress: ExportProgress;
  onSettingsChange: (settings: ExportSettings) => void;
  onStart: () => void;
  onCancel: () => void;
  onClose: () => void;
};

const CINEMATIC_TAIL_SECONDS = 4;

function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
  }

  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatClock(seconds: number) {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60).toString().padStart(2, '0')}:${(whole % 60)
    .toString()
    .padStart(2, '0')}`;
}

export function ExportDialog({
  open,
  routeReady,
  projectName,
  durationSeconds,
  cameraMode,
  aspectRatio,
  resolutionTier,
  basemapSource,
  apiKeys,
  exportSettings,
  progress,
  onSettingsChange,
  onStart,
  onCancel,
  onClose,
}: ExportDialogProps) {
  const [capability, setCapability] = useState<ExportCapability | null>(null);
  const isRunning = progress.phase === 'preparing' || progress.phase === 'rendering';

  useEffect(() => {
    if (!open) {
      return;
    }

    let active = true;
    setCapability(null);
    detectExportCapabilities(exportSettings)
      .then((result) => {
        if (active) {
          setCapability(result);
        }
      })
      .catch(() => {
        if (active) {
          setCapability({
            webCodecsSupported: false,
            secureContextSupported: false,
            mp4Supported: false,
            webmSupported: false,
            reason: '无法检测导出能力。',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [exportSettings, open]);

  // 电影模式比行驶时间多一段终点拉远；估算必须与实际渲染帧数一致。
  const renderDuration =
    durationSeconds + (cameraMode === 'cinematic' ? CINEMATIC_TAIL_SECONDS : 0);
  const estimates = useMemo(
    () => getExportEstimates(renderDuration, exportSettings),
    [exportSettings, renderDuration],
  );

  useEffect(() => {
    if (!open || isRunning) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRunning, onClose, open]);

  if (!open) {
    return null;
  }

  const selectedFormat = EXPORT_FORMAT_OPTIONS.find(
    (option) => option.id === exportSettings.format,
  );
  const apiKeyProvider = getApiKeyProvider(basemapSource);
  const missingApiKey = Boolean(apiKeyProvider && !apiKeys[apiKeyProvider]?.trim());
  const unsupportedReason =
    capability && !capability.webCodecsSupported
      ? capability.reason
      : capability && !capability.mp4Supported && !capability.webmSupported
        ? capability.reason
        : undefined;
  const canStart = Boolean(
    routeReady &&
    capability?.webCodecsSupported &&
    (capability.mp4Supported || capability.webmSupported) &&
    !isRunning,
  );
  const percent = progress.totalFrames > 0
    ? Math.min(100, Math.round((progress.currentFrame / progress.totalFrames) * 100))
    : 0;

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label="导出视频"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isRunning) {
          onClose();
        }
      }}
    >
      <section className={styles.dialog}>
        <header className={styles.header}>
          <div>
            <h2 className={styles.title}>
              <Film size={18} />
              导出视频
            </h2>
            <p className={styles.subtitle}>
              {projectName || '未命名路线'} · {formatOutputSize(aspectRatio, resolutionTier)}
            </p>
          </div>
          <IconButton onClick={onClose} disabled={isRunning} title="关闭">
            <X size={16} />
          </IconButton>
        </header>

        <div className={styles.body}>
          <div className={styles.summary}>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>输出画幅</span>
              <strong className={styles.summaryValue}>
                {formatOutputSize(exportSettings.aspectRatio, exportSettings.resolutionTier)}
              </strong>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>渲染时长</span>
              <strong className={styles.summaryValue}>{formatClock(renderDuration)}</strong>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>帧数</span>
              <strong className={styles.summaryValue}>{estimates.frameCount}</strong>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>预计大小</span>
              <strong className={styles.summaryValue}>{formatBytes(estimates.estimatedBytes)}</strong>
            </div>
          </div>

          <div className={styles.settingsGrid}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>格式</span>
              <select
                value={exportSettings.format}
                disabled={isRunning}
                onChange={(event) =>
                  onSettingsChange({
                    ...exportSettings,
                    format: event.target.value as ExportSettings['format'],
                  })
                }
              >
                {EXPORT_FORMAT_OPTIONS.map((option) => (
                  <option
                    key={option.id}
                    value={option.id}
                    disabled={option.id === 'mp4' ? !capability?.mp4Supported : !capability?.webmSupported}
                  >
                    {option.name} · {option.description}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>帧率</span>
              <select
                value={exportSettings.fps}
                disabled={isRunning}
                onChange={(event) =>
                  onSettingsChange({
                    ...exportSettings,
                    fps: Number(event.target.value) as ExportSettings['fps'],
                  })
                }
              >
                {EXPORT_FPS_OPTIONS.map((fps) => (
                  <option key={fps} value={fps}>{fps} fps</option>
                ))}
              </select>
            </label>

            <div className={`${styles.field} ${styles.span2}`}>
              <span className={styles.fieldLabel}>画质</span>
              <div className={styles.qualityGrid}>
                {EXPORT_QUALITY_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    disabled={isRunning}
                    className={`${styles.qualityCard}${exportSettings.quality === option.id ? ` ${styles.selected}` : ''}`}
                    onClick={() => onSettingsChange({ ...exportSettings, quality: option.id })}
                  >
                    <strong>{option.name}</strong>
                    <small>{option.description}</small>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {unsupportedReason ? (
            <p className={styles.warning}>
              <AlertTriangle size={15} />
              {unsupportedReason}
            </p>
          ) : null}

          {missingApiKey ? (
            <p className={styles.warning}>
              <AlertTriangle size={15} />
              当前底图需要 API Key；请先在左侧填写，否则导出画面可能没有底图内容。
            </p>
          ) : null}

          {exportSettings.resolutionTier === '4k' && exportSettings.aspectRatio === '21:9' ? (
            <p className={styles.warning}>
              <AlertTriangle size={15} />
              21:9 4K 输出尺寸较高，部分浏览器或显卡可能不支持编码。
            </p>
          ) : null}

          {progress.phase !== 'idle' && progress.phase !== 'completed' ? (
            <div className={styles.progress}>
              <div className={styles.progressText}>
                <strong>
                  {progress.phase === 'preparing'
                    ? '正在准备底图和渲染器'
                    : progress.phase === 'cancelled'
                      ? '已取消'
                      : progress.phase === 'failed'
                        ? '导出失败'
                        : '正在逐帧渲染'}
                </strong>
                <span>
                  {progress.phase === 'rendering'
                    ? `${progress.currentFrame} / ${progress.totalFrames} · ${percent}%`
                    : progress.message ?? ''}
                </span>
              </div>
              <div className={styles.progressTrack}>
                <div
                  className={progress.phase === 'failed' ? styles.error : undefined}
                  style={{ width: `${progress.phase === 'rendering' ? percent : 8}%` }}
                />
              </div>
            </div>
          ) : null}

          {progress.phase === 'completed' ? (
            <p className={styles.success}>视频已保存到浏览器下载目录。</p>
          ) : null}
          {progress.phase === 'failed' && progress.message ? (
            <p className={styles.warning}>
              <AlertTriangle size={15} />
              {progress.message}
            </p>
          ) : null}
        </div>

        <footer className={styles.footer}>
          <span className={styles.footnote}>
            {selectedFormat?.name} · {estimates.bitrateBps / 1_000_000 > 1
              ? `${(estimates.bitrateBps / 1_000_000).toFixed(1)} Mbps`
              : `${Math.round(estimates.bitrateBps / 1000)} Kbps`}
          </span>
          <div className={styles.footerActions}>
            <Button onClick={onCancel} disabled={!isRunning}>
              取消导出
            </Button>
            <Button variant="primary" onClick={onStart} disabled={!canStart}>
              {isRunning ? <Loader2 className={styles.spinner} size={16} /> : <Download size={16} />}
              {isRunning ? '导出中' : '开始导出'}
            </Button>
          </div>
        </footer>
      </section>
    </div>
  );
}

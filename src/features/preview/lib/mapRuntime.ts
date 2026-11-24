import type { BasemapSource } from '../../../types';

export function createStyleSignature(
  source: BasemapSource,
  style: string | Record<string, unknown>,
): string {
  // 相同底图更新 key 后必须重新加载样式；签名只保存在 ref 中，不会渲染。
  return `${source}:${typeof style === 'string' ? style : 'raster-style'}`;
}

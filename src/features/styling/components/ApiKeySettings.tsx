import type { BasemapApiKeyProvider, BasemapApiKeys } from '../../../types';
import { API_KEY_PROVIDERS } from '../../../lib/basemaps';
import { ApiKeyInput } from './ApiKeyInput';
import styles from './ApiKeySettings.module.css';

type ApiKeySettingsProps = {
  apiKeys: BasemapApiKeys;
  onApiKeyChange: (
    provider: BasemapApiKeyProvider,
    value: string,
  ) => void;
};

export function ApiKeySettings({ apiKeys, onApiKeyChange }: ApiKeySettingsProps) {
  return (
    <details className={styles.settings}>
      <summary>API Key 设置</summary>
      <div className={styles.grid}>
        {API_KEY_PROVIDERS.map((provider) => (
          <ApiKeyInput
            key={provider.id}
            provider={provider}
            value={apiKeys[provider.id]}
            onCommit={onApiKeyChange}
          />
        ))}
      </div>
      <small className={styles.hint}>
        密钥只保存在当前浏览器的本机存储中，不会上传到项目后端；未设置的付费底图会保持锁定。
      </small>
    </details>
  );
}

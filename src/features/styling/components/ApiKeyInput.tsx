import { useEffect, useState } from 'react';
import { KeyRound } from 'lucide-react';
import type { BasemapApiKeyProvider } from '../../../types';
import { API_KEY_PROVIDERS } from '../../../lib/basemaps';
import styles from './ApiKeyInput.module.css';

type ApiKeyInputProps = {
  provider: (typeof API_KEY_PROVIDERS)[number];
  value: string | undefined;
  onCommit: (provider: BasemapApiKeyProvider, value: string) => void;
};

/** 输入过程只保留本地草稿，保存时才进入项目设置和 localStorage。 */
export function ApiKeyInput({ provider, value, onCommit }: ApiKeyInputProps) {
  const storedValue = value ?? '';
  const [draft, setDraft] = useState(storedValue);

  useEffect(() => {
    setDraft(storedValue);
  }, [storedValue]);

  const canSave = draft.trim() !== storedValue;

  return (
    <div className={styles.row}>
      <label htmlFor={`api-key-${provider.id}`}>
        <KeyRound size={14} aria-hidden="true" />
        <span>{provider.name}</span>
        <small className={storedValue ? styles.saved : styles.missing}>
          {storedValue ? '已保存' : '未设置'}
        </small>
      </label>
      <div className={styles.inputRow}>
        <input
          id={`api-key-${provider.id}`}
          type="password"
          value={draft}
          autoComplete="off"
          placeholder={provider.placeholder}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button
          type="button"
          disabled={!canSave}
          onClick={() => onCommit(provider.id, draft)}
        >
          保存
        </button>
        <button
          type="button"
          disabled={!storedValue && !draft}
          onClick={() => {
            setDraft('');
            onCommit(provider.id, '');
          }}
        >
          清除
        </button>
      </div>
      <small className={styles.help}>
        {provider.description}
        <a href={provider.helpUrl} target="_blank" rel="noreferrer">
          获取 Key
        </a>
      </small>
    </div>
  );
}

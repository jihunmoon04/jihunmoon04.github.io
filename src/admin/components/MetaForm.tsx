import { useId, useState, type KeyboardEvent } from 'react';
import type { FieldDef } from '../lib/schema.ts';
import { formatValue } from '../lib/frontmatter.ts';

interface Props {
  fields: FieldDef[];
  data: Record<string, unknown>;
  /** frontmatter의 키 순서 (기타 필드 표시용) */
  keys: string[];
  known: Set<string>;
  onChange: (values: Record<string, unknown>) => void;
  onUploadCover?: () => void;
  disabled?: boolean;
}

const asText = (v: unknown) => (v === undefined || v === null ? '' : typeof v === 'string' ? v : v instanceof Date ? v.toISOString().slice(0, 10) : String(v));

export default function MetaForm({ fields, data, keys, known, onChange, onUploadCover, disabled }: Props) {
  const others = keys.filter((k) => !known.has(k));
  return (
    <div className="adm-meta">
      <div className="adm-fields">
        {fields.map((f) => (
          <Field key={f.key} f={f} value={data[f.key]} onChange={(v) => onChange({ [f.key]: v })} onUploadCover={onUploadCover} disabled={disabled} />
        ))}
      </div>
      {others.length > 0 && (
        <div className="adm-others">
          <span className="adm-small adm-muted">사이트 스키마에 없는 필드 — 손대지 않고 그대로 보존합니다 (원문 편집에서만 수정):</span>
          <div className="adm-chips">
            {others.map((k) => (
              <code key={k} className="adm-chip-code">
                {k}: {formatValue(data[k])}
              </code>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Field({
  f,
  value,
  onChange,
  onUploadCover,
  disabled,
}: {
  f: FieldDef;
  value: unknown;
  onChange: (v: unknown) => void;
  onUploadCover?: () => void;
  disabled?: boolean;
}) {
  const id = useId();
  const typeMismatch =
    value !== undefined &&
    ((f.type === 'tags' && !Array.isArray(value)) ||
      (f.type === 'number' && typeof value !== 'number') ||
      (f.type === 'checkbox' && typeof value !== 'boolean') ||
      (['text', 'textarea', 'url', 'image', 'select'].includes(f.type) && typeof value !== 'string'));
  const empty = (v: string) => (v === '' ? (f.required ? '' : undefined) : v);

  let control;
  if (f.type === 'textarea') {
    control = <textarea id={id} className="adm-input" rows={2} value={asText(value)} placeholder={f.placeholder} disabled={disabled} onChange={(e) => onChange(empty(e.target.value))} />;
  } else if (f.type === 'select') {
    const opts = f.options ?? [];
    const v = asText(value);
    control = (
      <select id={id} className="adm-input" value={v} disabled={disabled} onChange={(e) => onChange(e.target.value === '' ? undefined : e.target.value)}>
        {!opts.some((o) => o.value === v) && <option value={v}>{v} (목록에 없음)</option>}
        {opts.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  } else if (f.type === 'date') {
    const v = asText(value);
    const plain = v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v);
    control = (
      <input
        id={id}
        className="adm-input"
        type={plain ? 'date' : 'text'}
        value={v}
        disabled={disabled}
        onChange={(e) => onChange(empty(e.target.value))}
      />
    );
  } else if (f.type === 'number') {
    control = (
      <input
        id={id}
        className="adm-input"
        type="number"
        value={typeof value === 'number' ? value : asText(value)}
        placeholder={f.fallback !== undefined ? `기본 ${String(f.fallback)}` : undefined}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
      />
    );
  } else if (f.type === 'checkbox') {
    const checked = typeof value === 'boolean' ? value : Boolean(f.fallback);
    control = (
      <label className="adm-check">
        <input id={id} type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span>{checked ? '예' : '아니요'}</span>
        {value === undefined && <span className="adm-small adm-muted">(기본값)</span>}
      </label>
    );
  } else if (f.type === 'tags') {
    control = <TagInput id={id} value={Array.isArray(value) ? value.map(String) : []} placeholder={f.placeholder} disabled={disabled} onChange={onChange} />;
  } else {
    control = (
      <span className="adm-input-row">
        <input
          id={id}
          className="adm-input"
          type={f.type === 'url' ? 'url' : 'text'}
          value={asText(value)}
          placeholder={f.placeholder}
          disabled={disabled}
          onChange={(e) => onChange(empty(e.target.value))}
        />
        {f.type === 'image' && onUploadCover && (
          <button type="button" className="btn ghost adm-btn-sm" disabled={disabled} onClick={onUploadCover}>
            업로드
          </button>
        )}
      </span>
    );
  }

  return (
    <div className={`adm-field${f.half ? ' is-half' : ''}${f.type === 'tags' ? ' is-full' : ''}`}>
      <label htmlFor={id} className="adm-label">
        {f.label}
        {f.required && <span className="adm-req" aria-label="필수">*</span>}
        <code className="adm-key">{f.key}</code>
      </label>
      {typeMismatch ? (
        <p className="adm-small adm-alert is-warn">
          지금 값 <code>{formatValue(value)}</code>의 형식이 맞지 않아 빌드가 실패할 수 있습니다. 원문(YAML) 편집에서 고쳐 주세요.
        </p>
      ) : (
        control
      )}
      {f.help && <span className="adm-small adm-muted">{f.help}</span>}
    </div>
  );
}

function TagInput({ id, value, onChange, placeholder, disabled }: { id: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string; disabled?: boolean }) {
  const [draft, setDraft] = useState('');
  const add = (raw: string) => {
    const items = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((s) => !value.includes(s));
    if (items.length) onChange([...value, ...items]);
    setDraft('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(draft);
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };
  return (
    <div className="adm-tags">
      {value.map((t, i) => (
        <span key={`${t}-${i}`} className="tag adm-tag">
          {t}
          <button type="button" aria-label={`${t} 지우기`} disabled={disabled} onClick={() => onChange(value.filter((_, j) => j !== i))}>
            ×
          </button>
        </span>
      ))}
      <input
        id={id}
        className="adm-tag-input"
        value={draft}
        placeholder={value.length ? '' : placeholder}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKey}
        onBlur={() => draft.trim() && add(draft)}
      />
    </div>
  );
}

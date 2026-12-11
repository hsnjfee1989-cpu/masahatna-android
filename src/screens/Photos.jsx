import React, { useState } from 'react';
import { useApp, dayOf } from '../ctx.js';
import { t } from '../i18n/index.js';

// معرض صورنا: كل الصور يلي انبعتت بالشات
export default function Photos() {
  const { data, msgs } = useApp();
  const [big, setBig] = useState(null);
  const pics = msgs.filter((m) => m.kind === 'image' && m.body && !m.deleted).slice().reverse();
  return (
    <div className="pad">
      {pics.length === 0 && <div className="card mut" style={{ padding: 16, textAlign: 'center' }}>{t('بعد ما في صور. ابعتوا صور بالشات وبتتجمّع هون.')}</div>}
      <div className="mut" style={{ fontSize: 12 }}>{t('{n} صورة', { n: pics.length })}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4 }}>
        {pics.map((m) => (
          <button key={m.id} onClick={() => setBig(m)} style={{ border: 0, padding: 0, background: 'var(--w)', aspectRatio: '1', borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
            <img src={m.body} alt={t('صورة')} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            <span style={{ position: 'absolute', bottom: 3, insetInlineStart: 4, fontSize: 9, color: '#fff', textShadow: '0 1px 2px #000' }}>{m.sender === data.me.id ? t('إنت') : data.partner?.name}</span>
          </button>
        ))}
      </div>
      {big && (
        <div className="overlay" role="dialog" aria-label={t('صورة')} onClick={() => setBig(null)}>
          <img src={big.body} alt={t('صورة')} style={{ maxWidth: '94vw', maxHeight: '74vh', borderRadius: 14 }} />
          <div style={{ fontSize: 13 }}>{dayOf(big.created_at)} · {big.sender === data.me.id ? t('إنت') : data.partner?.name}</div>
          <a className="pill gold" href={big.body} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', minHeight: 42 }}>{t('افتح الصورة')}</a>
          <button className="pill ghost" onClick={() => setBig(null)}>{t('سكّر')}</button>
        </div>
      )}
    </div>
  );
}

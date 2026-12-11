// الفيديو الافتتاحي: العربي بنسخته الأصلية (عربي + إنجليزي)، وباقي اللغات فيديو بلا كتابة والكلمات فوقه بلغة التطبيق
import React, { useEffect, useRef, useState } from 'react';
import { lang, isRTL } from '../i18n/index.js';

const TXT = {
  en: ['Our Space', 'Some moments belong only to the two of us'],
  fr: ['Notre Espace', "Certains moments n'appartiennent qu'à nous deux"],
  es: ['Nuestro Espacio', 'Hay momentos que solo nos pertenecen a los dos'],
  it: ['Il Nostro Spazio', 'Certi momenti appartengono solo a noi due'],
  pt: ['Nosso Espaço', 'Alguns momentos pertencem só a nós dois'],
  fa: ['فضای ما', 'زیباترین لحظه‌ها را جز ما دو نفر کسی نمی‌بیند'],
};

export default function Splash({ onDone }) {
  const l = lang();
  const ar = l === 'ar';
  const tx = TXT[l] || TXT.en;
  const v = useRef(null);
  const [out, setOut] = useState(false);
  const fin = () => { if (out) return; setOut(true); setTimeout(onDone, 450); };
  useEffect(() => {
    const el = v.current; if (el) { el.muted = true; const p = el.play(); if (p && p.catch) p.catch(() => fin()); }
    const k = setTimeout(fin, 11500);
    return () => clearTimeout(k);
  }, []); // eslint-disable-line
  return (
    <div className={'splash' + (out ? ' out' : '')} onClick={fin}>
      <div className="splbox">
        <video ref={v} src={ar ? '/v/intro_ar.mp4' : '/v/intro.mp4'} poster="/v/intro.jpg" muted playsInline autoPlay preload="auto" onEnded={fin} onError={fin} />
        {!ar && (
          <div className="spltx" dir={isRTL(l) ? 'rtl' : 'ltr'}>
            <div className="s1">{tx[0]}</div>
            <div className="s2">MASAHATNA</div>
            <div className="s3">{tx[1]}</div>
          </div>
        )}
      </div>
    </div>
  );
}

import { Download, Printer, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { blackOutline, frame, originalPath } from '../engine/lineart/original';
import { papers, printLayout, printWidths, type Paper } from '../engine/lineart/printLayout';
import { outlinePdf } from '../engine/lineart/printPdf';
import './printOutline.css';

type Artwork = { png:string; gray:Uint8Array };

function prepare(source:HTMLImageElement):Artwork {
  const canvas = blackOutline(source, true);
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) throw new Error('Originalstreken kunne ikke leses.');
  const {width,height} = canvas;
  const rgba = ctx.getImageData(0,0,width,height).data;
  const gray = new Uint8Array(width*height);
  // Black ink over white paper. A lossless, single-channel PDF also works
  // when the mobile print dialogue has no scale or margin controls.
  for (let i=0; i<gray.length; i++) gray[i] = 255-rgba[4*i+3];
  const png = canvas.toDataURL();
  if (!png.startsWith('data:image/png')) throw new Error('Tomt bilde.');
  return { png,gray };
}

type Layout = ReturnType<typeof printLayout>;
function PdfLink({art,layout,paper}:{art:Artwork;layout:Layout;paper:Paper}) {
  const [url,setUrl] = useState('');
  const [failed,setFailed] = useState(false);
  useEffect(()=>{
    let active = true, href = '';
    outlinePdf(art.gray,frame.width,frame.height,layout).then(blob=>{
      if (!active) return;
      href = URL.createObjectURL(blob);
      setUrl(href);
    }).catch(()=>{ if (active) setFailed(true); });
    return ()=>{
      active = false;
      if (href) URL.revokeObjectURL(href);
    };
  },[art,layout]);
  if (failed) return <small role="alert">PDF feilet. Prøv «Skriv ut».</small>;
  if (!url) return <button disabled>Lager PDF …</button>;
  return <a href={url} download={'Tusjskolen-Kaninens-soverom-'+paper+'-'+layout.imageWidth/10+'cm.pdf'}>
    <Download size={16} aria-hidden/>Last ned PDF
  </a>;
}

// Keep printed content outside #root so the editor, overlays and even the
// dialog backdrop can be hidden without modifying the live WebGL scene.
function PrintPage({art,layout}:{art:Artwork;layout:Layout}) {
  return createPortal(<div className="outlinePage" aria-hidden="true">
    <style media="print">{'@page { size: '+layout.width+'mm '+layout.height+'mm; margin: 0; }'}</style>
    <img alt="" src={art.png} style={{width:layout.imageWidth+'mm'}}/>
  </div>,document.body);
}

export function PrintOutline({open,close}:{open:boolean;close:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [paper,setPaper] = useState<Paper>('A4');
  const [preferred,setPreferred] = useState(170);
  const choices = printWidths(paper);
  const width = Math.min(preferred,choices[choices.length-1]);
  const layout = useMemo(()=>printLayout(paper,width),[paper,width]);
  const [art,setArt] = useState<Artwork|null>(null);
  const [ready,setReady] = useState(false);
  const [error,setError] = useState(false);
  const [attempt,retry] = useState(0);

  useLayoutEffect(()=>{
    if (open && !dialog.current?.open) dialog.current?.showModal();
  },[open]);
  useEffect(()=>{
    if (!open) return;
    const source = new Image();
    const fail = ()=>setError(true);
    source.onerror = fail;
    source.onload = ()=>{
      try { setArt(prepare(source)); } catch { fail(); }
    };
    source.src = import.meta.env.BASE_URL + originalPath + (attempt ? '?retry='+attempt : '');
    return ()=>{ source.onload = source.onerror = null; };
  },[open,attempt]);

  function reset() {
    setArt(null);
    setError(false);
    setReady(false);
  }
  if (!open) return null;
  return <>
    <dialog ref={dialog} className="outlineDialog" aria-labelledby="outline-title"
      onClose={()=>{ reset();close(); }}
      onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}>
      <div className="outlineContent">
        <header>
          <div><h2 id="outline-title">Skriv ut strektegning</h2>
            <p>Kaninens soverom · Svart originalstrek</p></div>
          <button aria-label="Lukk utskrift" onClick={()=>dialog.current?.close()}><X size={19}/></button>
        </header>
        <div className="outlinePreview" style={{aspectRatio:layout.width+'/'+layout.height}}>
          {art && !error && <img alt="Kaninens soverom i svart på hvitt papir" src={art.png}
            onLoad={()=>setReady(true)} onError={()=>setError(true)}
            style={{width:width/layout.width*100+'%'}}/>}
          {!art && !error && <span role="status">Henter streken …</span>}
        </div>
        <div className="outlineOptions">
          <div className="outlineSizes">
            <label>Papirformat
              <select value={paper} onChange={e=>setPaper(e.target.value as Paper)}>
                {Object.keys(papers).map(size=><option key={size}>{size}</option>)}
              </select>
            </label>
            <label>Motivbredde
              <select value={width} onChange={e=>setPreferred(+e.target.value)}>
                {choices.map(w=><option key={w} value={w}>{w/10} cm</option>)}
              </select>
            </label>
          </div>
          {error ? <div role="alert">Kunne ikke hente originalstreken.
            <button onClick={()=>{reset();retry(n=>n+1);}}>Prøv igjen</button>
          </div> : <p aria-live="polite">Velg <b>{paper}</b> og <b>100 %</b> i utskriftsvinduet for å få motivet {width/10} cm bredt.</p>}
          <div className="outlineActions">
            <button className="printNow" disabled={!ready || error} onClick={()=>window.print()}>
              <Printer size={17} aria-hidden/>Skriv ut
            </button>
            {art && !error && <PdfLink key={paper+'-'+width} art={art} layout={layout} paper={paper}/>}
          </div>
        </div>
      </div>
    </dialog>
    {art && !error && <PrintPage art={art} layout={layout}/>}
  </>;
}

import {useRef, useState} from 'react';
import {Download, Plus, Trash2, Upload} from 'lucide-react';
import type {Papers} from '../../state/usePapers';
import {append, format, importProfile, keyLabel, validName, type Collection, type Profile} from '../../engine/calibration/profile';

export function download(content:string, type:string, name:string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content],{type}));
  a.download = name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}

export type Edit = (next:Collection,message:string)=>boolean;
export function replace({value}:Papers,paper:Profile) {
  return {...value,profiles:value.profiles.map((p,i)=>i===value.active ? paper : p)};
}

export function ProfileList({book,edit,warn}:{book:Papers;edit:Edit;warn:(message:string)=>void}) {
  const {paper,value} = book;
  const [name,setName] = useState(paper.name);
  const file = useRef<HTMLInputElement>(null);
  const entries = Object.entries(paper.samples).sort(([a],[b])=>a.localeCompare(b,'nb',{numeric:true}));
  const singles = entries.filter(([key])=>!key.includes('+')).length;
  function change(create:boolean) {
    if (!validName(name)) return warn('Skriv et papirnavn med 1–48 tegn uten < eller >.');
    if (create) edit(append(value,{name:name.trim(),samples:{}}),'Et nytt papir er klart. Velg Mål fra bilde.');
    else {
      if (value.profiles.some(p=>p!==paper && p.name===name.trim())) return warn('Velg et annet papirnavn.');
      edit(replace(book,{...paper,name:name.trim()}),'Navnet er lagret.');
    }
  }
  function remove() {
    if(!confirm('Slette «'+paper.name+'» og alle prøvene på dette papiret?')) return;
    const profiles = value.profiles.filter(p=>p!==paper);
    edit({...value,profiles:profiles.length ? profiles : [{name:'Mitt papir',samples:{}}],active:0},'Papirprofilen er slettet.');
  }
  async function load(f:File) {
    try {
      if (f.size>250000) throw Error('Profilfilen er for stor.');
      const profile = importProfile(await f.text());
      if (!file.current) return;
      edit(append(value,profile),'Importert som en egen papirprofil.');
    } catch(e) {warn((e as Error).message);}
  }
  return <div className="paperEditor">
    <div>
      <h3>Én profil per papirtype</h3>
      <p>Hold prøvene fra ulike papirtyper atskilt. Gi hvert papir et navn du kjenner igjen.</p>
      <label>Navn på papir<input type="text" maxLength={48} value={name} onChange={e=>setName(e.target.value)}/></label>
      <div className="calActions">
        <button disabled={paper.name===name.trim()} onClick={()=>change(false)}>Endre navn</button>
        <button onClick={()=>change(true)}><Plus/>Nytt papir</button>
      </div>
      <hr/>
      <h3>Flytt mellom enheter</h3>
      <p>Eksporter profilen på mobilen og importer den på PC eller Mac. Filen inneholder bare papirnavn, tusjkoder, lag og fargeverdier.</p>
      <div className="calActions">
        <button onClick={()=>download(JSON.stringify({format,...paper},null,2),'application/json','Tusjskolen-papirprofil.json')}><Download/>Eksporter profil</button>
        <button onClick={()=>file.current?.click()}><Upload/>Importer profil</button>
        <input hidden type="file" ref={file} accept=".json,application/json" onChange={e=>{
          const f=e.target.files?.[0];e.target.value='';if(f) void load(f);
        }}/>
      </div>
      <button className="danger" onClick={remove}><Trash2/>Slett profil</button>
    </div>
    <div>
      <h3>{singles} av 72 tusjer · {entries.length-singles} lagprøver</h3>
      <p>Farger uten måling bruker det digitale fargekartet. Du kan angre profilendringer i denne økten.</p>
      {entries.map(([key,hex])=><div className="savedSample" key={key}>
        <i style={{background:hex}}/><b>{keyLabel(key)}</b><code>{hex.toUpperCase()}</code>
        <button aria-label={'Fjern '+keyLabel(key)} onClick={()=>{
          const samples = {...paper.samples};
          delete samples[key];
          edit(replace(book,{...paper,samples}),'Fjernet '+keyLabel(key)+'.');
        }}><Trash2/></button>
      </div>)}
    </div>
  </div>;
}

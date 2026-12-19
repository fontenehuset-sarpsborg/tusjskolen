import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';

export function newest(names) {
  return names.filter(name=>/^Sovekrok_v[1-9]\d{0,7}\.glb$/.test(name))
    .sort((a,b)=>Number.parseInt(b.slice(10)) - Number.parseInt(a.slice(10)))[0];
}

// Only the dedicated release directory is eligible. Private developer files
// elsewhere in the checkout and the browser's imports are never scanned.
export function publishedModel(directory) {
  const name = existsSync(directory) && newest(readdirSync(directory));
  if (!name) return null;
  const bytes = readFileSync(join(directory,name));
  if (bytes.length < 20 || bytes.length > 100_000_000 ||
      bytes.toString('ascii',0,4)!=='glTF' || bytes.readUInt32LE(4)!==2 ||
      bytes.readUInt32LE(8)!==bytes.length || bytes.toString('ascii',16,20)!=='JSON')
    throw Error('Invalid published GLB: '+name);
  const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  if (!json.meshes?.length || !json.nodes?.some(node=>node.name==='Illustrasjon' &&
      json.cameras?.[node.camera]?.type==='orthographic'))
    throw Error('Missing geometry or orthographic Illustrasjon camera in '+name);
  if ([...json.buffers||[],...json.images||[]].some(item=>item.uri && !item.uri.startsWith('data:')))
    throw Error('External resource in '+name);
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0,16);
  const file = name.replace('.glb','-'+hash+'.glb');
  return {bytes, file};
}

export function modelPlugin() {
  const directory = 'published-models';
  return {
    name:'published-bedroom',
    generateBundle() {
      const model = publishedModel(directory);
      const config = JSON.stringify({file:model?.file ?? null});
      this.emitFile({type:'asset',fileName:'models/latest.json',source:config});
      if (model) this.emitFile({type:'asset',fileName:'models/'+model.file,source:model.bytes});
    },
    configureServer(server) {
      server.middlewares.use('/models/', (req,res,next)=>{
        const model = publishedModel(directory);
        const path = req.url.split('?')[0];
        if (path==='/latest.json') {
          res.setHeader('Content-Type','application/json');
          res.end(JSON.stringify({file:model?.file ?? null}));
        } else if (model && path==='/'+model.file) {
          res.setHeader('Content-Type','model/gltf-binary');
          res.end(model.bytes);
        } else next();
      });
    },
  };
}

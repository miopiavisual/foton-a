'use strict';
const V='diag-5',K='fotonca-diag',LIB='./mediabunny.min.mjs';
/* Mediabunny 1.50.8 (MPL-2.0, ver LICENSE-mediabunny.txt), arquivo original, sem modificações.
   SHA-256 do bundle package/dist/bundles/mediabunny.min.mjs, extraído do .tgz conferido por SHA-512. */
const LIB_SHA256='f96698b66a10b5846c57e8c35bc34024b791259d35fa22b172ee1ea2a19296cd';
let S={results:{},files:[]},canSave=true,corrupt=null;
try{const v=localStorage.getItem(K);if(v){try{const o=JSON.parse(v);if(!o||typeof o.results!=='object'||!Array.isArray(o.files))throw 0;S=o}catch{corrupt=v;canSave=false}}}catch{canSave=false}
const warn=t=>{const e=document.getElementById('erro');e.textContent=t;e.hidden=false};
function save(){if(!canSave)return false;try{localStorage.setItem(K,JSON.stringify(S));return true}catch(e){warn('Falha ao salvar o registro ('+e.name+'). Exporte o relatório agora; os arquivos não foram apagados.');return false}}
const res=id=>S.results[id]??={status:'não testado',obs:'',log:[]};
const HERE=location.origin+location.pathname.replace(/index\.html$/,'');
const $=(q,p=document)=>p.querySelector(q);
function el(tag,props={},parent){const e=Object.assign(document.createElement(tag),props);parent?.append(e);return e}
function btn(p,label,fn,cls=''){const b=el('button',{textContent:label,className:cls},p);b.onclick=fn;return b}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),now=()=>new Date().toISOString();
const err=e=>({erro:(e?.name||'Erro')+': '+(e?.message||e)});
function log(id,data){const r=res(id);r.log.push({quando:now(),versao:V,...data});if(r.log.length>200){r.log.shift();r.descartados=(r.descartados||0)+1}save();paint(id)}
/* execução com marca de interrupção */
async function run(id,fn){
 if(!canSave)return alert('O registro local está com problema. Veja o topo da página.');
 if(S.addr!==HERE)return alert('Confirme primeiro o endereço, no topo da página.');
 if(S.running)return alert('O teste '+S.running+' ainda está em andamento. Se travou, recarregue a página.');
 if(id!=='T07')stopCam();
 S.running=id;if(!save()){S.running=null;return}
 try{const d=await fn();if(d)log(id,d)}catch(e){stopCam();log(id,err(e))}
 finally{S.running=null;save()}
}
/* arquivos: partes imutáveis de até 4 MB, cada uma com SHA-256 */
const dir=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle('originais',{create:true});
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');
function newFile(name,type,test){const f={id:crypto.randomUUID(),name,type:type.split(';')[0],test,parts:[],size:0,complete:false,external:false,date:now()};S.files.push(f);save();return f}
async function addPart(f,blob){const n=f.id+'.'+f.parts.length,hash=await sha(blob),h=await(await dir()).getFileHandle(n,{create:true}),w=await h.createWritable();
 try{await w.write(blob);await w.close()}catch(e){await w.abort().catch(()=>{});throw e}
 if((await h.getFile()).size!==blob.size)throw Error('Parte gravada com tamanho diferente');
 f.parts.push({n,size:blob.size,sha:hash});f.size+=blob.size;save()}
/* partes no OPFS sem registro: nunca são apagadas, só oferecidas para recuperação */
async function orphans(){const known=new Set(S.files.flatMap(f=>f.parts.map(x=>x.n))),g={};for await(const n of (await dir()).keys())if(!known.has(n)){const [id,i]=n.split('.');(g[id]??=[])[+i]=n}return g}
async function recover(g){const d=await dir();for(const [id,list] of Object.entries(g)){let f=S.files.find(f=>f.id===id);
 if(!f){const first=list[0];if(!first)continue;const h=new Uint8Array(await(await(await d.getFileHandle(first)).getFile()).slice(0,12).arrayBuffer());
  const [type,ext]=String.fromCharCode(...h.slice(4,8))==='ftyp'?['video/mp4','mp4']:h[0]===255&&h[1]===216?['image/jpeg','jpg']:h[0]===26&&h[1]===69?['video/webm','webm']:['application/octet-stream','bin'];
  f={id,name:`recuperado-${id.slice(0,8)}.${ext}`,type,parts:[],size:0,complete:false,external:false,recuperado:true,date:now()};S.files.push(f)}
 for(let i=f.parts.length;list[i];i++){const b=await(await d.getFileHandle(list[i])).getFile();if(!b.size)break;f.parts.push({n:list[i],size:b.size,sha:await sha(b)});f.size+=b.size}
 f.complete=false}save();files()}
async function store(blob,name,test){const f=newFile(name,blob.type,test);for(let i=0;i<blob.size;i+=4<<20)await addPart(f,blob.slice(i,i+(4<<20)));f.complete=true;save();files();return f}
async function load(f){const d=await dir(),p=[];for(const x of f.parts)p.push(await(await d.getFileHandle(x.n)).getFile());return new File(p,f.name,{type:f.type})}
async function verify(f){const d=await dir();for(const x of f.parts){const b=await(await d.getFileHandle(x.n)).getFile();if(b.size!==x.size||await sha(b)!==x.sha)return false}return true}
function download(blob,name){const a=el('a',{href:URL.createObjectURL(blob),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
async function saveOut(f){const b=await load(f);
 if(!window.showSaveFilePicker){download(b,f.name);return {metodo:'download'}}
 const h=await showSaveFilePicker({suggestedName:f.name}),w=await h.createWritable();await b.stream().pipeTo(w);return {metodo:'seletor',bytes:b.size}}
const share=async(blob,name)=>{const files=[new File([blob],name,{type:blob.type})];if(!navigator.canShare?.({files}))throw Error('Este tipo de arquivo não pode ser compartilhado');await navigator.share({files})};
function files(){const box=$('#arquivos');box.textContent=S.files.length?'':'Nenhum arquivo ainda.';
 $('#risco').textContent=S.files.filter(f=>!f.external).length+' arquivo(s) sem cópia externa confirmada.';
 for(const f of S.files){const d=el('details',{},box);el('summary',{textContent:`${f.name} (${(f.size/1e6).toFixed(1)} MB)${f.complete?'':' incompleto'}${f.external?' com cópia':''}`},d);
  const tryIt=fn=>async()=>{try{await fn()}catch(e){alert(err(e).erro)}};
  btn(d,'Salvar cópia',tryIt(()=>saveOut(f)));
  btn(d,'Testar leitura',tryIt(async()=>{const b=await load(f);if(f.type.startsWith('image'))await photoMeta(b);else await probe(b,d);alert('O navegador leu o arquivo. Confira a imagem e o som.')}),'alt');
  btn(d,'Compartilhar',tryIt(async()=>share(await load(f),f.name)));
  btn(d,'Verificar',tryIt(async()=>alert(await verify(f)?'Idêntico ao gravado.':'ATENÇÃO: diferente do gravado.')),'alt');
  btn(d,'Confirmei que a cópia abre',()=>{f.external=true;save();files()},'alt');
  const del=btn(d,'Excluir',tryIt(async()=>{if(!del.dataset.ok){del.dataset.ok=1;del.textContent=f.external?'Tocar de novo para excluir':'SEM CÓPIA. Tocar de novo apaga para sempre';return}
   if(S.running)return alert('Aguarde o teste terminar.');const dd=await dir();for(const x of f.parts)await dd.removeEntry(x.n).catch(e=>{if(e.name!=='NotFoundError')throw e});S.files=S.files.filter(x=>x!==f);save();files()}),'alt');
 }}
const pick=(p,filter)=>{const s=el('select',{},p),fill=()=>{const v=s.value;s.textContent='';el('option',{value:'',textContent:'Escolha um arquivo guardado'},s);S.files.filter(f=>f.type.startsWith(filter)).forEach(f=>el('option',{value:f.id,textContent:f.name},s));s.value=v};fill();s.onfocus=fill;return ()=>{const f=S.files.find(f=>f.id===s.value);if(!f)throw Error('Escolha um arquivo guardado');return f}};
/* monitor de testes longos */
let temp={sensacao:'não anotada',celsius:''};
async function monitor(){const out=[];let longas=0,pressao=null,last=performance.now(),lag=0,po,ob;
 try{ob=new PerformanceObserver(l=>longas+=l.getEntries().length);ob.observe({type:'longtask'})}catch{}
 try{po=new PressureObserver(r=>pressao=r.at(-1).state);await po.observe('cpu')}catch{}
 const tick=setInterval(()=>{const n=performance.now();lag=Math.max(lag,n-last-1000);last=n},1000);
 const sample=async()=>{const b=await navigator.getBattery?.().catch(()=>null);out.push({quando:now(),bateria:b?Math.round(b.level*100):null,carregando:b?.charging??null,memoriaJS_MB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):null,maiorAtraso_ms:Math.round(lag),tarefasLongas:longas,pressaoCPU:pressao,temperatura:{...temp}});lag=0};
 await sample();const t=setInterval(sample,30000);
 return {sample,stop:async()=>{clearInterval(t);clearInterval(tick);ob?.disconnect();po?.disconnect();await sample();return out}}}
function tempUI(p){el('div',{textContent:'O navegador não informa temperatura. Anote pelo toque ou por um medidor:'},p);const s=el('select',{},p);['não anotada','normal','morno','quente','muito quente','aviso do celular'].forEach(t=>el('option',{textContent:t},s));const c=el('input',{type:'number',placeholder:'°C (se medir)'},p);s.onchange=c.oninput=()=>temp={sensacao:s.value,celsius:c.value}}
/* câmera */
let stream,cams=[],camId='',gen=0;
const stopCam=()=>{gen++;stream?.getTracks().forEach(t=>t.stop());stream=null};
const closeCam=()=>recording?alert('Há uma gravação em andamento.'):stopCam();
const video=p=>$('video.live',p)||el('video',{className:'live',muted:true,playsInline:true,autoplay:true},p);
/* um único fluxo por vez; pedido cancelado enquanto esperava é encerrado na chegada */
async function media(c){stopCam();const g=gen,s=await navigator.mediaDevices.getUserMedia(c);if(g!==gen){s.getTracks().forEach(t=>t.stop());throw new DOMException('Fluxo cancelado','AbortError')}return stream=s}
async function open(p,extra={},audio=false){await media({video:{...(camId?{deviceId:{exact:camId}}:{facingMode:'environment'}),...extra},audio});const v=video(p);v.srcObject=stream;await v.play();return stream.getVideoTracks()[0]}
const clean=o=>{if(!o)return o;const {deviceId,groupId,...r}=o;return r};
function camSelect(p){const s=el('select',{},p),fill=()=>{s.textContent='';el('option',{value:'',textContent:'Câmera traseira padrão'},s);cams.forEach((c,i)=>el('option',{value:c.deviceId,textContent:`${i+1}: ${c.label}`},s));s.value=camId};fill();s.onfocus=fill;s.onchange=()=>{camId=s.value}}
async function fps(v,ms=3000){if(!v.requestVideoFrameCallback)return null;let a,b;const cb=(_,m)=>{a??=m;b=m;h=v.requestVideoFrameCallback(cb)};let h=v.requestVideoFrameCallback(cb);await wait(ms);v.cancelVideoFrameCallback(h);return b&&b.mediaTime>a.mediaTime?+((b.presentedFrames-a.presentedFrames)/(b.mediaTime-a.mediaTime)).toFixed(1):null}
async function probe(file,p){const v=el('video',{controls:true,playsInline:true,src:URL.createObjectURL(file)},p);await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(Error('Vídeo não lido pelo navegador'));setTimeout(()=>no(Error('Tempo esgotado ao ler o vídeo')),20000)});
 if(v.duration===Infinity){await new Promise(ok=>{v.ondurationchange=()=>{if(v.duration!==Infinity)ok()};v.currentTime=1e10;setTimeout(ok,5000)});v.currentTime=0}
 v.muted=true;await v.play();const q=await fps(v,2000);v.pause();v.muted=false;v.currentTime=0;return {largura:v.videoWidth,altura:v.videoHeight,duracao_s:+v.duration.toFixed(2),qpsMedidoNaReproducao:q,mb:+(file.size/1e6).toFixed(1)}}
/* gravação em partes */
let recording=false;addEventListener('beforeunload',e=>{if(recording)e.preventDefault()});
async function record(p,id,{audioOnly,seconds}={}){
 let ac,meter,tm,mon,lock,c,vis,r;const off=[];
 try{
 if(audioOnly)await media({audio:true});else await open(p,{width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}},true);
 const types=audioOnly?['audio/mp4','audio/webm']:['video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'];
 const mime=types.find(t=>MediaRecorder.isTypeSupported(t));r=new MediaRecorder(stream,{mimeType:mime,videoKeyFrameIntervalDuration:2000});const type=r.mimeType||mime;
 const f=newFile(`${id}-${Date.now()}.${type.includes('mp4')?(audioOnly?'m4a':'mp4'):'webm'}`,type,id);
 let q=Promise.resolve(),fail,events=[],peak=0,ms=0,since=0,asked=false;const t0=performance.now();
 const note=x=>events.push({s:+((performance.now()-t0)/1000).toFixed(1),x});
 const active=()=>(ms+(since?performance.now()-since:0))/1000;
 mon=await monitor();
 const keep=async()=>{lock=await navigator.wakeLock?.request('screen').catch(()=>{note('tela acesa negada')})};await keep();
 vis=()=>{note('página '+document.visibilityState);if(document.visibilityState==='visible')keep()};document.addEventListener('visibilitychange',vis);
 for(const [o,n] of [[document,'freeze'],[document,'resume'],[window,'pagehide']]){const h=()=>note(n);o.addEventListener(n,h);off.push(()=>o.removeEventListener(n,h))}
 stream.getTracks().forEach(t=>{t.onmute=()=>note(t.kind+' sem sinal');t.onunmute=()=>note(t.kind+' voltou');t.onended=()=>note(t.kind+' encerrado pelo sistema')});
 const at=stream.getAudioTracks()[0];
 if(at){ac=new AudioContext();await ac.resume().catch(()=>{});const an=ac.createAnalyser();ac.createMediaStreamSource(stream).connect(an);const d=new Float32Array(an.fftSize);meter=setInterval(()=>{an.getFloatTimeDomainData(d);for(const x of d)peak=Math.max(peak,Math.abs(x))},200)}
 c=el('div',{},p);const clock=el('b',{},c);
 const stop=()=>{if(r.state!=='inactive'){asked=true;r.stop()}};
 tm=setInterval(()=>{clock.textContent=`${r.state==='paused'?'Pausado':'Gravando'} ${Math.floor(active())}s `;if(seconds&&active()>=seconds)stop()},500);
 const pause=btn(c,'Pausar',()=>{if(r.state==='recording'){r.pause();ms+=performance.now()-since;since=0;pause.textContent='Retomar';note('pausa')}else if(r.state==='paused'){r.resume();since=performance.now();pause.textContent='Pausar';note('retomada')}},'alt');
 btn(c,'Parar',stop);
 r.ondataavailable=e=>{if(e.data.size)q=q.then(()=>{if(!fail)return addPart(f,e.data)}).catch(x=>{fail=x;note('falha ao gravar parte');stop()})};
 recording=true;
 await new Promise((ok,no)=>{r.onstop=ok;r.onerror=e=>note('erro do gravador '+(e.error?.name||''));try{r.start(2000);since=performance.now()}catch(e){no(e)}});
 if(since){ms+=performance.now()-since;since=0}
 await q;if(fail)throw fail;if(!f.size)throw Error('Nenhum dado gravado');
 const counted=+active().toFixed(1),mic=at?.label,amostras=await mon.stop();mon=null;stopCam();
 f.complete=true;save();files();
 const out={arquivo:f.name,formato:type,segundosContados:counted,partes:f.parts.length,microfone:mic,picoAudio:+peak.toFixed(3),paradaPedidaPeloApp:asked,eventos:events,amostras};
 try{if(audioOnly)el('audio',{controls:true,src:URL.createObjectURL(await load(f))},p);else{out.medido=await probe(await load(f),p);out.lacuna_s=+(counted-out.medido.duracao_s).toFixed(1)}}catch(e){Object.assign(out,err(e))}
 if(!asked)out.falha='A gravação foi encerrada pelo sistema';else if(seconds&&counted<seconds-1)out.falha=`Parou antes dos ${seconds} s`;else if(at&&peak<.005)out.falha='Áudio sem sinal';
 return out
 }finally{recording=false;clearInterval(tm);clearInterval(meter);ac?.close();if(vis)document.removeEventListener('visibilitychange',vis);off.forEach(x=>x());lock?.release().catch(()=>{});await mon?.stop();if(r&&r.state!=='inactive')r.stop();c?.remove();stopCam()}}
function photoMeta(file){return createImageBitmap(file).then(b=>{const m={largura:b.width,altura:b.height,mb:+(file.size/1e6).toFixed(2),tipo:file.type};b.close();return m})}
function input(p,label,accept,fn,capture){el('div',{textContent:label},p);const i=el('input',{type:'file',accept},p);if(capture)i.setAttribute('capture','environment');i.onchange=()=>{const f=i.files[0];if(f)fn(f);i.value=''}}
const importFile=(id,extra)=>file=>run(id,async()=>{const s=await store(file,`${id}-${Date.now()}${(file.name.match(/\.[a-z0-9]{1,5}$/i)||[''])[0]}`,id),out={...extra,arquivo:s.name,tipo:file.type,mb:+(file.size/1e6).toFixed(2)};
 try{Object.assign(out,file.type.startsWith('video')?await probe(file,$('#b'+id)):await photoMeta(file),{lido:true})}catch(e){Object.assign(out,{lido:false},err(e))}return out});
/* T17: ajuste em blocos, com conferência de dimensões e conteúdo */
const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS=`#version 300 es
precision highp float;uniform highp sampler2D s;uniform int h;out vec4 o;
void main(){vec4 c=texelFetch(s,ivec2(int(gl_FragCoord.x),h-1-int(gl_FragCoord.y)),0);o=vec4(min(c.rgb*1.25,1.),1);}`;
/* média de 9 regiões de 32x32; gain reproduz o ajuste para calcular o esperado */
function samples(img,gain){const c=el('canvas',{width:32,height:32}),x=c.getContext('2d',{willReadFrequently:true}),out=[];
 for(const fy of [.1,.5,.9])for(const fx of [.1,.5,.9]){x.fillStyle='#000';x.fillRect(0,0,32,32);x.drawImage(img,Math.max(0,Math.floor(img.width*fx)-16),Math.max(0,Math.floor(img.height*fy)-16),32,32,0,0,32,32);const d=x.getImageData(0,0,32,32).data,m=[0,0,0];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)m[k]+=Math.min(255,d[i+k]*gain)/1024;out.push(m)}return out}
/* WebGL2 primeiro; sem ele, ou se ele falhar, o mesmo ajuste em CPU. O método fica registrado. */
async function library(){
 const pend=m=>Object.assign(Error(m),{name:'Pendente'});
 if(!LIB_SHA256)throw pend('biblioteca sem SHA-256 registrado');
 const r=await fetch(LIB).catch(()=>null);if(!r?.ok)throw pend('arquivo local da biblioteca ausente');
 if(await sha(await r.blob())!==LIB_SHA256)throw pend('o arquivo da biblioteca não confere com o SHA-256 registrado');
 return import(LIB)}
async function adjust(f,id,p){
 const gl=document.createElement('canvas').getContext('webgl2');let motivo='contexto WebGL2 indisponível';
 if(gl)try{return await adjustWith(f,id,p,gl.canvas,gl)}catch(e){if(!e.webgl)throw e;motivo=e.message}
 return {...await adjustWith(f,id,p,null,null),falhaWebGL2:motivo}}
const glFail=m=>Object.assign(Error(m),{webgl:true});
async function adjustWith(f,id,p,c,gl){
 let bm,big,result;
 try{bm=await createImageBitmap(await load(f));const W=bm.width,H=bm.height,max=gl?gl.getParameter(gl.MAX_TEXTURE_SIZE):null,T=Math.min(2048,max||2048),expected=samples(bm,1.25);
  big=el('canvas',{width:W,height:H});const ctx=big.getContext('2d');if(!ctx)throw Error('Sem memória para o canvas de saída');
  let pr,uh,blocks=0;
  if(gl){
  pr=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw glFail('Shader: '+gl.getShaderInfoLog(sh));gl.attachShader(pr,sh)}
  gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw glFail(gl.getProgramInfoLog(pr));gl.useProgram(pr);uh=gl.getUniformLocation(pr,'h');
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
  for(let y=0;y<H;y+=T)for(let x=0;x<W;x+=T){const w=Math.min(T,W-x),h=Math.min(T,H-y),part=await createImageBitmap(bm,x,y,w,h);c.width=w;c.height=h;
   if(gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h)throw glFail('O navegador reduziu o bloco WebGL');
   gl.viewport(0,0,w,h);gl.uniform1i(uh,h);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,part);part.close();gl.drawArrays(gl.TRIANGLES,0,3);
   const e=gl.getError();if(gl.isContextLost()||e)throw glFail('Falha no WebGL '+e);ctx.drawImage(c,x,y);blocks++;await wait(0)}
  }else{const part=el('canvas'),px=part.getContext('2d',{willReadFrequently:true});if(!px)throw Error('Sem canvas 2D');
   for(let y=0;y<H;y+=T)for(let x=0;x<W;x+=T){const w=Math.min(T,W-x),h=Math.min(T,H-y);part.width=w;part.height=h;px.fillStyle='#000';px.fillRect(0,0,w,h);px.drawImage(bm,x,y,w,h,0,0,w,h);
    const data=px.getImageData(0,0,w,h),d=data.data;for(let k=0;k<d.length;k+=4){d[k]*=1.25;d[k+1]*=1.25;d[k+2]*=1.25}ctx.putImageData(data,x,y);blocks++;await wait(0)}
   part.width=part.height=1}
  bm.close();bm=null;
  const blob=await new Promise(r=>big.toBlob(r,'image/jpeg',.92));if(!blob)throw Error('Falha ao gerar JPEG');big.width=big.height=0;
  result=await createImageBitmap(blob);if(result.width!==W||result.height!==H)throw Error('Dimensões da saída diferentes');
  const diff=Math.max(...samples(result,1).flatMap((m,i)=>m.map((v,k)=>Math.abs(v-expected[i][k]))));if(diff>8)throw Error('Conteúdo da saída não confere (desvio '+diff.toFixed(1)+')');
  const s=await store(blob,`T17-ajuste-${Date.now()}.jpg`,id);if(!await verify(s))throw Error('Saída salva não confere');
  const k=640/Math.max(W,H),view=el('canvas',{width:Math.round(W*k),height:Math.round(H*k)},p);view.getContext('2d').drawImage(result,0,0,view.width,view.height);
  return {metodo:gl?'WebGL2 em blocos':'canvas 2D na CPU (alternativa)',largura:W,altura:H,texturaMax:max,blocos:blocks,desvioMaximo:+diff.toFixed(1),saida:s.name,observacaoTecnica:'A cópia JPEG não mantém os metadados da foto',...(W*H<45e6?{falha:'Processou, mas a foto tem menos de 50 MP'}:{})}
 }finally{bm?.close();result?.close();if(big)big.width=big.height=0;if(c)c.width=c.height=1;gl?.getExtension('WEBGL_lose_context')?.loseContext()}}
const T={
T01:['Identificação','Confira os dados e toque em Registrar.',(p,id)=>{const f={};for(const [k,l] of [['modelo','Modelo'],['android','Versão do Android'],['chrome','Versão do Chrome']]){el('div',{textContent:l},p);f[k]=el('input',{type:'text',value:S.device?.[k]||''},p)}
 navigator.userAgentData?.getHighEntropyValues(['model','platformVersion','fullVersionList']).then(d=>{f.modelo.value||=d.model;f.android.value||=d.platformVersion;f.chrome.value||=d.fullVersionList?.find(x=>/Chrome/.test(x.brand))?.version||''});
 btn(p,'Registrar',()=>run(id,async()=>{S.device={modelo:f.modelo.value,android:f.android.value,chrome:f.chrome.value};return {...(f.modelo.value&&f.android.value&&f.chrome.value?{}:{falha:'Preencha modelo, Android e Chrome'}),...S.device,userAgent:navigator.userAgent,memoriaAprox_GB:navigator.deviceMemory,nucleos:navigator.hardwareConcurrency,tela:[screen.width,screen.height,devicePixelRatio]}}))}],
T02:['Instalação e offline','Menu do Chrome, Instalar app. Feche, ative o modo avião, abra pelo ícone e toque em Verificar.',(p,id)=>btn(p,'Verificar',()=>run(id,async()=>{const o={serviceWorker:!!navigator.serviceWorker?.controller,instalado:matchMedia('(display-mode: standalone)').matches,online:navigator.onLine};if(!o.serviceWorker||!o.instalado||o.online)o.falha='Verifique pelo app instalado e em modo avião';return o}))],
T03:['Permissões','Primeiro toque em Pedir e negue. Libere no cadeado do endereço (ou nas configurações do app) e peça de novo.',(p,id)=>btn(p,'Pedir câmera e microfone',()=>run(id,async()=>{
 const query=async()=>{const o={};for(const n of ['camera','microphone']){if(!navigator.permissions?.query){o[n]='API de consulta ausente';continue}try{o[n]=(await navigator.permissions.query({name:n})).state}catch(e){o[n]='consulta não suportada ('+e.name+')'}}return o};
 const out={permissao:{antes:await query()},resultado:{}},bad=[];
 for(const [n,c] of [['camera',{video:true}],['microfone',{audio:true}]])try{await media(c);out.resultado[n]='fluxo obtido';stopCam()}catch(e){out.resultado[n]=e.name+': '+e.message;bad.push(e.name)}
 out.permissao.depois=await query();if(bad.length)out.erro=bad.join(', ')+': acesso não obtido';return out}))],
T04:['Lista de câmeras','Liste, abra uma por vez e descreva o que vê. O nome da câmera não prova qual lente é.',(p,id)=>{const box=el('div',{});btn(p,'Listar câmeras',()=>run(id,async()=>{await media({video:true});stopCam();cams=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');box.textContent='';
  cams.forEach((c,i)=>{const d=el('div',{},box);let opened;btn(d,`Abrir ${i+1}: ${c.label}`,()=>run(id,async()=>{camId=c.deviceId;const t=await open(p);opened={camera:i+1,nome:c.label,id:c.deviceId.slice(0,8),config:clean(t.getSettings()),capacidades:clean(t.getCapabilities?.())};return opened}),'alt');
   const sel=el('select',{},d);['O que esta câmera mostra?','traseira principal','traseira ultrawide (bem mais aberta)','traseira macro (foca muito perto)','frontal','repetida','não sei'].forEach(x=>el('option',{textContent:x},sel));sel.onchange=()=>log(id,{soUsuario:true,camera:i+1,nome:c.label,descricaoDoUsuario:sel.value,abertaNestaSessao:!!opened})});
  return {...(cams.length?{}:{falha:'Nenhuma câmera listada'}),quantidade:cams.length,nomes:cams.map(c=>c.label)}}));p.append(box);btn(p,'Fechar câmera',closeCam,'alt')}],
T05:['Resoluções e quadros','Escolha a câmera (liste no T04) e toque em Medir. Aponte para algo em movimento, com boa luz.',(p,id)=>{camSelect(p);btn(p,'Medir',()=>run(id,async()=>{const out=[];for(const [w,h] of [[1280,720],[1920,1080],[3840,2160]])for(const q of [30,60]){const r={pedido:`${w}x${h}@${q}`};if(document.hidden)throw new DOMException('Teste interrompido ao sair da página','AbortError');try{const t=await open(p,{width:{ideal:w},height:{ideal:h},frameRate:{ideal:q}}),s=t.getSettings();const g=gen;await wait(700);Object.assign(r,{obtido:`${s.width}x${s.height}@${s.frameRate}`,qpsMedido:await fps(video(p))});if(g!==gen)throw new DOMException('Fluxo encerrado','AbortError')}catch(e){if(e.name==='AbortError')throw e;Object.assign(r,err(e))}out.push(r)}stopCam();const ok=out.some(r=>!r.erro);return {camera:camId.slice(0,8)||'padrão',medidas:out,...(ok?{}:{erro:'Nenhuma combinação abriu'})}}))}],
T06:['Controles','Abra a câmera, mexa em cada controle e anote abaixo quais mudaram a imagem.',(p,id)=>{camSelect(p);const box=el('div',{});btn(p,'Abrir controles',()=>run(id,async()=>{const t=await open(p),c=t.getCapabilities?.()||{};box.textContent='';const found=[];
  for(const k of ['torch','zoom','focusMode','focusDistance','exposureMode','exposureCompensation','exposureTime','iso','whiteBalanceMode','colorTemperature']){const x=c[k];if(x===undefined||x===false)continue;found.push(k);el('div',{textContent:k},box);
   const set=v=>t.readyState!=='live'?alert('A câmera foi fechada. Toque em Abrir controles de novo.'):t.applyConstraints({advanced:[{[k]:v}]}).then(()=>log(id,{controle:k,pedido:v,obtido:t.getSettings()[k]})).catch(e=>log(id,{controle:k,...err(e)}));
   if(x===true||k==='torch'){let on=false;btn(box,'Ligar ou desligar',()=>set(on=!on),'alt')}else if(Array.isArray(x)){const s=el('select',{},box);x.forEach(o=>el('option',{textContent:o},s));s.onchange=()=>set(s.value)}else{const s=el('input',{type:'range',min:x.min,max:x.max,step:x.step||'any',value:t.getSettings()[k]??x.min},box);s.onchange=()=>set(+s.value)}}
  return {declarados:found,...(found.length?{}:{falha:'Nenhum controle declarado por esta câmera'})}}));p.append(box);btn(p,'Fechar câmera',closeCam,'alt')}],
T07:['Foto no app e nativa','Fotografe a mesma cena pelos dois botões e compare os arquivos na Galeria.',(p,id)=>{camSelect(p);btn(p,'Abrir prévia',()=>run(id,async()=>{await open(p)}),'alt');
 btn(p,'Fotografar no app',()=>run(id,async()=>{let t=stream?.getVideoTracks()[0];if(!t||t.readyState!=='live'||(camId&&t.getSettings().deviceId!==camId))t=await open(p,{width:{ideal:4096},height:{ideal:3072}});
  const out={caminho:'app',apiImageCapture:'ImageCapture' in window,apiTakePhoto:!!window.ImageCapture?.prototype.takePhoto};let b;
  let want;const limit=q=>Promise.race([q,wait(15000).then(()=>{throw new DOMException('takePhoto não respondeu em 15 s','TimeoutError')})]);
  if(out.apiTakePhoto)try{const ic=new ImageCapture(t),c=await ic.getPhotoCapabilities().catch(()=>({})),o=c.imageWidth&&c.imageHeight?{imageWidth:c.imageWidth.max,imageHeight:c.imageHeight.max}:{};b=await limit(ic.takePhoto(o));await photoMeta(b);if(o.imageWidth)want=[o.imageWidth,o.imageHeight];out.metodo='ImageCapture.takePhoto'}catch(e){b=null;out.falhaTakePhoto=e.name+': '+e.message}
  if(!b){const v=video(p);if(v.srcObject!==stream){v.srcObject=stream;await v.play()}if(!v.videoWidth)throw Error('Prévia sem imagem');want=[v.videoWidth,v.videoHeight];const c=el('canvas',{width:v.videoWidth,height:v.videoHeight});c.getContext('2d').drawImage(v,0,0);b=await new Promise(r=>c.toBlob(r,'image/jpeg',.95));c.width=0;if(!b)throw Error('Canvas não gerou a foto');out.metodo='quadro do vídeo em canvas (resolução da prévia)'}
  const s=await store(b,`T07-app-${Date.now()}.${b.type==='image/png'?'png':'jpg'}`,id);stopCam();const m=await photoMeta(b);if(!await verify(s))throw Error('Foto salva não confere');
  if(want){out.dimensoesPedidas=want.join('x');out.dimensoesConferem=String([m.largura,m.altura].sort())===String([...want].sort());if(!out.dimensoesConferem){if(out.metodo.startsWith('ImageCapture'))out.notaDimensoes='O navegador entregou um tamanho diferente do pedido; confira a resolução obtida';else out.falha='Dimensões diferentes das da prévia'}}return {...out,arquivo:s.name,...m}}));
 input(p,'Câmera do celular:','image/*',f=>{if(!recording)stopCam();importFile(id,{caminho:'nativa'})(f)},true)}],
T08:['Microfone','Grave e fale por 5 segundos. Ouça. Repita com fone com microfone, se tiver.',(p,id)=>btn(p,'Gravar 5 segundos',()=>run(id,()=>record(p,id,{audioOnly:true,seconds:5})))],
T09:['Vídeo curto','Grava 30 segundos. Pause e retome uma vez, depois assista.',(p,id)=>btn(p,'Gravar',()=>run(id,()=>record(p,id,{seconds:30})))],
T10:['Vídeo longo','Grava 10 minutos com a tela ligada e esta página aberta. Comece fora da tomada e anote a temperatura no início e no fim.',(p,id)=>{tempUI(p);btn(p,'Gravar 10 minutos',()=>run(id,()=>record(p,id,{seconds:600})))}],
T11:['Interrupção','O Chrome não garante gravação com a tela bloqueada ou em segundo plano. Grave, bloqueie 10 s, volte, troque de app, volte e pare. Depois repita fechando o Chrome à força.',(p,id)=>btn(p,'Gravar',()=>run(id,()=>record(p,id)))],
T12:['Armazenamento','Crie o arquivo de prova, reinicie o celular, volte e verifique.',(p,id)=>{btn(p,'Criar arquivo de prova',()=>run(id,async()=>{const d=new Uint8Array(5<<20);for(let i=0;i<d.length;i+=65536)crypto.getRandomValues(d.subarray(i,i+65536));const f=await store(new Blob([d],{type:'application/octet-stream'}),`T12-prova-${Date.now()}.bin`,id);const ok=await verify(f);return {criado:f.name,identico:ok,...(ok?{}:{falha:'Arquivo diferente'})}}));
 btn(p,'Verificar todos',()=>run(id,async()=>{const r=[];for(const f of S.files){try{r.push({arquivo:f.name,criado:f.date,identico:await verify(f)})}catch(e){r.push({arquivo:f.name,...err(e)})}}if(!r.length)throw Error('Nenhum arquivo para verificar');return {verificacao:r,...(r.every(x=>x.identico)?{}:{falha:'Há arquivo diferente ou ilegível'})}}),'alt')}],
T13:['Espaço e persistência','Pede ao Chrome para não apagar os dados sozinho. Isso não protege contra limpeza manual.',(p,id)=>btn(p,'Pedir persistência',()=>run(id,async()=>{const antes=await navigator.storage.persisted(),concedida=await navigator.storage.persist(),e=await navigator.storage.estimate();return {antes,concedida,usado_MB:Math.round(e.usage/1e6),cota_MB:Math.round(e.quota/1e6)}}))],
T14:['Salvar e compartilhar','Escolha um arquivo, salve numa pasta, abra na Galeria e depois compartilhe.',(p,id)=>{const g=pick(p,'');btn(p,'Salvar na pasta',()=>run(id,async()=>saveOut(g())));btn(p,'Compartilhar',()=>run(id,async()=>{const f=g();await share(await load(f),f.name);return {compartilhamentoAberto:true}}),'alt')}],
T15:['Importação','Importe, um por vez: JPEG, HEIF/HEIC, vídeo da câmera e vídeo em câmera lenta.',(p,id)=>input(p,'Arquivo:','image/*,video/*',importFile(id))],
T16:['Codecs e exportação','PENDENTE até converter de verdade neste aparelho (H.264 e AAC). Escolha um MP4 com áudio, de 10 s ou mais, em 1080p. Depois salve o resultado (T14) e ouça fora do app.',(p,id)=>{tempUI(p);const g=pick(p,'video');btn(p,'Cortar 10 s e exportar',()=>run(id,async()=>{const f=g(),mon=await monitor(),t0=performance.now();let out={entrada:f.name};
  try{if(!await verify(f))throw Error('Original não confere antes do teste');
   const names=['VideoEncoder','AudioEncoder','VideoDecoder','AudioDecoder'];out.apisAusentes=names.filter(n=>!(n in window));out.declarado={};
   for(const [n,cfg] of [['VideoEncoder',{codec:'avc1.640028',width:1920,height:1080,bitrate:8e6,framerate:30}],['AudioEncoder',{codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:128000}]]){
    if(!(n in window)){out.declarado[cfg.codec]='não consultado: API ausente';continue}try{out.declarado[cfg.codec]=(await window[n].isConfigSupported(cfg)).supported?'codec suportado':'codec não suportado'}catch(e){out.declarado[cfg.codec]='consulta falhou: '+e.name}}
   if(out.apisAusentes.length){out.categoria='API ausente';throw new DOMException('APIs ausentes: '+out.apisAusentes.join(', '),'NotSupportedError')}
   if(Object.values(out.declarado).includes('codec não suportado')){out.categoria='codec não suportado';throw new DOMException('O navegador não codifica H.264 ou AAC','NotSupportedError')}
   const M=await library(),read=async b=>{const i=new M.Input({source:new M.BlobSource(b),formats:M.ALL_FORMATS}),v=await i.getPrimaryVideoTrack(),a=await i.getPrimaryAudioTrack();return {i,v:v&&await(v.getCodec?.()??v.codec),a:a&&await(a.getCodec?.()??a.codec),d:await i.computeDuration()}};
   const src=await load(f),orig=await probe(src,p),inp=await read(src);out.entradaMedida={largura:orig.largura,altura:orig.altura,duracao_s:orig.duracao_s};
   const o=new M.Output({format:new M.Mp4OutputFormat(),target:new M.BufferTarget()});
   const c=await M.Conversion.init({input:inp.i,output:o,trim:{start:0,end:Math.min(10,inp.d)},video:{codec:'avc',forceTranscode:true},audio:{codec:'aac',forceTranscode:true}});
   out.faixasDescartadas=c.discardedTracks.map(d=>d.reason);if(!c.isValid||c.discardedTracks.length)throw Error('Conversão inválida');await c.execute();
   if(!o.target.buffer?.byteLength)throw Error('Nenhum arquivo de saída');
   const blob=new Blob([o.target.buffer],{type:'video/mp4'});
   if(String.fromCharCode(...new Uint8Array(await blob.slice(4,8).arrayBuffer()))!=='ftyp')throw Error('Saída não é um MP4');
   const r=await read(blob),m=await probe(blob,p),want=Math.min(10,inp.d);
   let som=null;if(inp.a){const ac=new AudioContext();try{const a=await ac.decodeAudioData(await blob.arrayBuffer());let pico=0;for(const x of a.getChannelData(0))pico=Math.max(pico,Math.abs(x));som={duracao_s:+a.duration.toFixed(2),pico:+pico.toFixed(3)}}finally{ac.close()}}
   out.validacao={video:r.v,audio:r.a,duracao_s:+r.d.toFixed(2),largura:m.largura,altura:m.altura,qps:m.qpsMedidoNaReproducao,entradaTinhaAudio:!!inp.a,audioDecodificado:som};
   if(r.v!=='avc'||(inp.a&&r.a!=='aac')||Math.abs(r.d-want)>.5||(inp.a&&Math.abs(som.duracao_s-want)>.5)||!m.largura||!m.qpsMedidoNaReproducao)throw Error('Saída gerada não passou na validação');
   const s=await store(blob,`T16-export-${Date.now()}.mp4`,id);if(!await verify(s))throw Error('Saída salva não confere');out.saida=s.name;
   if(!inp.a)out.falha='Entrada sem áudio: AAC não foi testado';else if(inp.d<10||Math.min(orig.largura,orig.altura)<1080)out.falha='Entrada menor que 10 s ou que 1080p'}catch(e){out.categoria??=e.name==='Pendente'?'pendente':'erro de execução';Object.assign(out,err(e))}
  out.originalIdentico=await verify(f).catch(()=>false);if(!out.originalIdentico)out.falha='Original não confere';out.tempo_s=Math.round((performance.now()-t0)/1000);out.amostras=await mon.stop();return out}))}],
T17:['Imagem em 50 MP','Importe no T15 ou T07 uma foto de 50 MP. O ajuste clareia a foto e grava uma cópia.',(p,id)=>{const g=pick(p,'image');btn(p,'Aplicar ajuste e exportar',()=>run(id,async()=>{const f=g(),mon=await monitor(),t0=performance.now();let out={entrada:f.name};
  try{if(!await verify(f))throw Error('Original não confere antes do teste');Object.assign(out,await adjust(f,id,p))}catch(e){Object.assign(out,err(e))}
  out.originalIdentico=await verify(f).catch(()=>false);if(!out.originalIdentico)out.falha='Original não confere';out.tempo_s=Math.round((performance.now()-t0)/1000);out.amostras=await mon.stop();return out}))}],
T18:['Sensores e sistema','Toque em cada botão. Ao testar o nível, incline o celular.',(p,id)=>{const a=(l,fn)=>btn(p,l,()=>run(id,fn));
 a('Nível',async()=>{const v=[];const h=e=>{if(e.beta!=null)v.push([Math.round(e.beta),Math.round(e.gamma)])};addEventListener('deviceorientation',h);await wait(4000);removeEventListener('deviceorientation',h);return {sensor:'orientação',...(v.length?{}:{falha:'Sem leituras'}),leituras:v.length,primeira:v[0],ultima:v.at(-1)}});
 a('Vibrar',async()=>{const ok=navigator.vibrate?.(500)??false;return {sensor:'vibração',aceito:ok,...(ok?{}:{falha:'Vibração não aceita'})}});
 a('Localização',()=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(g=>ok({sensor:'localização',precisao_m:Math.round(g.coords.accuracy)}),e=>no(Error(e.message)),{timeout:20000})));
 a('Tela acesa',async()=>{const l=await navigator.wakeLock.request('screen');alert('Não toque na tela por 2 minutos e veja se ela apaga. Depois toque em OK.');const ativo=!l.released;await l.release();return {sensor:'tela acesa',aindaAtivo:ativo,...(ativo?{}:{falha:'O bloqueio de tela foi liberado durante o teste'})}})}]
};
/* T16 só deixa de ser PENDENTE com uma saída real validada nesta versão */
const t16Done=()=>res('T16').log.some(x=>x.versao===V&&x.saida&&!x.erro&&!x.falha);
function paint(id){const d=$('#d'+id),r=res(id),last=r.log.at(-1);if(id==='T16')$('summary',d).firstChild.textContent='T16 Codecs e exportação'+(t16Done()?'':' (PENDENTE)');$('summary span',d).textContent=r.status;$('pre',d).textContent=last?JSON.stringify(last,null,1):'Sem execução.';
 const [ok,no,nt]=d.querySelectorAll('.st button');const ex=r.log.filter(x=>!x.soUsuario),e=ex.at(-1);ok.disabled=!ex.some(x=>!x.erro&&!x.falha);no.disabled=!e||/NotAllowed|Abort|Interrompido|Pendente/.test(e.erro||'');
 [ok,no,nt].forEach(b=>b.className=b.textContent.toLowerCase()===r.status?'on':'alt')}
for(const [id,[title,help,build]] of Object.entries(T)){const d=el('details',{id:'d'+id},$('#testes'));el('summary',{textContent:`${id} ${title}`},d);el('span',{},d.firstChild);el('p',{textContent:help},d);
 build(el('div',{id:'b'+id},d),id);el('pre',{},d);const st=el('div',{className:'st'},d);el('div',{textContent:'Depois de conferir, marque o resultado:'},st);
 for(const s of ['Disponível','Indisponível','Não testado'])btn(st,s,()=>{res(id).status=s.toLowerCase();res(id).marcado=now();save();paint(id)});
 const o=el('textarea',{placeholder:'Sua observação (ou o motivo)',value:res(id).obs},d);o.oninput=()=>{res(id).obs=o.value;save()};paint(id)}
function gate(){const p=$('#porta');p.textContent='';el('b',{textContent:'Endereço desta instalação: '},p);el('div',{textContent:HERE},p);
 if(S.addr===HERE)return el('p',{textContent:'Confirmado. Não renomeie o usuário nem o repositório no GitHub.'},p);
 el('p',{textContent:'Os arquivos ficarão presos a este endereço. Anote-o no LEIA-ME e confirme só se ele for o definitivo.'},p);btn(p,'É o endereço definitivo',()=>{S.addr=HERE;S.addrDate=now();save();gate()})}
const DECL=['falhaWebGL2','capacidades','config','declarado','declarados','permissao','apisAusentes','apiImageCapture','apiTakePhoto','userAgent','memoriaAprox_GB','nucleos','texturaMax'],USER=['descricaoDoUsuario','modelo','android','chrome'];
function report(){const observados=[],declarados=[],doUsuario=[],naoTestados=[];
 for(const [id,[nome]] of Object.entries(T)){const r=res(id);
  for(const x of r.log){const {quando,versao,soUsuario,...rest}=x,o={},d={},u={};for(const [k,v] of Object.entries(rest))(DECL.includes(k)?d:USER.includes(k)?u:o)[k]=v;
   if(o.amostras){const t=o.amostras.filter(a=>a.temperatura&&(a.temperatura.sensacao!=='não anotada'||a.temperatura.celsius)).map(a=>({quando:a.quando,...a.temperatura}));if(t.length)u.temperaturas=t;o.amostras=o.amostras.map(({temperatura,...a})=>a)}
   const base={id,quando,versao};if(soUsuario){doUsuario.push({...base,...u,camera:o.camera,nomeInformado:o.nome});continue}
   if(Object.keys(o).length)observados.push({...base,...o});if(Object.keys(d).length)declarados.push({...base,...d});if(Object.keys(u).length)doUsuario.push({...base,...u})}
  if(r.marcado||r.obs)doUsuario.push({id,estadoMarcado:r.status,marcadoEm:r.marcado||null,observacao:r.obs});
  if(r.status==='não testado')naoTestados.push({id,nome,motivo:!r.log.length?'sem execução':r.log.at(-1).erro||r.log.at(-1).falha||'executado, sem sua marcação'})}
 return new Blob([JSON.stringify({gerado:now(),versao:V,endereco:HERE,enderecoConfirmado:S.addrDate||null,aparelho:S.device||null,
  estados:Object.entries(T).map(([id,[nome]])=>({id,nome,estado:res(id).status,entradasDescartadas:res(id).descartados||0})),
  conversaoT16:t16Done()?'saída validada neste aparelho':'PENDING',
  resultadosObservados:observados,declaradosPeloNavegador:declarados,verificacoesDoUsuario:doUsuario,recursosNaoTestados:naoTestados,
  arquivos:S.files.map(f=>({nome:f.name,tipo:f.type,bytes:f.size,partes:f.parts.length,completo:f.complete,copiaExternaConfirmada:f.external}))},null,1)],{type:'text/plain'})}
$('#exportar').onclick=()=>download(report(),`fotonca-relatorio-${now().slice(0,10)}.txt`);
$('#enviar').onclick=()=>share(report(),'fotonca-relatorio.txt').catch(e=>alert(err(e).erro));
function problem(){if(canSave)return;const p=$('#porta');p.textContent='';
 el('p',{textContent:corrupt?'O registro salvo está danificado. Nada foi sobrescrito e os testes estão bloqueados.':'O navegador bloqueou o armazenamento local. Os testes estão bloqueados.'},p);if(!corrupt)return;
 btn(p,'Baixar o registro danificado',()=>download(new Blob([corrupt]),'fotonca-registro-danificado.txt'));
 btn(p,'Guardar uma cópia e começar registro novo',()=>{try{localStorage.setItem(K+'-danificado-'+Date.now(),corrupt);canSave=true;corrupt=null;save();location.reload()}catch(e){warn('Não foi possível guardar a cópia: '+e.name)}},'alt')}
async function offerOrphans(){try{const g=await orphans(),n=Object.keys(g).length;if(!n)return;const box=el('div',{className:'box aviso'},null);$('#arquivos').before(box);el('p',{textContent:`${n} arquivo(s) com partes sem registro.`},box);btn(box,'Recuperar',async()=>{if(S.running)return alert('Aguarde o teste terminar.');try{await recover(g);box.remove()}catch(e){alert(err(e).erro)}})}catch(e){warn('Não consegui ler o armazenamento de arquivos: '+e.name)}}
function updates(){const sw=navigator.serviceWorker;if(!sw)return;let asked=false;sw.addEventListener('controllerchange',()=>{if(asked)location.reload()});
 sw.register('sw.js',{updateViaCache:'none'}).then(reg=>{let shown=false;const offer=()=>{if(shown||!reg.waiting||!sw.controller)return;shown=true;const u=$('#atualizar');el('span',{textContent:'Há uma versão nova. '},u);
   btn(u,'Atualizar agora',()=>{if(S.running)return alert('Termine o teste antes.');asked=true;reg.waiting.postMessage('atualizar')});u.hidden=false};
  offer();reg.addEventListener('updatefound',()=>reg.installing.addEventListener('statechange',offer));reg.update().catch(()=>{})}).catch(e=>warn('Sem modo offline: '+e.message))}
function start(){
 for(const d of document.querySelectorAll('#testes details'))d.addEventListener('toggle',()=>{if(!d.open&&!recording&&stream&&d.contains($('video.live',d)))stopCam()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!recording)stopCam()});addEventListener('pagehide',()=>{if(!recording)stopCam()});
 gate();problem();files();updates();offerOrphans();
 if(S.running){const id=S.running;S.running=null;log(id,{erro:'Interrompido: a página fechou durante este teste',arquivosIncompletos:S.files.filter(f=>!f.complete).map(f=>({nome:f.name,partes:f.parts.length,bytes:f.size}))});
  $('#d'+id).open=true;alert('O teste '+id+' foi interrompido. As partes já gravadas estão em Arquivos guardados.')}}
/* uma só janela por vez, para que duas não sobrescrevam o registro */
if(navigator.locks)navigator.locks.request(K,{ifAvailable:true},lock=>{if(!lock){document.querySelector('main').textContent='O diagnóstico já está aberto em outra aba ou no app instalado. Feche a outra janela e recarregue.';return}start();return new Promise(()=>{})});
else start();

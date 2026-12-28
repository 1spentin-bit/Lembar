'use strict';
let who='',revision=0,baseline,changed=false,pins=new Set(),purge=new Set(),statusText='Menghubungkan',pendingInstall,serverBusy=false,debounce,edits=0;
let entriesText={},pdfDoc,filesDB,swOK=false,cacheOK=true;
const copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function setStatus(label,state='ok'){
 statusText=label;let btn=$('syncBtn');btn.dataset.state=state;btn.title=label;btn.innerHTML=icon(state==='wait'?'sync':state==='ok'?'cloud':'device')+'<span>'+esc(label)+'</span>';
}
function persist(){
 if(!who)return;
 try{
  localStorage.setItem('lembar:'+who,JSON.stringify({revision,baseline,catalog:data,changed,pins:[...pins],purge:[...purge]}));
  localStorage.setItem('lembar-owner',who);
  cacheOK=true
 }catch{cacheOK=false;setStatus('Memori penuh','issue')}
}
function cacheChange(){
 edits++;changed=true;persist();clearTimeout(debounce);
 if(!navigator.onLine){setStatus('Offline','issue');return}
 setStatus('Menyimpan','wait');debounce=setTimeout(()=>synchronize(),400)
}
function combine(original,mine,other){
 const result=copy(other);
 for(const key of ['size','sort','list','dark','sans'])if(mine[key]!==original[key])result[key]=mine[key];
 for(const key of ['books','cabinets']){
  let prev=new Map(original[key].map(x=>[x.id,x])),local=new Map(mine[key].map(x=>[x.id,x])),out=[];
  for(let r of other[key]){
   let p=prev.get(r.id),l=local.get(r.id);
   if(!p){out.push(r);continue}
   if(!l)continue;
   let merged={...r};
   for(let prop of Object.keys(l)){
    if(same(p[prop],l[prop]))continue;
    if(prop==='marks'){
     merged.marks=[...new Set([...r.marks.filter(i=>!p.marks.includes(i)||l.marks.includes(i)),...l.marks.filter(i=>!p.marks.includes(i))])].sort((a,b)=>a-b)
    }else if(!['pos','offset','done','read'].includes(prop)||r.read===p.read||l.read>=r.read)merged[prop]=l[prop]
   }
   out.push(merged)
  }
  let ids=new Set(out.map(x=>x.id));
  result[key]=[...mine[key].filter(x=>!prev.has(x.id)&&!ids.has(x.id)),...out]
 }
 let exists=new Set(['inbox',...result.cabinets.map(c=>c.id)]);
 for(let b of result.books)if(!exists.has(b.cab))b.cab='inbox';
 return result
}
async function api(url,init={}){
 const response=await fetch(url,{cache:'no-store',redirect:'error',...init});
 if(!response.ok){let e=new Error('HTTP '+response.status);e.status=response.status;throw e}
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Login');
 return response.json()
}
function reconcile(remote){
 if(remote.owner!==who)throw Error('Akun berubah');
 if(remote.same||revision===remote.rev)return;
 if(!remote.catalog)throw Error('Koleksi tidak tersedia');
 let fresh=changed?combine(baseline,data,remote.catalog):copy(remote.catalog);
 baseline=copy(remote.catalog);revision=remote.rev;
 if(current){
  const index=fresh.books.findIndex(x=>x.id===current.id);
  if(index>=0){
   let state={pos:current.pos,offset:current.offset,read:current.read,done:current.done};
   Object.assign(current,fresh.books[index],state);fresh.books[index]=current;updateMark()
  }else{current=null;readingToken++;releasePDF();$('reader').hidden=true;$('library').hidden=false;toast('Buku dihapus di perangkat lain.')}
 }
 data=fresh;changed=!same(baseline,data);
 if(cabId&&!lookup(cabId))cabId='';
 for(let id of pins)if(!find(id)){pins.delete(id);localFile(id,'delete').catch(()=>{})}
 if(!current){theme();render()}persist()
}
function writeHeads(){return {'X-Lembar':'sync','X-Owner':encodeURIComponent(who)}}
async function synchronize(manual=false){
 if(serverBusy||!who)return;
 if(!navigator.onLine){setStatus('Offline','issue');if(manual)toast('Sambungkan internet untuk menyinkronkan.');return}
 if(!manual&&!changed&&(current||!$('dim').hidden))return;
 serverBusy=true;
 if(manual||changed)setStatus('Menyelaraskan','wait');
 try{
  for(let retry=0;retry<4;retry++){
   if(!changed||retry){
    const state=await api('/api/library?rev='+revision);reconcile(state)
   }
   if(!changed)break;
   const sending=copy(data),serial=edits;
   try{
    const ack=await api('/api/library',{method:'PUT',headers:{...writeHeads(),'Content-Type':'application/json'},body:JSON.stringify({owner:who,rev:revision,catalog:sending}),keepalive:JSON.stringify(sending).length<27000});
    revision=ack.rev;baseline=sending;changed=serial!==edits;persist()
   }catch(e){if(e.status===409)continue;throw e}
   if(!changed)break
  }
  if(!changed){
   for(let id of [...purge])if(!find(id)){await api('/api/books/'+id,{method:'DELETE',headers:writeHeads()});purge.delete(id)}
   persist();if(cacheOK)setStatus('Tersinkron');if(manual)toast('Koleksi sudah disinkronkan.')
  }else setStatus('Tertunda','issue')
 }catch(e){setStatus(e.status===413?'Koleksi penuh':e.status===401||e.status===403?'Masuk ulang':'Tertunda','issue');if(manual)toast('Belum tersinkron. Periksa internet dan akun Anda.')}
 finally{serverBusy=false;if(changed&&navigator.onLine){clearTimeout(debounce);debounce=setTimeout(()=>synchronize(),6000)}}
}
function loginScreen(auth){
 loading(false);
 $('library').hidden=true;
 const section=document.createElement('section');section.className='login';
 section.innerHTML='<h1>Lembar</h1><p>'+(auth?'Masuk dengan akun ChatGPT yang sama untuk membuka koleksi Anda.':'Koleksi belum bisa diakses. Hubungkan perangkat ke internet dan coba lagi.')+'</p><a class="action" target="_top" href="'+(auth?'/signin-with-chatgpt?return_to=%2F':'/')+'">'+(auth?'Masuk dengan ChatGPT':'Coba lagi')+'</a>';
 document.body.appendChild(section)
}
async function startLibrary(){
 $('files').onchange=importFiles;
 if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{swOK=true}).catch(()=>{})
 }
 let state,cached;
 try{
  state=await api('/api/library');who=state.owner;
  if(!who)return loginScreen(true)
 }catch(e){
  if(e.status===401||e.status===403)return loginScreen(true);
  try{if(!navigator.onLine||location.pathname==='/offline.html')who=localStorage.getItem('lembar-owner')||''}catch{}
  if(!who)return loginScreen(navigator.onLine&&!e.status);
 }
 try{cached=JSON.parse(localStorage.getItem('lembar:'+who)||'null')}catch{}
 if(cached){
  data=cached.catalog;baseline=cached.baseline;changed=cached.changed;revision=cached.revision;
  pins=new Set(cached.pins);purge=new Set(cached.purge)
 }else if(state&&state.catalog){data=state.catalog;revision=state.rev;baseline=copy(data)}
 else if(state){baseline=copy(data);changed=true}
 else return loginScreen(false);
 if(state&&state.rev!==revision)reconcile(state);
 theme();render();$('library').hidden=false;loading(false);
 setStatus(state?'Tersinkron':'Offline',state?'ok':'issue');persist();
 if(state&&(changed||purge.size))synchronize();
 addEventListener('online',()=>synchronize());addEventListener('offline',()=>setStatus('Offline','issue'));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden||changed)synchronize()});
 setInterval(()=>{if(!document.hidden)synchronize()},18000)
}
function queueDelete(id){purge.add(id);pins.delete(id);localFile(id,'delete').catch(()=>{})}
function database(){
 if(!filesDB)filesDB=new Promise((ok,bad)=>{
  let request=indexedDB.open('lembar-books',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('files');
  request.onsuccess=()=>ok(request.result);request.onerror=()=>bad(request.error)
 });
 return filesDB
}
async function localFile(id,method='get',file){
 let db=await database();
 return new Promise((ok,bad)=>{
  const tx=db.transaction('files',method==='get'?'readonly':'readwrite'),store=tx.objectStore('files'),key=who+'/'+id;
  const req=method==='put'?store.put(file,key):store[method](key);
  tx.oncomplete=()=>ok(req.result);tx.onabort=tx.onerror=()=>bad(tx.error)
 })
}
async function bookFile(b){
 let cached=await localFile(b.id).catch(()=>null);
 if(cached)return cached;
 if(!navigator.onLine)throw Error('Simpan buku ini di perangkat saat online terlebih dahulu.');
 const r=await fetch('/api/books/'+b.id,{redirect:'error',cache:'no-store'});
 if(!r.ok||!r.headers.get('Content-Type')?.includes('application/octet-stream'))throw Error('Buku belum bisa diunduh. Periksa koneksi dan akun Anda.');
 return r.blob()
}
async function togglePin(b){
 busy('Menyiapkan salinan…');
 try{
  if(pins.has(b.id)){await localFile(b.id,'delete');pins.delete(b.id);toast('Salinan dihapus dari perangkat ini. Buku tetap ada di akun.')}
  else{
   await localFile(b.id,'put',await bookFile(b));pins.add(b.id);
   if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{});
   toast(swOK?'Buku tersimpan untuk dibaca offline.':'Berkas disimpan. Pembaca offline belum siap.')
  }
  persist();render()
 }catch(e){toast('Salinan gagal disimpan. Periksa koneksi dan ruang penyimpanan.')}
 finally{loading(false)}
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e});
function syncMenu(){
 panel('Perangkat & Sinkronisasi','<p class="statusNote"><b>'+esc(statusText)+'</b><br>'+data.books.length+' buku · '+pins.size+' salinan pribadi di perangkat ini</p><p>Buka tautan Lembar dengan akun ChatGPT yang sama di perangkat lain. Buku, lemari, penanda, dan posisi baca mengikuti akun.</p>'+item('syncNow','Sinkronkan sekarang','sync')+item('install','Tambahkan ke layar utama','device')+'<p>Untuk membaca tanpa internet, buka menu tiga titik pada buku dan pilih <b>Simpan di perangkat</b>. Simpan hanya di perangkat pribadi. Salinan tersedia selama data situs masih tersimpan.</p><p>'+(swOK?'Pembaca offline siap di perangkat ini.':'Pembaca offline belum siap. Izinkan penyimpanan situs dan buka di peramban utama.')+'</p>')
}
async function installWeb(){
 if(pendingInstall){closePanel();const evt=pendingInstall;pendingInstall=null;await evt.prompt();return}
 panel('Simpan Lembar','<p><b>Android</b><br>Buka di Chrome. Ketuk menu tiga titik, lalu pilih Tambahkan ke layar utama atau Instal aplikasi.</p><p><b>iPhone dan iPad</b><br>Buka di Safari. Ketuk Bagikan, lalu pilih Tambah ke Layar Utama.</p><p><b>Laptop</b><br>Gunakan ikon instal di bilah alamat jika tersedia, atau simpan halaman sebagai favorit.</p>')
}
async function loadPDF(file){
 const lib=await import('/vendor/pdf.min.mjs');
 lib.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.min.mjs';
 return lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,enableXfa:false,wasmUrl:new URL('/vendor/wasm/',location.origin).href,standardFontDataUrl:new URL('/vendor/standard_fonts/',location.origin).href,cMapUrl:new URL('/vendor/cmaps/',location.origin).href,cMapPacked:true}).promise
}
function releasePDF(){if(pdfDoc)pdfDoc.destroy().catch(()=>{});pdfDoc=null}
async function pdfCanvas(doc,i,width){
 let p=await doc.getPage(i+1),unit=p.getViewport({scale:1}),scale=Math.min(width/unit.width,Math.sqrt(6000000/(unit.width*unit.height))),v=p.getViewport({scale});
 let canvas=document.createElement('canvas');canvas.width=Math.ceil(v.width);canvas.height=Math.ceil(v.height);
 await p.render({canvas,viewport:v}).promise;p.cleanup();return canvas
}
async function paintPDF(i,token,offset){
 try{
  let c=await pdfCanvas(pdfDoc,i,Math.max(960,Math.min(2500,innerWidth*devicePixelRatio*zoom/100)));
  if(token!==readingToken||!current)return;
  $('page').replaceChildren(c);$('paper').scrollTop=offset
 }catch(e){if(token===readingToken)$('page').textContent='Halaman PDF ini tidak dapat ditampilkan.'}
}
async function prepareBook(b,initial,blob){
 if(b.kind==='story')return stories[+b.id.slice(1)].slice(2);
 const file=blob||await bookFile(b);
 if(b.kind==='pdf'){
  releasePDF();pdfDoc=await loadPDF(file);b.count=pdfDoc.numPages;return []
 }
 let arr;
 if(b.kind==='txt')arr=splitText(await file.text());
 else{
  let size=0;
  let zip=fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{
   if(!/\.(opf|html?|xhtml|xml)$/i.test(f.name))return false;
   size+=f.originalSize;if(size>24000000||f.originalSize>5500000)throw Error('EPUB terlalu besar.');return true
  }});
  entriesText=Object.create(null);
  try{for(let path in zip)entriesText[path]=new TextDecoder().decode(zip[path]);arr=epub(b,initial)}
  finally{entriesText={}}
 }
 if(!arr.length)throw Error('Tidak ada teks yang bisa dibaca.');b.count=arr.length;return arr
}
async function upload(id,blob){
 return api('/api/books/'+id,{method:'PUT',headers:{...writeHeads(),'X-Size':String(blob.size),'Content-Type':'application/octet-stream'},body:blob})
}
async function importFiles(){
 let files=Array.from($('files').files);$('files').value='';
 if(!files.length)return;
 if(!navigator.onLine)return toast('Hubungkan perangkat ke internet untuk mengunggah buku.');
 let added=0,errors=[],dest=lookup(importTo)?importTo:'inbox';
 for(const file of files){
  const kind=file.name.split('.').pop().toLowerCase();
  if(!['pdf','txt','epub'].includes(kind)||!file.size||file.size>(kind==='txt'?5:50)*1048576){errors.push(file.name+' • Periksa format dan ukuran berkas.');continue}
  busy('Menambahkan '+(added+errors.length+1)+' dari '+files.length+'…');
  const b={id:crypto.randomUUID(),title:file.name.replace(/\.[^.]+$/,'').slice(0,200),author:kind.toUpperCase()+' pribadi',kind,added:Date.now(),read:0,pos:0,marks:[],cab:dest};
  let ready=false;
  try{
   await prepareBook(b,true,file);ready=true;
   await upload(b.id,file);
   if(kind==='pdf'){
    try{let c=await pdfCanvas(pdfDoc,0,228),cover=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.82));if(cover&&cover.size<350000){await upload(b.id+'-cover',cover);b.thumb=true}}
    catch{}
   }
   if(!lookup(dest))b.cab=dest='inbox';
   data.books.unshift(b);data.sort=0;save();added++;
  }catch(e){errors.push(file.name+(ready?' • Unggahan gagal. Periksa koneksi dan ukuran berkas.':' • Buku tidak terbaca, terkunci, atau tidak didukung.'))}
  finally{releasePDF()}
 }
 loading(false);
 if(added){navigate('all',dest);await synchronize();toast(added+' buku masuk ke '+lookup(dest).name)}
 if(errors.length)panel('Berkas belum ditambahkan',errors.map(s=>'<p>'+esc(s)+'</p>').join(''))
}

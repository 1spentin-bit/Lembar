'use strict';
const $=id=>document.getElementById(id);
const paths={
 cloud:'M6 19a5 5 0 1 1-1-10 7 7 0 0 1 13.5 1 4.5 4.5 0 0 1 0 9H6Z M9 13l2 2 4-4',
 device:'M5 3h14v18H5ZM10 18h4',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 sync:'M4 12a8 8 0 0 1 14-5l2 3m0-6v6h-6M20 13a8 8 0 0 1-14 4l-2-3m0 6v-6h6',
 
 folder:'M2 6a2 2 0 0 1 2-2h5l2.5 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z M2 10h20',
 move:'M3 7V5a1 1 0 0 1 1-1h5l3 3h8a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2 M2 12h12m-4-4 4 4-4 4',
 inbox:'M3 14l3-10h12l3 10v6H3ZM3 14h5l1.5 2h5l1.5-2h5',
 school:'M2 8l10-5 10 5-10 5ZM6 10v6q6 5 12 0v-6m4-1v7',
 pages:'M6 3h11a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 18h15M8 3v15m3-10h5m-5 4h3',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM16 8l-2 6-6 2 2-6Z',
 
 book:'M12 6C9 3 5 3 2 4v15q5-2 10 1 5-3 10-1V4q-6-2-10 2v14',
 home:'M3 10l9-7 9 7v10q0 1-1 1h-5v-7H9v7H4q-1 0-1-1Z',
 shelf:'M4 4v16M8 4v16m4-14v14m4-16 5 15',
 mark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z',
 plus:'M5 12h14M12 5v14', search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
 moon:'M20.8 14a9 9 0 0 1-11-11 9.2 9.2 0 1 0 11 11Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',back:'M15 4l-8 8 8 8',
 close:'M6 6l12 12M6 18 18 6',grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
 sort:'M4 6h16M4 12h11M4 18h6',list:'M4 5h1M4 12h1M4 19h1M9 5h12M9 12h12M9 19h12',
 more:'M12 5v.4M12 12v.4M12 19v.4',check:'M4 12l5 5L20 6',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 edit:'M4 20l4-1L21 6l-3-3L5 16Z M15 6l3 3',minus:'M5 12h14',restart:'M4 10a8 8 0 1 1 1 7M4 4v6h6'
};
function icon(name,fill=false){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='more'?3.3:1.85)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[name]+'"/></svg>'}
const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
let data={books:stories.map((s,i)=>({id:'s'+i,title:s[0],author:s[1],kind:'story',count:s.length-2,pos:0,marks:[],added:-i,read:0,cab:'c0'})),size:20,sort:0};
const save=()=>cacheChange();
let tab='home',filter=0,slide=0,current=null,pages=[],zoom=100,timer,activeId='',scrollPos=0,readingToken=0;
const find=id=>data.books.find(b=>b.id===id), pct=b=>b.done?100:!b.read?0:Math.min(99,Math.round((b.pos+1)/b.count*100));
function theme(){document.body.classList.toggle('night',!!data.dark);$('mode').innerHTML=icon(data.dark?'sun':'moon');$('mode').setAttribute('aria-label',data.dark?'Mode terang':'Mode malam');}
function toast(msg){clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3100)}
function loading(show){$('busy').hidden=!show} function busy(t){$('busy').textContent=t;loading(true)}
function failImport(msg){loading(false);toast(msg)}
function action(a,label,name='',id='',cls='',txt='',extra=''){return '<button class="'+cls+'" data-a="'+a+'" data-id="'+id+'" aria-label="'+esc(label)+'" '+extra+'>'+(name?icon(name,cls.includes(' on')):'')+txt+'</button>'}
function face(b){
 let url=b.kind==='story'?'c'+b.id.slice(1)+'.jpg':b.thumb&&navigator.onLine?'/api/books/'+b.id+'-cover':'';
 return url?'<img loading="lazy" src="'+url+'" alt="">':'<span class="blank"><small>'+b.kind.toUpperCase()+'</small>'+esc(b.title)+'</span>'
}
function cover(b,pos){
 let inside=face(b);
 return action('open','Baca '+b.title,'',b.id,'cover',inside,pos==null?'':'data-pos="'+pos+'"')
}
const filters=['Semua','Sedang Dibaca','Belum Dibaca','Selesai'],sorts=['Terbaru','Judul A sampai Z','Penulis','Terakhir dibaca'];
function render(){
 const query=$('query').value.trim().toLowerCase(),overview=tab==='all'&&!cabId&&!query;
 $('cabinets').hidden=!overview;$('bookSection').hidden=!!overview;
 $('nav').innerHTML=[['home','Beranda','home'],['all','Koleksi','shelf'],['marks','Penanda','mark'],['add','Tambah','plus']].map(([a,label,name])=>action(a,label,name,'',a===tab?'active':a==='add'?'mobile':'',label)).join('');
 $('feature').hidden=true;
 if(overview){showCabinets();return}
 let cab=lookup(cabId);
 $('crumb').hidden=$('cabinetActions').hidden=!cab;
 if(cab){
  $('crumb').innerHTML=action('all','Kembali ke Koleksi Saya','back','','link','Koleksi Saya')+'<span class="grow"></span>'+(cab.id==='inbox'?'':action('cabMenu','Atur lemari','more',cab.id));
  $('cabinetActions').innerHTML=action('fill','Masukkan buku dari koleksi','shelf',cab.id,'tool','Dari Koleksi')+action('add','Impor dari perangkat','plus','','tool','Impor')+(data.books.some(b=>b.cab===cab.id)?action('batch','Pindahkan beberapa buku','move',cab.id,'tool','Pindah'):'');
 }
 $('layoutBtn').innerHTML=icon(data.list?'grid':'list');
 let q=query,books=data.books.filter(b=>(!cab||b.cab===cab.id)&&(b.title+' '+b.author+' '+lookup(b.cab).name).toLowerCase().includes(q));
 let show=tab==='home'&&!q&&books.length;
 $('feature').hidden=!show;
 if(show){
  let recent=books.filter(b=>b.read&&!b.done).sort((a,b)=>b.read-a.read);
  let group=recent.length?recent:books.filter(b=>!b.done);if(!group.length)group=books;
  slide=(slide+group.length)%group.length;
  let b=group[slide],marked=b.marks.includes(b.pos);
  $('feature').innerHTML='<div class="row"><h2>'+(recent.length?'Lanjutkan Membaca':'Pilihan Bacaan')+'</h2><span class="grow"></span>'+(group.length>1?action('slidePrev','Bacaan sebelumnya','left','','circle')+action('slideNext','Bacaan berikutnya','right','','circle'):'')+'</div><div class="hero">'+cover(b)+'<div class="heroText"><h1>'+esc(b.title)+'</h1><p>'+esc(b.author)+'</p><div class="stat">'+(b.read?'<div class="progress"><i style="width:'+pct(b)+'%"></i></div>'+pct(b)+'%':(b.kind==='story'?'Cerpen':b.kind.toUpperCase())+' &nbsp;·&nbsp; '+b.count+' halaman')+'</div><div class="btns">'+action('open','Baca '+b.title,'book',b.id,'action',b.done?'Baca Lagi':b.read?'Lanjutkan':'Mulai Baca')+action('mark',marked?'Hapus penanda':'Tandai halaman','mark',b.id,'circle'+(marked?' on':''))+'</div></div></div>';
 }
 $('shelfTitle').textContent=cab?cab.name:q?'Hasil Pencarian':tab==='marks'?'Penanda':tab==='all'?'Koleksi Saya':'Rak Buku';
 $('filters').hidden=tab==='marks';
 $('filters').innerHTML=filters.map((t,i)=>action('filter',t,'',i,filter===i?'selected':'',t)).join('');
 books.sort([(a,b)=>b.added-a.added,(a,b)=>a.title.localeCompare(b.title,'id'),(a,b)=>a.author.localeCompare(b.author,'id'),(a,b)=>b.read-a.read][data.sort]);
 let cards=[],groups=new Map();
 for(let b of books){
  if(tab!=='marks'&&filter&&filter!==(b.done?3:b.read?1:2))continue;
  for(let p of (tab==='marks'?b.marks:[null])){
   let status=p!=null?'Halaman '+(p+1):b.done?'Selesai':b.read?pct(b)+'% dibaca':'';
   if(!groups.has(b.cab))groups.set(b.cab,[]);
   let rack=groups.get(b.cab);
   rack.push('<div class="book">'+cover(b,p)+'<div class="meta">'+action('open','Buka '+b.title,'',b.id,'info','<span class="bookTitle">'+esc(b.title)+'</span><span class="by">'+esc(b.author)+'</span>'+(status?'<span class="pct">'+status+'</span>':'')+(pins.has(b.id)?'<span class="savedBook">'+icon('download')+'Offline</span>':''),p==null?'':'data-pos="'+p+'"')+action(p==null?'more':'unmark',p==null?'Opsi '+b.title:'Hapus penanda',p==null?'more':'mark',b.id,p==null?'more':'more on','',p==null?'':'data-pos="'+p+'"')+'</div></div>');
  }
 }
 for(let [id,rows] of groups){
  const c=lookup(id);
  if(!cab&&(groups.size>1||q))cards.push(action('cab',c.name,'folder',id,'shelfGroup',esc(c.name)+'<small>'+rows.length+'</small>'));
  cards.push(...rows);
 }
 $('shelf').className=data.list?'list':'grid';
 $('shelf').innerHTML=cards.join('')||'<div class="empty">'+icon(tab==='marks'?'mark':'book')+'<b>'+(q?'Buku tidak ditemukan':tab==='marks'?'Belum ada penanda':'Belum ada buku')+'</b>'+(q?'Coba kata kunci lain.':tab==='marks'?'Ketuk ikon penanda saat membaca.':filter?'Pilih filter lain untuk melihat buku lainnya.':cab?'Pilih Dari Koleksi atau Impor untuk mengisi lemari.':'Ketuk Tambah untuk memilih berkas.')+'</div>';
}
function panel(title,html){$('panel').scrollTop=0;$('dim').hidden=false;$('panel').innerHTML='<div class="row"><h2>'+esc(title)+'</h2>'+action('close','Tutup','close')+'</div>'+html}
function closePanel(){$('dim').hidden=true;$('panel').innerHTML=''}
const item=(a,label,name,id='',cls='')=>action(a,label,name,id,'entry '+cls,esc(label));
function options(b){activeId=b.id;panel(b.title,'<p>'+esc(b.author)+' · '+b.count+' halaman<br>Lemari · '+esc(lookup(b.cab).name)+'</p>'+(b.kind==='story'?'':item('pinBook',pins.has(b.id)?'Hapus salinan offline':'Simpan di perangkat','download',b.id))+item('moveOne','Pindahkan ke lemari','move',b.id)+item('open','Baca buku','book',b.id)+item('mark',b.marks.includes(b.pos)?'Hapus penanda saat ini':'Tandai halaman '+(b.pos+1),'mark',b.id)+item('finish',b.done?'Atur sebagai belum dibaca':'Tandai selesai','check',b.id)+item('rename','Ubah judul dan penulis','edit',b.id)+item('delete','Hapus dari rak','trash',b.id,'danger'))}
function splitText(str){
 let text=str.replace(/\r\n?/g,'\n').replace(/\n{3,}/g,'\n\n').trim(),result=[];
 while(text.length>1150){let i=text.lastIndexOf('\n',1150);if(i<610)i=text.lastIndexOf(' ',1150);if(i<500)i=1150;result.push(text.slice(0,i));text=text.slice(i).replace(/^\s+/, '')}
 if(text)result.push(text);return result
}
function parseXML(txt){return new DOMParser().parseFromString(txt,'application/xml')}
const tags=(doc,n)=>Array.from(doc.getElementsByTagNameNS('*',n));
function epub(b,initial){
 const get=path=>entriesText[path]||'', container=parseXML(get('META-INF/container.xml')),root=tags(container,'rootfile')[0].getAttribute('full-path');
 const opf=parseXML(get(root)), entries=new Map(),result=[];
 if(initial)for(const key of ['title','creator']){let el=tags(opf,key)[0];if(el&&el.textContent.trim())b[key==='title'?'title':'author']=el.textContent.trim().slice(0,200)}
 for(let el of tags(opf,'item'))entries.set(el.getAttribute('id'),el.getAttribute('href'));
 let refs=tags(opf,'itemref'),size=0;
 if(refs.length>2000)throw Error();
 for(let ref of refs){
  let href=entries.get(ref.getAttribute('idref'));if(!href)continue;
  let path=decodeURIComponent(new URL(href,'https://local.invalid/'+root).pathname.slice(1));
  let str=get(path);size+=str.length;if(size>14000000)throw Error();
  if(!str)continue;
  let doc=parseXML(str.replace(/&nbsp;/g,' '));
  if(tags(doc,'parsererror').length)doc=new DOMParser().parseFromString(str.replace(/<(img|iframe|link|script|object|embed)\b[^>]*>/gi,''),'text/html');
  let body=tags(doc,'body')[0];if(!body)continue;
  for(let el of body.querySelectorAll('script,style,svg,noscript'))el.remove();
  for(let el of body.querySelectorAll('p,br,li,h1,h2,h3,h4,div,blockquote,tr'))el.appendChild(doc.createTextNode('\n\n'));
  result.push(...splitText(body.textContent.replace(/[ \t]+/g,' ')));
 }
 return result;
}
async function openBook(b,pos){
 closePanel();busy('Membuka buku…');
 try{pages=await prepareBook(b,false)}
 catch(e){return failImport(e.message||'Buku tidak dapat dibuka.')}
 loading(false);
 current=b;scrollPos=window.scrollY;zoom=100;
 if(b.kind!=='pdf')b.count=pages.length;
 if(pos!=null){b.pos=pos;b.offset=0}else if(b.done){b.pos=0;b.offset=0;b.done=false}
 b.pos=Math.max(0,Math.min(b.pos,b.count-1));b.read=Date.now();save();
 $('library').hidden=true;$('reader').hidden=false;$('bookName').textContent=b.title;$('range').max=b.count;$('range').disabled=b.count===1;drawPage(b.offset||0)
}
function updateMark(){let on=current.marks.includes(current.pos);$('bookmark').classList.toggle('on',on);$('bookmark').innerHTML=icon('mark',on);$('bookmark').setAttribute('aria-label',on?'Hapus penanda':'Tandai halaman')}
function mark(b,p){let i=b.marks.indexOf(p);if(i<0){b.marks.push(p);b.marks.sort((a,b)=>a-b)}else b.marks.splice(i,1);save();if(current)updateMark();else render();toast(i<0?'Halaman '+(p+1)+' ditandai':'Penanda dihapus')}
function drawPage(offset=0){
 let b=current,i=b.pos,token=++readingToken;updateMark();
 $('range').value=i+1;$('counter').textContent=(i+1)+' dari '+b.count;$('prev').disabled=i===0;$('next').innerHTML=i===b.count-1?'Selesai':icon('right');
 let page=$('page');page.innerHTML='';page.className=b.kind==='pdf'?'pdf':'';$('aa').textContent=b.kind==='pdf'?zoom+'%':'Aa';
 page.style.fontFamily=data.sans?'sans-serif':'';document.documentElement.style.setProperty('--size',data.size+'px');
 $('paper').scrollLeft=0;
 if(b.kind==='pdf'){
  page.style.width=zoom+'%';page.textContent='Membuka halaman…';
  paintPDF(i,token,offset);
 }else{page.style.width='';if(i===0){let title=document.createElement('h1');title.textContent=b.title;page.appendChild(title)}page.appendChild(document.createTextNode(pages[i]));$('paper').scrollTop=offset}
}
function turn(pos){if(pos<0||pos>=current.count)return;current.pos=pos;current.offset=0;current.read=Date.now();save();drawPage()}
function exitReader(){
 current.offset=$('paper').scrollTop;save();readingToken++;releasePDF();$('page').innerHTML='';current=null;pages=[];$('reader').hidden=true;$('library').hidden=false;slide=0;render();window.scrollTo(0,scrollPos)
}
function settings(){
 let pdf=current.kind==='pdf';
 panel('Tampilan Baca','<div class="row center">'+action('smaller','Perkecil','minus')+'<b>'+(pdf?zoom+'%':data.size+' px')+'</b>'+action('larger','Perbesar','plus')+'</div>'+(!pdf?item('font',data.sans?'Gunakan huruf serif':'Gunakan huruf sans serif','edit'):'')+item('theme',data.dark?'Mode terang':'Mode malam',data.dark?'sun':'moon')+item('jump','Buka halaman','list')+current.marks.map(n=>item('goto','Halaman '+(n+1),'mark',n)).join(''))
}
function navigate(t,dest=''){cabId=dest;tab=t;filter=slide=0;$('query').value='';$('searchBox').hidden=true;render();window.scrollTo(0,0)}
function goBack(){if(!$('dim').hidden)closePanel();else if(current)exitReader();else if(!$('searchBox').hidden)navigate(tab,cabId);else if(cabId)navigate('all');else if(tab!=='home'||filter)navigate('home');else return false;return true}
document.addEventListener('click',e=>{
 if(e.target===$('dim')){closePanel();return}
 let btn=e.target.closest('button[data-a]');if(!btn)return;
 let {a,id,pos}=btn.dataset,b=find(id||activeId);
 switch(a){
 case 'home':case 'all':case 'marks':navigate(a);break;
 case 'search':$('searchBox').hidden=false;window.scrollTo(0,0);$('query').focus();break;
 case 'clear':navigate(tab,cabId);break;
 case 'theme':data.dark=!data.dark;save();theme();if(current)settings();break;
 case 'layout':data.list=!data.list;save();render();break;
 case 'sort':panel('Urutkan Buku',sorts.map((s,i)=>item('order',s,i===data.sort?'check':'sort',i,i===data.sort?'on':'')).join(''));break;
 case 'order':data.sort=+id;save();closePanel();render();break;
 case 'filter':filter=+id;render();break;
 case 'slidePrev':slide--;render();break;
 case 'slideNext':slide++;render();break;
 case 'add':importTo=cabId||'inbox';importDialog();break;
 case 'choose':importTo=$('targetCab').value;closePanel();$('files').click();break;
 case 'cab':closePanel();navigate('all',id);break;
 case 'newCab':editCab('',id);break;
 case 'editCab':editCab(id,'');break;
 case 'saveCab':saveCab(id);break;
 case 'cabMenu':cabMenu(id);break;
 case 'deleteCab':confirmDelete(id);break;
 case 'removeCab':removeCab(id);break;
 case 'moveOne':moveDialog([id]);break;
 case 'toCab':transfer(id);break;
 case 'batch':case 'fill':pickBooks(id,a);break;
 case 'pickAll':toggleResults();break;
 case 'picked':finishPicking(id);break;
 case 'syncMenu':syncMenu();break;
 case 'syncNow':closePanel();synchronize(true);break;
 case 'pinBook':closePanel();togglePin(b);break;
 case 'install':installWeb();break;
 case 'more':options(b);break;
 case 'close':closePanel();break;
 case 'open':openBook(b,pos==null?null:+pos);break;
 case 'mark':closePanel();mark(b,b.pos);break;
 case 'unmark':mark(b,+pos);break;
 case 'bookmark':mark(current,current.pos);break;
 case 'finish':b.done=!b.done;b.read=b.done?Date.now():0;b.pos=b.done?b.count-1:0;b.offset=0;save();closePanel();render();break;
 case 'delete':panel('Hapus dari rak?','<p>'+esc(b.title)+' beserta penandanya akan dihapus. '+(b.kind==='story'?'Cerita contoh ini tidak akan muncul lagi.':'Buku juga akan dihapus dari web di perangkat lain. Berkas asli tetap ada.')+'</p>'+item('remove','Hapus dari rak','trash',b.id,'danger')+item('close','Batal','close'));break;
 case 'remove':if(b.kind!=='story')queueDelete(id);data.books=data.books.filter(x=>x.id!==id);save();closePanel();render();toast('Buku dihapus dari rak');break;
 case 'rename':panel('Ubah Informasi','<label>Judul<input maxlength="200" id="editTitle" value="'+esc(b.title)+'"></label><label>Penulis<input maxlength="140" id="editAuthor" value="'+esc(b.author)+'"></label>'+action('saveName','Simpan','',id,'action','Simpan'));break;
 case 'saveName':if(!$('editTitle').value.trim()){toast('Isi judul buku terlebih dahulu.');return}b.title=$('editTitle').value.trim();b.author=$('editAuthor').value.trim()||'Tanpa nama';save();closePanel();render();break;
 case 'back':goBack();break;
 case 'prev':turn(current.pos-1);break;
 case 'next':if(current.pos===current.count-1){current.done=true;exitReader();toast('Buku selesai dibaca')}else turn(current.pos+1);break;
 case 'settings':settings();break;
 case 'font':data.sans=!data.sans;save();drawPage($('paper').scrollTop);settings();break;
 case 'smaller':case 'larger':{
  let delta=a==='larger'?1:-1;
  if(current.kind==='pdf')zoom=Math.max(100,Math.min(300,zoom+25*delta));else data.size=Math.max(16,Math.min(34,data.size+2*delta));
  save();drawPage($('paper').scrollTop);settings();break}
 case 'jump':panel('Buka Halaman','<p>Masukkan nomor 1 sampai '+current.count+'.</p><input id="num" type="number" min="1" max="'+current.count+'" value="'+(current.pos+1)+'">'+action('go','Buka','','','action','Buka'));break;
 case 'go':{let n=Number($('num').value);if(!Number.isInteger(n)||n<1||n>current.count){toast('Nomor halaman tidak tersedia.');return}closePanel();turn(n-1);break}
 case 'goto':closePanel();turn(+id);break;
 }
});
$('query').oninput=()=>{filter=0;slide=0;render()};
$('range').oninput=()=>{$('counter').textContent=$('range').value+' dari '+current.count};
$('range').onchange=()=>turn(+$('range').value-1);
let start,scrollTimer;
$('paper').addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{if(current&&current.offset!==$('paper').scrollTop){current.offset=$('paper').scrollTop;save()}},350)},{passive:true});
$('paper').addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
$('paper').addEventListener('touchend',e=>{if(!start||!current||zoom>100||String(window.getSelection()))return;let dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;if(Math.abs(dx)>65&&Math.abs(dy)<Math.abs(dx)*.45)turn(current.pos+(dx<0?1:-1));start=null},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')goBack();if(!current||!$('dim').hidden)return;if(e.key==='ArrowRight')turn(current.pos+1);if(e.key==='ArrowLeft')turn(current.pos-1)});
const inbox={id:'inbox',name:'Belum Dipilah',tone:4,symbol:'inbox'};
let cabId='',importTo='inbox',moving=[],tone=0,returnTo='';
const lookup=id=>id==='inbox'?inbox:data.cabinets.find(c=>c.id===id);
const choices=()=>[inbox,...data.cabinets];
const tones=['Jingga','Hijau','Biru','Ungu','Abu-abu','Merah muda'];
const labels=['Cerita Pendek','Buku Pelajaran','Modul Ajar','Referensi'];
if(!Array.isArray(data.cabinets)){
 data.cabinets=labels.map((name,i)=>({id:'c'+i,name,tone:i,symbol:['book','school','pages','compass'][i]}));
 for(let b of data.books)b.cab=b.kind==='story'?'c0':'inbox';
}
if(data.books.some(b=>!lookup(b.cab))){for(let b of data.books)if(!lookup(b.cab))b.cab='inbox';save()}
function showCabinets(){
 const count=data.books.filter(b=>b.cab==='inbox').length;
 let html='<div class="row cabHead"><h2>Koleksi Saya</h2><span class="grow"></span>'+action('newCab','Lemari Baru','plus','','action','Lemari Baru')+'</div>';
 html+='<p class="summary">'+data.cabinets.length+' lemari &nbsp;·&nbsp; '+data.books.length+' buku</p>';
 const pending=action('cab','Belum Dipilah','inbox','inbox','pending','<b>Belum Dipilah</b><span class="grow"></span><span>'+count+' buku</span>'+icon('right'));
 if(count)html+=pending;
 html+='<div class="cabGrid">';
 for(let c of data.cabinets){
  let books=data.books.filter(b=>b.cab===c.id),previews=books.slice(0,3).map(b=>'<span class="thumb">'+face(b)+'</span>').join('');
  const art='<span class="cabArt" aria-hidden="true"><span class="ledge">'+(previews||'<span class="lineArt">'+icon(c.symbol||'folder')+'</span>')+'</span></span>';
  html+='<div class="case tone'+c.tone+'">'+action('cab',c.name,'',c.id,'cabOpen',art+'<span class="cabName">'+esc(c.name)+'</span><span class="cabCount">'+books.length+' buku</span>')+action('cabMenu','Atur '+c.name,'more',c.id,'cabMenu')+'</div>';
 }
 html+='</div>';if(!count)html+=pending;
 $('cabinets').innerHTML=html;
}
function cabMenu(id){
 let c=lookup(id);
 panel(c.name,item('fill','Masukkan buku dari koleksi','shelf',id)+item('editCab','Ubah nama dan warna','edit',id)+item('deleteCab','Hapus lemari','trash',id,'danger'));
}
function editCab(id,mode){
 let c=lookup(id);returnTo=mode;
 if(mode==='import')importTo=$('targetCab').value;
 tone=c?c.tone:(data.cabinets.length+1)%tones.length;
 panel(c?'Ubah Lemari':'Lemari Baru','<label class="label">Nama lemari<input maxlength="50" id="cabName" placeholder="Contoh: IPS Kelas VII" value="'+esc(c?c.name:'')+'"></label><span class="label">Warna lemari</span><div id="tones"></div>'+action('saveCab',c?'Simpan':'Buat Lemari','',id,'action',c?'Simpan':'Buat Lemari'));
 drawTones();$('cabName').focus();$('cabName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();saveCab(id)}};
}
function drawTones(){
 $('tones').innerHTML=tones.map((name,i)=>action('tone',name,tone===i?'check':'',i,'tone'+i+' swatch','','aria-pressed="'+(i===tone)+'"')).join('');
 $('tones').onclick=e=>{const btn=e.target.closest('button');if(btn){tone=+btn.dataset.id;drawTones()}};
}
function saveCab(id){
 const name=$('cabName').value.trim().replace(/\s+/g,' ');
 if(!name){toast('Isi nama lemari terlebih dahulu.');return}
 if(choices().some(c=>c.id!==id&&c.name.toLowerCase()===name.toLowerCase())){toast('Nama lemari sudah digunakan.');return}
 let c=lookup(id);
 if(c)Object.assign(c,{name,tone});else{c={id:'u'+Date.now(),name,tone,symbol:'folder'};data.cabinets.unshift(c)}
 save();closePanel();render();
 if(returnTo==='import'){importTo=c.id;importDialog();return}
 if(returnTo==='move'){transfer(c.id);return}
 if(id){toast('Lemari diperbarui');return}
 navigate('all',c.id);toast('Lemari berhasil dibuat')
}
function confirmDelete(id){
 let c=lookup(id),n=data.books.filter(b=>b.cab===id).length;
 panel('Hapus lemari?','<p>Lemari <b>'+esc(c.name)+'</b> akan dihapus.'+(n?' Semua buku di dalamnya ('+n+') akan masuk ke <b>Belum Dipilah</b>. Penanda dan posisi baca tetap tersimpan.':'')+'</p>'+item('removeCab','Hapus lemari','trash',id,'danger')+item('close','Batal','close'));
}
function removeCab(id){
 if(!id||id==='inbox')return;
 for(let b of data.books)if(b.cab===id)b.cab='inbox';
 data.cabinets=data.cabinets.filter(c=>c.id!==id);
 save();closePanel();navigate('all');toast('Lemari dihapus. Semua buku tetap tersedia.')
}
function importDialog(){
 const options=choices().map(c=>'<option value="'+c.id+'" '+(c.id===importTo?'selected':'')+'>'+esc(c.name)+'</option>').join('');
 panel('Tambah Buku','<label class="label">Simpan di lemari<select id="targetCab">'+options+'</select></label>'+action('newCab','Buat lemari baru','plus','import','link newInline','Buat lemari baru')+action('choose','Pilih berkas','plus','','action','Pilih Berkas')+'<p>Berkas akan disimpan di akun pribadi dan disinkronkan ke perangkat lain. PDF dan EPUB tanpa sandi hingga 50 MB per buku. TXT hingga 5 MB. EPUB tampil sebagai teks.</p>')
}
function moveDialog(ids){
 moving=ids;
 let original=find(ids[0]).cab;
 panel('Pindahkan ke Lemari','<p>'+esc(ids.length===1?find(ids[0]).title:ids.length+' buku dipilih')+'</p>'+item('newCab','Buat lemari baru','plus','move','on')+choices().map(c=>c.id===original?'<div class="entry here">'+icon('check')+esc(c.name)+' <small>Saat ini</small></div>':item('toCab',c.name,c.symbol||'folder',c.id)).join(''))
}
function transfer(target){
 if(!lookup(target))return;
 const group=new Set(moving);
 let n=0;
 for(let b of data.books)if(group.has(b.id)&&b.cab!==target){b.cab=target;n++}
 save();closePanel();moving=[];navigate('all',target);toast(n+' buku masuk ke '+lookup(target).name)
}
function pickBooks(id,mode){
 const incoming=mode==='fill',c=lookup(id);
 let books=data.books.filter(b=>incoming?b.cab!==id:b.cab===id);
 if(!books.length){panel('Dari Koleksi','<p>Semua buku sudah ada di lemari ini.</p>'+item('close','Tutup','close'));return}
 let rows=books.map(b=>'<label class="pickRow"><input type="checkbox" value="'+b.id+'"><span><b>'+esc(b.title)+'</b><small>'+esc(lookup(b.cab).name)+' · '+esc(b.author)+'</small></span></label>').join('');
 panel(incoming?'Masukkan Buku':'Pindahkan Buku','<p>'+(incoming?'Buku yang dipilih akan berpindah dari lemari asal ke <b>'+esc(c.name)+'</b>.':'Pilih buku dari <b>'+esc(c.name)+'</b> untuk dipindahkan.')+'</p><input type="search" placeholder="Cari judul, penulis, atau lemari" aria-label="Cari buku dalam daftar" id="pickQuery">'+action('pickAll','Pilih semua yang tampil','','','link','Pilih semua')+'<div id="pickList">'+rows+'<p hidden id="pickEmpty">Buku tidak ditemukan.</p></div>'+action('picked','Lanjutkan','',''+(incoming?id:''),'action','','id="picked"'));
 $('pickList').onchange=updatePicked;
 $('pickQuery').oninput=()=>{
  let query=$('pickQuery').value.toLowerCase().trim();
  for(let row of document.querySelectorAll('.pickRow'))row.hidden=!row.textContent.toLowerCase().includes(query);
  updatePicked()
 };updatePicked()
}
function visibleInputs(){return Array.from(document.querySelectorAll('.pickRow:not([hidden]) input'))}
function toggleResults(){
 let visible=visibleInputs(),select=!visible.every(el=>el.checked);
 visible.forEach(el=>el.checked=select);updatePicked()
}
function updatePicked(){
 const n=document.querySelectorAll('.pickRow input:checked').length;
 let visible=visibleInputs(),toggle=document.querySelector('[data-a="pickAll"]');
 toggle.textContent=visible.length&&visible.every(el=>el.checked)?'Batalkan pilihan':'Pilih semua';
 toggle.setAttribute('aria-label',toggle.textContent);
 toggle.disabled=!visible.length;$('pickEmpty').hidden=!!visible.length;
 let btn=$('picked');btn.disabled=!n;
 btn.textContent=(btn.dataset.id?'Pindahkan':'Pilih tujuan')+(n?' ('+n+' buku)':'');btn.setAttribute('aria-label',btn.textContent)
}
function finishPicking(id){
 let ids=Array.from(document.querySelectorAll('.pickRow input:checked')).map(el=>el.value);
 if(!ids.length)return;
 if(id){moving=ids;transfer(id)}else moveDialog(ids)
}

startLibrary();

import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
const read=f=>readFileSync(f,'utf8');
const db=new DatabaseSync(':memory:');
db.exec(read('drizzle/0000_lembar.sql'));
let userId='alice',blobs=new Map();
const env={
 DB:{prepare:sql=>({bind:(...args)=>({first:()=>db.prepare(sql).get(...args),run:()=>({meta:db.prepare(sql).run(...args)})})})},
 BUCKET:{put:async(k,body)=>{if(blobs.has(k))return null;blobs.set(k,await new Response(body).text());return true},get:k=>blobs.has(k)?{body:blobs.get(k),size:blobs.get(k).length}:null,delete:keys=>keys.forEach(k=>blobs.delete(k))}
};
function routes(f,ret){
 const js=stripTypeScriptTypes(read(f)).replace(/^import .*$/gm,'').replace(/^export \{.*$/gm,'').replaceAll('export ','');
 return new Function('env','getChatGPTUser',js+'\nreturn '+ret)(env,()=>userId?{userId}:null)
}
const {GET,PUT}=routes('app/api/library/route.ts','{GET,PUT}'),file=routes('app/api/books/[id]/route.ts','handler');
const get=async()=>GET(new Request('https://test/api/library'));
const put=async(rev,catalog)=>PUT(new Request('https://test/api/library',{method:'PUT',headers:{'X-Lembar':'sync'},body:JSON.stringify({owner:userId,rev,catalog})}));
let initial={books:[{id:'s0',kind:'story',title:'A',author:'B',marks:[],cab:'c0',read:1,pos:0}],cabinets:[{id:'c0',name:'A',tone:0}]};
assert.equal((await put(0,initial)).status,200);
let a=await(await get()).json(),b=await(await get()).json();
a.catalog.books.push({id:'test1',cab:'c0',kind:'txt',title:'New',author:'Me',marks:[]});a.catalog.books[0].marks=[1];
assert.equal((await put(1,a.catalog)).status,200);
b.catalog.books[0].pos=3;b.catalog.books[0].marks=[3];b.catalog.books[0].read=10;
assert.equal((await put(1,b.catalog)).status,409);
let ctx={window:{addEventListener(){}}};vm.runInNewContext(read('public/sync.js'),ctx);
const merged=ctx.combine(initial,b.catalog,(await(await get()).json()).catalog);
assert.equal(merged.books.length,2);assert.equal(merged.books[0].pos,3);assert.equal(merged.books[0].marks.join(','),'1,3');
assert.equal((await put(2,merged)).status,200);
assert.equal((await(await get()).json()).catalog.books[1].title,'New');
const id=crypto.randomUUID();
const request=(method)=>file(new Request('https://test/api/books/'+id,{method,headers:{'X-Lembar':'sync','X-Owner':userId||'','X-Size':'3'},body:method==='PUT'?'abc':undefined}),{params:{id}});
assert.equal((await request('PUT')).status,200);assert.equal(await(await request('GET')).text(),'abc');
userId='bob';assert.equal((await request('GET')).status,404);assert.equal((await(await get()).json()).catalog,null);
userId=null;assert.equal((await request('GET')).status,401);assert.equal((await get()).status,401);
userId='alice';await request('DELETE');assert.equal((await request('GET')).status,404);
console.log('OK: revision conflict, merged edits, saved pages, upload, account isolation, deletion, anonymous access');

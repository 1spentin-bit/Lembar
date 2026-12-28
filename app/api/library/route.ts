import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../chatgpt-auth";
export const dynamic="force-dynamic";
const reply=(obj:unknown,status=200)=>Response.json(obj,{status,headers:{"Cache-Control":"private, no-store"}});
const validId=(i:string)=>typeof i==="string"&&/^[a-zA-Z0-9-]{1,65}$/.test(i);
export async function GET(request:Request){
 const user=await getChatGPTUser();
 if(!user)return reply({error:"login"},401);
 const result=await env.DB!.prepare("SELECT revision,catalog FROM libraries WHERE owner=?").bind(user.userId).first<{revision:number,catalog:string}>();
 const rev=result?.revision||0;
 const same=new URL(request.url).searchParams.get('rev')===String(rev);
 return reply({owner:user.userId,rev,same,catalog:!same&&result?JSON.parse(result.catalog):null});
}
export async function PUT(request:Request){
 const user=await getChatGPTUser();
 if(!user)return reply({error:"login"},401);
 if(request.headers.get("X-Lembar")!=="sync")return reply({error:"request"},403);
 const raw=await request.text();
 if(raw.length>1450000)return reply({error:"size"},413);
 const {owner,rev,catalog}=JSON.parse(raw);
 if(user.userId!==owner)return reply({error:"wrong-user"},403);
 if(!Number.isSafeInteger(rev)||rev<0||!Array.isArray(catalog?.books)||!Array.isArray(catalog?.cabinets))return reply({error:"data"},400);
 if(!catalog.books.every((b:any)=>validId(b.id)&&validId(b.cab)&&Array.isArray(b.marks)&&['epub','txt','pdf','story'].includes(b.kind)&&typeof b.title==='string'&&typeof b.author==='string')||
 !catalog.cabinets.every((c:any)=>validId(c.id)&&typeof c.name==='string'&&Number.isInteger(c.tone)))return reply({error:"data"},400);
 const json=JSON.stringify(catalog);
 const result=rev===0?await env.DB!.prepare('INSERT OR IGNORE INTO libraries (owner,revision,catalog) VALUES (?,1,?)').bind(owner,json).run():
 await env.DB!.prepare('UPDATE libraries SET catalog=?,revision=revision+1 WHERE owner=? AND revision=?').bind(json,owner,rev).run();
 return result.meta.changes===1?reply({rev:rev+1}):reply({error:'conflict'},409)
}

import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../../chatgpt-auth";
export const dynamic="force-dynamic";
const error=(status:number)=>Response.json({error:status},{status,headers:{"Cache-Control":"no-store"}});
async function handler(req:Request,{params}:{params:Promise<{id:string}>}){
 const user=await getChatGPTUser();if(!user)return error(401);
 const {id}=await params;
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[a-f0-9]{4}-[a-f0-9]{12}(-cover)?$/.test(id))return error(400);
 const key='books/'+encodeURIComponent(user.userId)+'/'+id;
 const cover=id.endsWith('-cover');
 if(req.method==='GET'){
  const book=await env.BUCKET!.get(key);if(!book)return error(404);
  return new Response(book.body as unknown as ReadableStream,{headers:{'Content-Type':cover?'image/jpeg':'application/octet-stream','Content-Length':String(book.size),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}})
 }
 if(req.headers.get('X-Lembar')!=='sync'||req.headers.get('X-Owner')!==encodeURIComponent(user.userId))return error(403);
 if(req.method==='DELETE'){await env.BUCKET!.delete([key,key+'-cover']);return error(200)}
 const length=Number(req.headers.get('content-length')||req.headers.get('x-size'));
 if(!req.body||!Number.isSafeInteger(length)||length<1||length>(cover?350000:50*1024*1024))return error(413);
 const result=await env.BUCKET!.put(key,req.body as unknown as ReadableStream,{onlyIf:{etagDoesNotMatch:'*'}});
 return result?Response.json({saved:true}):error(409);
}
export {handler as GET,handler as PUT,handler as DELETE};

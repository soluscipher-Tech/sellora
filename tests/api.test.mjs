import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import {mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const src=process.cwd();
const base=mkdtempSync(join(tmpdir(),'sellora-tests-'));mkdirSync(join(base,'public'));cpSync(join(src,'server.mjs'),join(base,'server.mjs'));cpSync(join(src,'public'),join(base,'public'),{recursive:true,force:true});
for (const name of ['persistence.mjs','receipts.mjs','supabase-ca.mjs','shopping-assistant.mjs','sales-inbox.mjs']) cpSync(join(src,name),join(base,name));
if(process.env.TEST_DATABASE_URL) symlinkSync(join(src,'node_modules'),join(base,'node_modules'),'junction');
const port=37000+Math.floor(Math.random()*20000);
const child=spawn(process.execPath,['server.mjs'],{cwd:base,env:{...process.env,PORT:String(port),DATABASE_URL:process.env.TEST_DATABASE_URL||'',SESSION_SECRET:'synthetic-test-secret-not-for-deployment'},stdio:'pipe'});
let diagnostics='';
child.stderr.on('data',chunk=>{diagnostics+=chunk});
let cookie='';
const url='http://127.0.0.1:'+port;
async function req(path,method='GET',body,auth=cookie){const res=await fetch(url+path,{method,headers:{'content-type':'application/json',...(auth?{cookie:auth}:{})},body:body===undefined?undefined:JSON.stringify(body)});const data=await res.json();return {status:res.status,data,cookie:res.headers.get('set-cookie')?.split(';')[0]}}
async function ready(){for(let i=0;i<60;i++){try{const r=await req('/api/health');if(r.status===200)return}catch{}await new Promise(r=>setTimeout(r,100))}throw Error('server never started')}
test('multi tenant isolation, product stock and public order end-to-end',async()=>{try{
await ready();
let bad=await fetch(url+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json',origin:'https://evil.example'},body:'{}'});assert.equal(bad.status,403);
bad=await fetch(url+'/api/auth/register',{method:'POST',headers:{'content-type':'text/plain'},body:'{}'});assert.equal(bad.status,415);
bad=await fetch(url+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},body:'null'});assert.equal(bad.status,400);
const a=await req('/api/auth/register','POST',{email:'alice@example.test',password:'supersecurepassword_A'});assert.equal(a.status,201);cookie=a.cookie;
let r=await req('/api/businesses','POST',{name:'ALICE BAGS',slug:' ALICE-BAGS ',whatsapp:'08012345678'});assert.equal(r.status,201);assert.equal(r.data.slug,'alice-bags');
r=await req('/api/stores/alice-bags');assert.equal(r.data.store.whatsapp,'2348012345678');
r=await req('/api/businesses','POST',{name:'Another Store',slug:'ALICE-BAGS'});assert.equal(r.status,409);assert.match(r.data.error,/store address is taken/);
r=await req('/api/businesses','POST',{name:'Another Store',slug:'another store'});assert.equal(r.status,400);assert.match(r.data.error,/Store address/);
r=await req('/api/businesses','POST',{name:'Another Store',slug:'another-store',whatsapp:'call me'});assert.equal(r.status,400);assert.match(r.data.error,/WhatsApp/);
r=await req('/api/stores/alice-bags/products','POST',{name:'Black Bag',price:1800000,stock:2,category:'Fashion'});assert.equal(r.status,201);const id=r.data.id;
r=await req('/api/stores/alice-bags');assert.equal(r.data.products[0].name,'Black Bag');
r=await req('/api/stores/alice-bags/orders','POST',{customer_name:'Customer One',items:[{id,quantity:1}]},'');assert.equal(r.status,201);assert.equal(r.data.total,1800000);assert.equal(r.data.payment_status,'unpaid');
r=await req('/api/stores/alice-bags/orders','POST',{customer_name:'Customer Two',items:[{id,quantity:2}]},'');assert.equal(r.status,409);
r=await req('/api/stores/alice-bags');assert.equal(r.data.products[0].stock,1);
r=await req('/api/stores/alice-bags/insights');assert.equal(r.data.pending_orders,1);assert.equal(r.data.paid_revenue,0);
r=await req('/api/stores/alice-bags/orders','POST',{customer_name:'Duplicate quantity',items:[{id,quantity:1000},{id,quantity:1}]},'');assert.equal(r.status,400);
const aliceOrder=await req('/api/stores/alice-bags/orders');assert.equal(aliceOrder.status,200);assert.equal(aliceOrder.data.length,1);
r=await req('/api/stores/alice-bags/orders/'+aliceOrder.data[0].id,'PATCH',{status:'cancelled'});assert.equal(r.status,200);
r=await req('/api/stores/alice-bags');assert.equal(r.data.products[0].stock,2);
r=await req('/api/stores/alice-bags/orders/'+aliceOrder.data[0].id,'PATCH',{status:'cancelled'});assert.equal(r.status,409);
r=await req('/api/stores/alice-bags');assert.equal(r.data.products[0].stock,2);
r=await req('/api/stores/alice-bags/products/'+id,'PATCH',{stock:5,published:false});assert.equal(r.status,200);
r=await req('/api/stores/alice-bags');assert.equal(r.data.products.length,0);
r=await req('/api/stores/alice-bags/shopping-assistant','POST',{question:'black bags'},'');
assert.deepEqual(r.data.products,[]);

r=await req('/api/stores/alice-bags/products/'+id,'PATCH',{published:true});assert.equal(r.status,200);
r=await req('/api/stores/alice-bags');assert.equal(r.data.products[0].stock,5);

const firstCookie=cookie;const bob=await req('/api/auth/register','POST',{email:'bob@example.test',password:'supersecurepassword_B'});assert.equal(bob.status,201);cookie=bob.cookie;
r=await req('/api/stores/alice-bags/products');assert.equal(r.status,403);r=await req('/api/stores/alice-bags/orders');assert.equal(r.status,403);
r=await req('/api/businesses','POST',{name:'Bob Watches',slug:'bob-watches'});assert.equal(r.status,201);
r=await req('/api/stores/bob-watches/products');assert.deepEqual(r.data,[]);
r=await req('/api/stores/bob-watches/products','POST',{name:'Black Bag',price:1900000,stock:3});
assert.equal(r.status,201);
const bobBag=r.data.id;
const ask=(shop,question)=>req('/api/stores/'+shop+'/shopping-assistant','POST',{question},'');
r=await ask('alice-bags','Show me black bags under ₦25,000');
assert.equal(r.status,200);
assert.deepEqual(r.data.products.map(p=>p.id),[id]);
r=await ask('bob-watches','Add 2 black bags to my cart');
assert.deepEqual(r.data.products.map(p=>p.id),[bobBag]);
assert.equal(r.data.quantity,2);
r=await ask('alice-bags','black bags under ₦10k');assert.deepEqual(r.data.products,[]);
r=await ask('alice-bags','Where is my order?');assert.deepEqual(r.data.products,[]);
assert.equal((await ask('unknown-store','bags')).status,404);
assert.equal((await ask('alice-bags','')).status,400);
assert.equal((await req('/api/stores/alice-bags/orders','POST',{customer_name:'Scope check',items:[{id:bobBag,quantity:1}]},'')).status,409);

r=await req('/api/stores/alice-bags/products','GET',undefined,firstCookie);assert.equal(r.data.length,1);
r=await req('/api/stores/alice-bags/theme','PATCH',{theme:'#134e4a'});assert.equal(r.status,403);
const cart={customer_name:'Concurrent checkout',items:[{id,quantity:5}]};
const checkouts=await Promise.all([
  req('/api/stores/alice-bags/orders','POST',cart,''),
  req('/api/stores/alice-bags/orders','POST',cart,'')
]);
assert.deepEqual(checkouts.map(result=>result.status).sort(),[201,409]);
const ordered=checkouts.find(result=>result.status===201).data.id;
assert.equal((await req('/api/stores/alice-bags')).data.products[0].stock,0);
const orderPath='/api/stores/alice-bags/orders/'+ordered;
assert.equal((await req(orderPath,'PATCH',{status:'cancelled'})).status,403);
const cancellations=await Promise.all([
  req(orderPath,'PATCH',{status:'cancelled'},firstCookie),
  req(orderPath,'PATCH',{status:'cancelled'},firstCookie)
]);
assert.deepEqual(cancellations.map(result=>result.status).sort(),[200,409]);
assert.equal((await req('/api/stores/alice-bags')).data.products[0].stock,5);
// Exercise receipt rendering with a synthetic verified payment in the test database.
const leadData={name:'Synthetic prospect',phone:'08000000002',stage:'interested',notes:'Asked for a black bag',follow_up:'2027-01-01'};
const lead=await req('/api/stores/alice-bags/leads','POST',leadData,firstCookie);
assert.equal(lead.status,201);
const leadPath='/api/stores/alice-bags/leads/'+lead.data.id;
assert.equal((await req('/api/stores/alice-bags/leads','GET',undefined,'')).status,401);
assert.equal((await req('/api/stores/alice-bags/leads')).status,403);
assert.deepEqual((await req('/api/stores/bob-watches/leads')).data,[]);
assert.equal((await req('/api/stores/bob-watches/leads/'+lead.data.id,'PATCH',leadData)).status,404);
assert.equal((await req(leadPath,'PATCH',{...leadData,stage:'paid'},firstCookie)).status,400);
assert.equal((await req(leadPath,'PATCH',{...leadData,follow_up:'2027-02-30'},firstCookie)).status,400);
assert.equal((await req(leadPath,'PATCH',{...leadData,notes:'Ready to order'},firstCookie)).status,200);
const getLead=async()=> (await req('/api/stores/alice-bags/leads','GET',undefined,firstCookie)).data.find(item=>item.id===lead.data.id);
assert.equal((await getLead()).notes,'Ready to order');
assert.equal((await getLead()).follow_up,'2027-01-01');
assert.equal((await getLead()).status,'interested');
assert.equal((await req(leadPath+'/checkout-link','POST',{productId:bobBag,quantity:1},firstCookie)).status,409);
const link=await req(leadPath+'/checkout-link','POST',{productId:id,quantity:1},firstCookie);
assert.equal(link.status,200);
assert.match(link.data.path,/^\/s\/alice-bags#checkout=/);
assert.doesNotMatch(link.data.path,/prospect|08000000002/);
const leadToken=link.data.path.split('#checkout=')[1];
const orderInput={customer_name:'Receipt Customer',customer_phone:'08000000002',items:[{id,quantity:1}],lead_token:leadToken};
const forged=leadToken.replace(/.$/,char=>char==='0'?'1':'0');
assert.equal((await req('/api/stores/alice-bags/orders','POST',{...orderInput,lead_token:forged},'')).status,400);
assert.equal((await req('/api/stores/bob-watches/orders','POST',{...orderInput,items:[{id:bobBag,quantity:1}]},'')).status,400);
const attempts=await Promise.all([
  req('/api/stores/alice-bags/orders','POST',orderInput,''),
  req('/api/stores/alice-bags/orders','POST',orderInput,'')
]);
assert.deepEqual(attempts.map(result=>result.status).sort(),[201,409]);
const receiptOrder=attempts.find(result=>result.status===201);
assert.equal((await getLead()).status,'checkout_started');
assert.equal((await getLead()).order_id,receiptOrder.data.id);
assert.equal((await req('/api/stores/alice-bags')).data.products[0].stock,4);
assert.equal(receiptOrder.status,201);
const {id:receiptId,receipt_url:receiptPath}=receiptOrder.data;
let page=await fetch(url+receiptPath);
assert.equal(page.status,200);
assert.equal(page.headers.get('referrer-policy'),'no-referrer');
assert.equal(page.headers.get('cache-control'),'private, no-store');
assert.match(await page.text(),/Order confirmation.*ALICE BAGS/);
assert.equal((await fetch(url+receiptPath.replace(/.$/,c=>c==='0'?'1':'0'))).status,404);
const unrelatedPath=receiptPath.replace(receiptId,ordered);
assert.equal((await fetch(url+unrelatedPath)).status,404);
if(process.env.TEST_DATABASE_URL){
  const {postgresPersistence}=await import('../persistence.mjs');
  const database=await postgresPersistence(process.env.TEST_DATABASE_URL);
  try {
    await database.prepare("UPDATE orders SET payment_status='paid' WHERE id=?").run(receiptId);
  } finally {
    await database.close();
  }
}else{
  const database=new DatabaseSync(join(base,'data','local.sqlite'));
  try {
    database.prepare("UPDATE orders SET payment_status='paid' WHERE id=?").run(receiptId);
  } finally {
    database.close();
  }
}
assert.equal((await getLead()).status,'paid');
page=await fetch(url+receiptPath);
const receipt=await page.text();
assert.match(receipt,/Payment receipt.*ALICE BAGS/);
assert.match(receipt,/Black Bag/);
assert.match(receipt,/Total paid.*18,000\.00/);
assert.doesNotMatch(receipt,/Receipt Customer|08000000002/);
assert.equal((await req('/api/stores/alice-bags/orders')).status,403);
const ownerOrders=await req('/api/stores/alice-bags/orders','GET',undefined,firstCookie);
assert.equal(ownerOrders.data.find(order=>order.id===receiptId).receipt_url,receiptPath);
assert.equal((await req('/api/stores/alice-bags/orders/'+receiptId,'PATCH',{status:'cancelled'},firstCookie)).status,409);
const unknown=await req('/api/auth/login','POST',{email:'missing@example.test',password:'wrong-password'},'');
const incorrect=await req('/api/auth/login','POST',{email:'alice@example.test',password:'wrong-password'},'');
assert.deepEqual(incorrect.data,unknown.data);
assert.equal(incorrect.status,401);
const login=await req('/api/auth/login','POST',{email:'alice@example.test',password:'supersecurepassword_A'},'');
assert.equal(login.status,200);
assert.equal((await req('/api/me','GET',undefined,login.cookie)).data.businesses[0].slug,'alice-bags');
assert.equal((await req('/api/auth/logout','POST',{},login.cookie)).status,200);
assert.equal((await req('/api/me','GET',undefined,login.cookie)).status,401);


}catch(error){if(diagnostics)console.error(diagnostics);throw error}finally{child.kill();rmSync(base,{recursive:true,force:true})}});

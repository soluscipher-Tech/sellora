const root=document.querySelector('#root');
const state={me:null,active:null,tab:'overview',products:[],orders:[]};
const $=(tag,attrs={},...children)=>{const node=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')node.className=v;else if(k==='text')node.textContent=v;else if(k==='onclick')node.addEventListener('click',v);else if(k==='style')node.style.cssText=v;else node.setAttribute(k,String(v))}for(const c of children.flat()){if(c!==null&&c!==undefined)node.append(c?.nodeType?c:document.createTextNode(String(c)))}return node};
const h=(tag,attrs,children=[])=>$(tag,attrs,...children);
const money=n=>new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN'}).format(n/100);
async function api(path,method='GET',data){const r=await fetch(path,{method,headers:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});let j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');return j}
function render(...els){root.replaceChildren(...els)}
function msg(node,text,bad=false){node.textContent=text;node.className=bad?'error':'muted'}
function form(fields,button,submit){const f=$('form',{class:'form'});for(const [name,label,type,other] of fields){const input=$((type==='textarea'?'textarea':'input'),{name,...(type==='textarea'?{}:{type:type||'text'}),...(other||{})});f.append($('label',{},label,input))}const b=$('button',{type:'submit',text:button}),status=$('p',{role:'status',class:'muted'});f.append(b,status);f.onsubmit=async e=>{e.preventDefault();b.disabled=true;msg(status,'Working…');try{const d=Object.fromEntries(new FormData(f));await submit(d);f.reset();msg(status,'Saved successfully.')}catch(err){msg(status,err.message,true)}finally{b.disabled=false}};return f}
function home(){
  const hero=$('section',{class:'hero'},
    $('div',{},
      $('span',{class:'eyebrow',text:'The future of social commerce'}),
      $('h1',{text:'Your store. Your customers. Your AI copilot.'}),
      $('p',{text:'Sell smarter through WhatsApp, Instagram and TikTok. Manage products, orders and storefronts in one workspace.'}),
      $('div',{class:'btnrow'},$('a',{class:'button light',href:'/app',text:'Create your store →'}),$('a',{class:'button secondary',href:'#features',text:'Explore features'}))
    ),
    $('div',{class:'hero-art'},$('div',{class:'mock'},$('span',{class:'pill',text:'✦ AI Business Intelligence'}),$('h2',{text:'Welcome back, merchant.'}),$('p',{text:'One place to run your business.'}),$('div',{class:'bar'}),$('div',{class:'tile'}),$('div',{class:'tile'})))
  );
  const tiles=[['🛍','Your own branded store','Share one link anywhere, beautifully.'],['📦','Inventory and orders','Know what is in stock and what needs attention.'],['✨','AI-ready operations','Designed for safe AI-assisted workflows.'],['💬','WhatsApp checkout','Customers can choose products and contact you.'],['📈','Business insights','Follow orders and stock in real time.'],['🎨','Brand controls','Adjust the visual identity of your store.']];
  const features=$('section',{id:'features'},$('div',{class:'section-heading'},$('span',{class:'eyebrow',text:'Built for entrepreneurs'}),$('h2',{text:'Everything you need to sell better'})),$('div',{class:'grid'},...tiles.map(([icon,title,desc])=>$('article',{class:'card'},$('div',{class:'badgeicon',text:icon}),$('h3',{text:title}),$('p',{class:'muted',text:desc})))),$('p',{class:'notice',text:'Preview release: live payment providers, AI models and social inbox integrations are not connected yet.'}));
  render(hero,features);
}
async function authView(){let mode='register';const box=$('div',{class:'card narrow'}),toggle=$('button',{class:'secondary',type:'button',text:'Already have an account? Sign in'});async function build(){box.replaceChildren($('span',{class:'eyebrow',text:'Sellora account'}),$('h2',{text:mode==='register'?'Create your merchant account':'Welcome back'}),$('p',{class:'muted',text:'Manage your storefront, orders and customers.'}),form([['email','Email address','email',{required:true,autocomplete:'email'}],['password','Password (12+ characters)','password',{required:true,minlength:12,autocomplete:mode==='register'?'new-password':'current-password'}]],mode==='register'?'Create account':'Sign in',async d=>{await api('/api/auth/'+mode,'POST',d);await app()}),toggle);toggle.textContent=mode==='register'?'Already registered? Sign in':'New here? Create account'}toggle.onclick=()=>{mode=mode==='register'?'login':'register';build()};await build();render(box)}
async function app(){try{state.me=await api('/api/me')}catch{return authView()}if(!state.me.businesses.length)return onboarding();if(!state.active||!state.me.businesses.some(b=>b.slug===state.active))state.active=state.me.businesses[0].slug;return dashboard()}
function onboarding(){
  const f=form([
    ['name','Business name','text',{required:true,maxlength:150,placeholder:'Amy’s Collection'}],
    ['slug','Store address','text',{required:true,maxlength:49,autocapitalize:'none',spellcheck:'false',placeholder:'amys-collection','aria-describedby':'store-path-preview'}],
    ['whatsapp','WhatsApp number (optional)','tel',{placeholder:'08012345678 or +2348012345678',maxlength:35}]
  ],'Create my storefront',async d=>{
    const result=await api('/api/businesses','POST',d);
    state.active=result.slug;
    await app();
  });
  const name=f.elements.namedItem('name');
  const slug=f.elements.namedItem('slug');
  const preview=$('small',{id:'store-path-preview',class:'muted'});
  slug.closest('label').append(preview);
  const updatePreview=()=>{
    preview.textContent=slug.value.trim()
      ? 'Store path /s/'+slug.value.trim().toLowerCase()
      : 'Use letters, numbers and hyphens.';
  };
  let customAddress=false;
  name.addEventListener('input',()=>{
    if(!customAddress){
      slug.value=name.value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
        .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,49).replace(/-+$/,'');
    }
    updatePreview();
  });
  slug.addEventListener('input',()=>{
    customAddress=true;
    if(slug.value!==slug.value.toLowerCase()){
      const {selectionStart,selectionEnd}=slug;
      slug.value=slug.value.toLowerCase();
      slug.setSelectionRange(selectionStart,selectionEnd);
    }
    updatePreview();
  });
  updatePreview();
  render($('div',{class:'card narrow'},$('h1',{text:'Tell us about your business'}),
    $('p',{class:'muted',text:'Give your business a name and shareable store address.'}),f));
}
function button(text,action,secondary=false){return $('button',{class:secondary?'secondary':'',type:'button',text,onclick:action})}
function navBtn(name,icon){return button(icon+'  '+name,()=>{state.tab=name.toLowerCase();dashboard()},state.tab!==name.toLowerCase())}
async function dashboard(){const slug=state.active;const b=state.me.businesses.find(x=>x.slug===slug);if(!b)return app();let items=[],orders=[],insights=null;try{[items,orders,insights]=await Promise.all([api(`/api/stores/${slug}/products`),api(`/api/stores/${slug}/orders`),api(`/api/stores/${slug}/insights`)])}catch(e){return render($('p',{class:'error',text:e.message}))}if(state.active!==slug)return;state.products=items;state.orders=orders;
const switchStore=$('select',{'aria-label':'Switch business'},state.me.businesses.map(business=>$('option',{value:business.slug,text:business.name})));
switchStore.value=slug;
switchStore.onchange=()=>{state.active=switchStore.value;state.tab='overview';dashboard()};
const sidebar=$('aside',{class:'sidebar'},$('h3',{text:'✦ '+b.name}),state.me.businesses.length>1?switchStore:null,...['Overview','Products','Orders','Customers','Sales Inbox','Storefront','AI assistant'].map((x,i)=>navBtn(x,['◫','▦','▤','○','↗','◈','✦'][i])),$('hr'),button('＋ New business',()=>{onboarding()},true),button('↗ View store',()=>location.assign('/s/'+slug),true),button('Sign out',async()=>{await api('/api/auth/logout','POST');state.me=null;authView()},true));const content=$('section');let tab=state.tab;if(tab==='overview'){content.append($('div',{class:'row'},$('div',{},$('span',{class:'eyebrow',text:'BUSINESS OVERVIEW'}),$('h1',{text:'Your business, at a glance.'})),$('span',{class:'pill',text:'Local preview'})),$('div',{class:'grid'},...[[money(insights.paid_revenue),'Verified paid sales'],[String(insights.pending_orders),'Open orders'],[String(items.length),'Products listed']].map(([num,title])=>$('div',{class:'card stat'},$('p',{class:'muted',text:title}),$('strong',{text:num})))),$('div',{class:'grid two',style:'margin-top:18px'},$('div',{class:'card'},$('h3',{text:'Low-stock alerts'}),...(insights.low_stock.length?insights.low_stock.map(x=>$('p',{text:`${x.name} · ${x.stock} remaining`})):[ $('p',{class:'muted',text:'No low stock products.'}) ])),$('div',{class:'card'},$('h3',{text:'Get started'}),$('p',{class:'muted',text:'Add products, share your store, and manage orders in one place.'}),button('Add a product →',()=>{state.tab='products';dashboard()}))))}
if(tab==='products'){content.append($('div',{class:'row'},$('h1',{text:'Products'}),$('span',{class:'pill',text:items.length+' products'})),$('div',{class:'card'},$('h3',{text:'Create product'}),form([['name','Product name','text',{required:true,maxlength:150}],['description','Description','textarea',{}],['category','Category','text',{}],['price','Price in naira','number',{min:0,step:'.01',required:true}],['stock','Units in stock','number',{min:0,step:1,required:true}]],'Save product',async d=>{await api(`/api/stores/${slug}/products`,'POST',{name:d.name,description:d.description,category:d.category,price:Math.round(Number(d.price)*100),stock:Number(d.stock)});await dashboard()})),$('div',{class:'card',style:'margin-top:18px'},$('h3',{text:'Your catalogue'}),...(!items.length?[$('div',{class:'empty',text:'No products yet. Create your first product above.'})]:items.map(x=>$('div',{class:'row',style:'border-bottom:1px solid #edf1eb;padding:10px 0'},$('span',{text:x.name}),$('span',{text:money(x.price)+' · '+x.stock+' left'}),button('Stock +1',async()=>{try{await api(`/api/stores/${slug}/products/${x.id}`,'PATCH',{stock:x.stock+1});await dashboard()}catch(e){alert(e.message)}},true),button(x.published?'Hide':'Publish',async()=>{try{await api(`/api/stores/${slug}/products/${x.id}`,'PATCH',{published:!Boolean(x.published)});await dashboard()}catch(e){alert(e.message)}},true))))))}
if(tab==='orders'){
const wrap=$('div',{class:'card scroll'});
if(!orders.length)wrap.append($('div',{class:'empty',text:'Orders from your storefront appear here.'}));
else{const table=$('table',{class:'table'});const header=$('tr');for(const title of ['Order','Customer','Total','Status','Payment','Actions'])header.append($('th',{text:title}));table.append($('thead',{},header));const tbody=$('tbody');for(const o of orders){let next={new:'accepted',accepted:'processing',processing:'dispatched',dispatched:'delivered'}[o.status];const action=$('td');if(o.receipt_url)action.append($('a',{class:'button',href:o.receipt_url,target:'_blank',rel:'noopener noreferrer',text:'View receipt'}));if(next)action.append(button('Mark '+next,async()=>{try{await api(`/api/stores/${slug}/orders/${o.id}`,'PATCH',{status:next});await dashboard()}catch(e){alert(e.message)}}));if(['new','accepted','processing'].includes(o.status))action.append(button('Cancel',async()=>{if(!confirm('Cancel this order and restore its stock?'))return;try{await api(`/api/stores/${slug}/orders/${o.id}`,'PATCH',{status:'cancelled'});await dashboard()}catch(e){alert(e.message)}},true));tbody.append($('tr',{},...[[o.id.slice(0,8)],[o.customer_name],[money(o.total)],[o.status],[o.payment_status]].map(x=>$('td',{text:x[0]})),action))}table.append(tbody);wrap.append(table)}content.append($('h1',{text:'Orders'}),wrap)
}
if(tab==='sales inbox'){
  try{
    const leads=await api(`/api/stores/${slug}/leads`);
    if(state.active!==slug||state.tab!==tab)return;
    content.append(salesInbox(slug,leads,items));
  }catch(error){content.append($('p',{class:'error',text:error.message}))}
}
if(tab==='customers')content.append(customerView(orders));
if(tab==='storefront'){content.append($('h1',{text:'Your storefront'}),$('div',{class:'card'},$('h3',{text:'Share your unique link'}),$('p',{},$('a',{href:'/s/'+slug,text:location.origin+'/s/'+slug})),$('p',{class:'muted',text:'Theme colour controls the storefront’s visual appearance.'}),form([['theme','Brand colour (hex)','color',{value:b.theme||'#166534'}]],'Save brand colour',async d=>{await api(`/api/stores/${slug}/theme`,'PATCH',{theme:d.theme});b.theme=d.theme;await dashboard()})))}
if(tab==='ai assistant'){content.append($('h1',{text:'Sellora Intelligence'}),$('div',{class:'card'},$('span',{class:'pill',text:'Read-only local insights'}),$('h3',{text:'Ask about your business'}),$('p',{class:'muted',text:'This release has a deterministic local insight assistant. It does not call an AI model, modify your database or send information to an external AI provider.'}),$('div',{class:'btnrow'},button('Summarize my business',()=>assistant(content,insights,items,orders)),button('Explain my low-stock products',()=>assistant(content,insights,items,orders,'stock'),true)), $('div',{id:'assistant-answer',class:'notice',style:'margin-top:18px',text:'Select a question above to begin.'}),form([['question','Ask AI or draft a marketing caption','text',{required:true}]],'Ask connected AI',async d=>{const result=await api(`/api/stores/${slug}/ai`,'POST',d);content.querySelector('#assistant-answer').textContent=result.answer}),button('🎙 Dictate a question (if supported)',()=>voice(content,insights,items,orders),true)))}
render($('div',{class:'layout'},sidebar,content))}
function assistant(content,insights,products,orders,mode='summary'){const target=content.querySelector('#assistant-answer');if(!target)return;target.textContent=mode==='stock'?(insights.low_stock.length?'Products with five or fewer units: '+insights.low_stock.map(x=>`${x.name} (${x.stock})`).join(', '):'No products are currently at or below five units.'):`You have ${products.length} products, ${insights.pending_orders} open orders and ${money(insights.paid_revenue)} in verified paid sales. ${insights.low_stock.length} products have low stock. Payments are not integrated in this preview, so paid sales will remain zero until verified payment processing is implemented.`}
function voice(content,insights,products,orders){const target=content.querySelector('#assistant-answer');const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech){target.textContent='Speech recognition is unavailable in this browser. Use the on-screen assistant questions instead.';return}const s=new Speech();s.lang='en-NG';s.onresult=e=>{const spoken=e.results[0][0].transcript.toLowerCase();assistant(content,insights,products,orders,spoken.includes('stock')?'stock':'summary');target.prepend($('p',{class:'muted',text:'Heard: '+spoken}))};s.onerror=()=>target.textContent='Microphone recognition failed or permission was denied.';s.start()}
function salesInbox(slug,leads,products){
  const endpoint='/api/stores/'+slug+'/leads';
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Lagos',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const labels={new:'New',interested:'Interested',checkout_started:'Checkout started',paid:'Paid',closed:'Closed',cancelled:'Order cancelled',refunded:'Refunded'};
  const active=lead=>['new','interested','checkout_started'].includes(lead.status);
  const due=leads.filter(lead=>active(lead)&&lead.follow_up&&lead.follow_up<=today).length;
  const paid=leads.filter(lead=>lead.status==='paid').length;
  const confirmedStatuses=['new','interested','closed'];
  function editor(lead){
    const panel=form([
      ['name','Lead name','text',{value:lead?.name??'',required:true,maxlength:150}],
      ['phone','Phone (optional)','tel',{value:lead?.phone??'',maxlength:35}],
      ['notes','Conversation notes','textarea',{maxlength:2000}],
      ['follow_up','Follow-up date','date',{value:lead?.follow_up??''}]
    ],lead?'Save lead':'Add lead',async data=>{
      data.stage=stage.value;
      await api(lead?endpoint+'/'+lead.id:endpoint,lead?'PATCH':'POST',data);
      await dashboard();
    });
    panel.elements.namedItem('notes').value=lead?.notes??'';
    const stage=$('select',{name:'stage'},confirmedStatuses.map(key=>$('option',{value:key,text:labels[key]})));
    stage.value=lead?.stage??'new';
    panel.insertBefore($('label',{},'Lead stage',stage),panel.querySelector('button[type=submit]'));
    return panel;
  }
  const available=products.filter(product=>product.published&&product.stock>0);
  function checkoutDraft(lead){
    if(lead.order_id||lead.stage==='closed')return null;
    if(!available.length)return $('p',{class:'muted',text:'Publish an in-stock product to create a checkout link.'});
    const output=$('div',{role:'status'});
    const draft=form([['quantity','Quantity','number',{required:true,min:1,max:1000,step:1,value:1}]],'Generate checkout link',async data=>{
      const response=await api(endpoint+'/'+lead.id+'/checkout-link','POST',{productId:data.productId,quantity:Number(data.quantity)});
      const link=new URL(response.path,location.origin).href;
      const text=`Hi ${lead.name}, here’s your checkout link for ${data.quantity} × ${response.product}. You can review your bag before placing the order: ${link}`;
      const message=$('textarea',{readonly:true,rows:4,'aria-label':'Follow-up draft'});
      message.value=text;
      const copy=button('Copy draft',async()=>{
        try{await navigator.clipboard.writeText(text);copy.textContent='Copied'}catch{message.focus();message.select()}
      },true);
      output.replaceChildren($('p',{},$('a',{href:link,target:'_blank',rel:'noopener noreferrer',text:'Open checkout link'})),
        $('label',{class:'form'},'Follow-up draft',message),copy);
    });
    const select=$('select',{name:'productId'},available.map(item=>$('option',{value:item.id,text:item.name+' · '+money(item.price)})));
    draft.prepend($('label',{},'Product',select));
    return $('section',{class:'lead-checkout'},$('h3',{text:'Prepare a checkout link'}),draft,output);
  }
  const filter=$('select',{'aria-label':'Filter leads'},
    ...[['all','All leads'],['due','Follow-up due'],...Object.entries(labels)].map(([value,text])=>$('option',{value,text})));
  const list=$('div',{class:'lead-list'});
  function draw(){
    const matches=leads.filter(lead=>filter.value==='all'||filter.value===lead.status||
      (filter.value==='due'&&active(lead)&&lead.follow_up&&lead.follow_up<=today));
    list.replaceChildren(...(matches.length?matches.map(lead=>$('details',{class:'card lead-card'},
      $('summary',{},$('strong',{text:lead.name}),$('span',{class:'pill',text:labels[lead.status]??lead.status})),
      lead.follow_up?$('p',{class:'muted',text:'Follow up '+lead.follow_up}):null,
      lead.order_id?$('p',{class:'muted',text:'Linked order '+lead.order_id.slice(0,8)}):null,
      editor(lead),checkoutDraft(lead)
    )):[$('p',{class:'empty',text:'No leads in this view.'})]));
  }
  filter.addEventListener('change',draw);
  draw();
  return $('section',{},$('h1',{text:'Sales Inbox'}),
    $('div',{class:'grid'},...[['Leads',leads.length],['Follow-ups due',due],['Paid orders from leads',paid]].map(([title,total])=>
      $('div',{class:'card stat'},$('p',{class:'muted',text:title}),$('strong',{text:total})))),
    $('details',{class:'card lead-card'},$('summary',{},$('strong',{text:'Add a lead'})),editor()),
    $('label',{class:'form lead-filter'},'Show leads',filter),list);
}

function customerView(orders){
  const customers=new Map();
  for(const order of orders){
    const phone=order.customer_phone?.replace(/[^0-9]/g,'')??'';
    const number=/^0\d{10}$/.test(phone)?'234'+phone.slice(1):phone;
    const key=/^[1-9]\d{6,14}$/.test(number)?number:order.id;
    if(!customers.has(key))customers.set(key,{name:order.customer_name,phone:order.customer_phone,orders:[]});
    customers.get(key).orders.push(order);
  }
  const input=$('input',{class:'search',type:'search',placeholder:'Search by name or phone'});
  const list=$('div',{class:'customer-list'});
  const draw=()=>{
    const query=input.value.trim().toLowerCase();
    const matches=[...customers.values()].filter(c=>c.name.toLowerCase().includes(query) || (c.phone??'').includes(query));
    list.replaceChildren(...(matches.length?matches.map(c=>$('details',{class:'customer-record'},
      $('summary',{},$('strong',{text:c.name}),$('span',{text:(c.phone||'No phone provided')+' · '+c.orders.length+' '+(c.orders.length===1?'order':'orders')})),
      ...c.orders.map(o=>$('div',{class:'row customer-order'},$('span',{text:o.id.slice(0,8)+' · '+o.status}),$('span',{text:money(o.total)+' · '+o.payment_status}),o.receipt_url?$('a',{href:o.receipt_url,text:'Open receipt'}):null))
    )):[$('p',{class:'muted',text:query?'No customers match your search.':'Customers appear here after their first order.'})]));
  };
  input.addEventListener('input',draw);
  draw();
  return $('div',{},$('h1',{text:'Customers'}),$('div',{class:'card'},$('label',{class:'customer-search'},'Find a customer',input),list));
}

function shopperAssistant(slug,addToCart,handoff){
  const question=$('input',{name:'question',maxlength:180,required:true,placeholder:'Show me black bags under ₦25,000'});
  const submit=$('button',{type:'submit',text:'Search store'});
  const response=$('p',{role:'status',class:'muted'});
  const matches=$('div',{class:'assistant-matches'});
  const search=$('form',{class:'form shopper-search'},$('label',{},'What are you looking for?',question),
    $('div',{class:'shop-search-controls'},submit,button('What’s in stock?',()=>{
      if(!submit.disabled){question.value='What is in stock?';search.requestSubmit()}
    },true)));
  search.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;
    matches.replaceChildren();
    msg(response,'Searching this store…');
    try{
      const found=await api('/api/stores/'+slug+'/shopping-assistant','POST',{question:question.value});
      msg(response,found.message);
      matches.replaceChildren(...found.products.map(product=>{
        const quantity=found.quantity??1;
        const add=button(quantity===1?'Add to bag':'Add '+quantity+' to bag',()=>msg(response,addToCart(product,quantity)));
        add.disabled=product.stock<quantity;
        return $('article',{class:'assistant-match'},$('div',{},$('strong',{text:product.name}),
          $('p',{class:'muted small',text:money(product.price)+' · '+(product.stock?product.stock+' available':'Out of stock')})),
          product.stock>0&&product.stock<quantity?$('small',{text:'Only '+product.stock+' available'}):add);
      }));
      if(!found.products.length&&handoff)matches.append(handoff.cloneNode(true));
    }catch(error){msg(response,error.message,true)}
    finally{submit.disabled=false}
  };
  return $('section',{class:'card shopper-assistant','aria-labelledby':'shopper-assistant-title'},
    $('h2',{id:'shopper-assistant-title',text:'Ask this store'}),search,response,matches);
}

async function store(slug){
  const endpoint='/api/stores/'+slug;
  let data;
  try{data=await api(endpoint)}catch(error){return render($('div',{class:'empty',text:error.message}))}
  const storageKey='sellora:cart:'+slug;
  const catalogue=new Map(data.products.map(item=>[item.id,item]));
  let cart=[];
  let checkoutPending=false;
  let leadToken=new URLSearchParams(location.hash.slice(1)).get('checkout');
  let preparedMessage='';
  try{
    const stored=JSON.parse(localStorage.getItem(storageKey)??'[]');
    if(Array.isArray(stored)){
      const valid=new Map();
      for(const row of stored.slice(0,30)){
        const product=catalogue.get(row?.id);
        if(product?.stock>0&&Number.isSafeInteger(row.quantity)&&row.quantity>0){
          valid.set(product.id,{...product,quantity:Math.min(row.quantity,product.stock,1000)});
        }
      }
      cart=[...valid.values()];
    }
  }catch{}
  if(leadToken){
    const [,productId,quantity,expires,signature]=leadToken.split('.');
    const product=catalogue.get(productId);
    const requested=Number(quantity);
    if(!/^[a-f0-9]{64}$/.test(signature??'')||!/^\d{13}$/.test(expires??'')||Number(expires)<Date.now()){
      leadToken=null;
      preparedMessage='This checkout link has expired or is invalid. You can still shop below.';
    }else if(product?.stock>=requested&&Number.isInteger(requested)&&requested>0&&requested<=1000){
      const line=cart.find(item=>item.id===productId);
      if(line)line.quantity=Math.max(line.quantity,requested);
      else if(cart.length<30)cart.push({...product,quantity:requested});
      preparedMessage=cart.some(item=>item.id===productId)
        ? 'Your checkout link is ready. Review your bag before placing the order.'
        : 'Your bag is full. Remove an item and reopen the link to add the selected product.';
    }else{
      preparedMessage='The selected quantity is unavailable. You can choose other items or contact the store.';
    }
  }
  const saveCart=()=>{
    try{localStorage.setItem(storageKey,JSON.stringify(cart.map(({id,quantity})=>({id,quantity}))))}catch{}
  };
  const bag=$('section',{class:'card storefront-bag',id:'bag'});
  const confirmation=$('div',{role:'status'});
  const notice=$('p',{role:'status',class:'muted'});
  const nameInput=$('input',{name:'customer_name',autocomplete:'name',required:true,maxlength:150});
  const phoneInput=$('input',{name:'customer_phone',autocomplete:'tel',type:'tel',maxlength:35});
  const submit=$('button',{type:'submit',text:'Place order'});
  const checkout=$('form',{class:'form'},$('label',{},'Your full name',nameInput),$('label',{},'Phone number (optional)',phoneInput),submit,notice);
  const whatsapp=data.store.whatsapp?.replace(/[^0-9]/g,'');
  const handoff=whatsapp?$('a',{href:'https://wa.me/'+whatsapp,target:'_blank',rel:'noopener noreferrer',text:'Contact the seller on WhatsApp'}):null;
  const drawBag=()=>{
    const count=cart.reduce((total,line)=>total+line.quantity,0);
    const heading=$('div',{class:'row'},$('h2',{text:'Your bag'}),$('span',{class:'pill',text:count+' items'}));
    const lines=cart.map(line=>$('div',{class:'row bag-line'},
      $('div',{},$('strong',{text:line.name}),$('p',{class:'muted small',text:line.quantity+' × '+money(line.price)})),
      button('Remove',()=>{
        if(checkoutPending){msg(notice,'Your order is being submitted.');return}
        cart=cart.filter(item=>item.id!==line.id);
        saveCart();drawBag();
      },true)));
    bag.replaceChildren(heading,...lines,...(count?[
      $('h3',{text:'Total · '+money(cart.reduce((sum,line)=>sum+line.quantity*line.price,0))}),checkout
    ]:[$('p',{class:'muted',text:'Add products to place an order.'})]));
  };
  const addToCart=(product,quantity)=>{
    if(checkoutPending)return 'Your order is being submitted.';
    const line=cart.find(item=>item.id===product.id);
    const total=(line?.quantity??0)+quantity;
    if(total>product.stock||total>1000)return 'That quantity is unavailable. Check the stock shown for this item.';
    if(!line&&cart.length>=30)return 'Your bag has reached the 30-product limit.';
    if(line)Object.assign(line,product,{quantity:total});
    else cart.push({...product,quantity});
    saveCart();drawBag();
    return quantity+' × '+product.name+' added to your bag.';
  };
  checkout.onsubmit=async event=>{
    event.preventDefault();
    if(checkoutPending||!cart.length)return;
    checkoutPending=true;
    submit.disabled=true;
    msg(notice,'Placing your order…');
    try{
      const fields=Object.fromEntries(new FormData(checkout));
      const result=await api(endpoint+'/orders','POST',{...fields,items:cart.map(({id,quantity})=>({id,quantity})),...(leadToken&&{lead_token:leadToken})});
      const message=`Hello, I placed order ${result.id.slice(0,8)} at ${data.store.name}. Total: ${money(result.total)}. Please confirm payment and delivery.`;
      confirmation.replaceChildren($('div',{class:'card storefront-bag'},$('h2',{text:'Order received'}),
        $('p',{text:`Order ${result.id.slice(0,8)} · ${money(result.total)} · Awaiting payment`}),
        $('div',{class:'btnrow'},
          whatsapp?$('a',{class:'button',href:'https://wa.me/'+whatsapp+'?text='+encodeURIComponent(message),target:'_blank',rel:'noopener noreferrer',text:'Send order via WhatsApp'}):null,
          $('a',{class:'button secondary',href:result.receipt_url,target:'_blank',rel:'noopener noreferrer',text:'View order confirmation and receipt'}))));
      if(leadToken){leadToken=null;history.replaceState(null,'',location.pathname+location.search)}
      cart=[];checkout.reset();msg(notice,'');saveCart();drawBag();
    }catch(error){msg(notice,error.message,true)}
    finally{checkoutPending=false;submit.disabled=false}
  };
  const feedback=$('p',{role:'status',class:'muted'});
  const products=data.products.map(product=>{
    const add=button(product.stock?'Add to bag':'Sold out',()=>msg(feedback,addToCart(product,1)));
    add.disabled=!product.stock;
    return $('article',{class:'card product'},product.category?$('span',{class:'tag',text:product.category}):null,
      $('h3',{text:product.name}),product.description?$('p',{class:'muted',text:product.description}):null,
      $('strong',{text:money(product.price)}),$('span',{class:'muted small',text:product.stock?product.stock+' available':'Out of stock'}),add);
  });
  const banner=$('header',{class:'store-banner',style:`background:linear-gradient(110deg,${data.store.theme},#172b28)`},
    $('div',{class:'row'},$('h1',{text:data.store.name}),$('a',{class:'button secondary',href:'#bag',text:'View bag'})));
  render(banner,preparedMessage?$('p',{class:'notice',text:preparedMessage}):null,shopperAssistant(slug,addToCart,handoff),
    $('section',{class:'store-catalogue'},$('h2',{text:'Catalogue'}),feedback,products.length?$('div',{class:'grid'},products):$('div',{class:'empty',text:'This storefront has no products yet.'})),
    confirmation,bag,handoff?$('p',{},handoff):null);
  drawBag();
}
const route=location.pathname;if(route.startsWith('/s/'))store(route.substring(3));else if(route==='/app')app();else home();

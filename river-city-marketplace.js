// River City v0.1: fictional merchant preview and on-device wishlist.
// No accounts, geolocation, payments, checkout, or network calls.
const STORE_KEY = 'raven-rug-river-city-wishlist-v1';
export const merchants = [
 ['uncle-bo','🐄','Uncle Bo','Beef cattle','Farm & food','Beef cuts or a local meat box','A good meal begins with knowing where your food comes from.'],
 ['farmer-june','🍉','Farmer June','Watermelons','Farm & food','Watermelon or seasonal fruit','Good things take a season to grow. What would you bring home?'],
 ['miss-rosie','🍅','Miss Rosie','Tomatoes & vegetables','Farm & food','Fresh vegetables','Pick the produce you want to see on your table.'],
 ['honey-mae','🍯','Honey Mae','Honey & preserves','Farm & food','Local honey or jam','Something sweet from down the road.'],
 ['captain-finn','🐟','Captain Finn','Fish & seafood','Farm & food','Fresh fish or seafood','Know your catch and know your price.'],
 ['big-smoke','🍖','Big Smoke','BBQ & cooked plates','Farm & food','BBQ plate','What plate are you looking forward to?'],
 ['miss-sugar','🍰','Miss Sugar','Cakes & desserts','Farm & food','Birthday cake or dessert','Big celebrations or just a little treat.'],
 ['mama-grace','🍲','Mama Grace','Homemade meals','Farm & food','Home-cooked meal','Tell me what tastes like home to you.'],
 ['java-joe','☕','Java Joe','Coffee & drinks','Farm & food','Coffee or a fresh drink','Every good conversation starts somewhere.'],
 ['fresh-fade','💈','Fresh Fade','Barber','Beauty & style','Haircut','When is your next fresh cut?'],
 ['braids-bri','✨','Braids by Bri','Hair braiding','Beauty & style','Braids or a protective style','Tell me which style you have in mind.'],
 ['nailz-nia','💅','Nailz by Nia','Nail care','Beauty & style','Manicure or pedicure','A little color goes a long way.'],
 ['bella-glow','🌸','Bella Glow','Beauty & skincare','Beauty & style','Skincare or beauty service','What belongs in your everyday routine?'],
 ['coach-ace','🏃','Coach Ace','Personal training','Beauty & style','Training session','Small steps add up.'],
 ['drip-king','👕','Drip King','Clothing & streetwear','Fashion & art','Shirt or outfit','Wear something that tells your story.'],
 ['golden-jade','💎','Golden Jade','Jewelry','Fashion & art','Custom jewelry','Find something worth remembering.'],
 ['sole-rico','👟','Sole Rico','Sneakers','Fashion & art','Sneakers','What would you step out in?'],
 ['stitch-queen','🧵','Stitch Queen','Custom clothing','Fashion & art','Custom garment or alteration','A little thread can change the whole look.'],
 ['canvas-kai','🎨','Canvas Kai','Paintings & art','Fashion & art','Artwork or a custom piece','What kind of art would make your room feel like yours?'],
 ['dj-tempo','🎧','DJ Tempo','Music & entertainment','Fashion & art','Music event or DJ service','Every neighborhood has its own sound.'],
 ['lens-lola','📷','Lens Lola','Photography & video','Fashion & art','Photo session or video','Every moment has a story.'],
 ['georgia','🧶','Georgia · Gercia Rugs','Rugs & home décor','Home & local services','Rug or home décor','Every rider needs a rug. Pick a design that feels like you.'],
 ['woody','🪵','Woody','Carpentry & furniture','Home & local services','Furniture or woodwork','Let’s build something that lasts.'],
 ['green-thumb','🪴','Green Thumb','Plants & gardening','Home & local services','Plants or garden supplies','Make a little room for green.'],
 ['sparkle-sam','🧹','Sparkle Sam','Cleaning services','Home & local services','Home cleaning','Make your space feel fresh again.'],
 ['wrench-mack','🔧','Wrench Mack','Automotive services','Home & local services','Maintenance or auto repair','Keep your ride ready for the road.'],
 ['quickstep','📦','Quickstep','Delivery & errands','Home & local services','Local delivery or an errand','Need something picked up in your neighborhood?']
].map(([id,icon,name,category,group,item,dialogue])=>({id,icon,name,category,group,item,dialogue}));
const groups=[...new Set(merchants.map(x=>x.group))];
const byId = id => merchants.find(x=>x.id===id);
const escape = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd = v => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(v);
const clean = (v,max=100) => typeof v==='string'?v.trim().slice(0,max):'';
export function loadWishlist() {
 try {
  const d=JSON.parse(localStorage.getItem(STORE_KEY)||'null');
  if(d?.version===1 && Array.isArray(d.items)) return {version:1,area:clean(d.area,80),items:d.items.filter(x=>x && byId(x.merchant)&&typeof x.id==='string').slice(0,150).map(x=>({id:clean(x.id),merchant:x.merchant,area:clean(x.area,80),favorite:clean(x.favorite),item:clean(x.item,120),price:typeof x.price==='number'&&Number.isFinite(x.price)&&x.price>0?x.price:null}))};
 } catch {}
 return {version:1,area:'',items:[]};
}
export function createRiverCityMarketplace({host,onOpen,onClose,onRugShop,canCustomize}) {
 let data=loadWishlist(), opened=false, previousPaused, previousFocus, flow='browse', storageOk=true;
 const root=document.createElement('section');
 root.id='river-city-overlay'; root.hidden=true; root.setAttribute('role','dialog'); root.setAttribute('aria-modal','true'); root.setAttribute('aria-label','River City Marketplace');
 root.innerHTML='<div class="river-shell"><div class="river-header"><div><div class="river-kicker">RAVEN RUG · NEIGHBORHOOD EDITION</div><h2>River City Marketplace</h2></div><button class="river-close" id="river-close" aria-label="Leave River City">×</button></div><div id="river-content" class="river-content"></div></div>';
 host.append(root);
 const content=root.querySelector('#river-content');
 function persist(){try{localStorage.setItem(STORE_KEY,JSON.stringify(data));storageOk=true;}catch{storageOk=false;}return storageOk;}
 const privateNote=()=>`<p class="river-note">Prototype storefronts · No real purchases, live prices, orders or inventory reservations. Your city and wishlist stay in this browser.${storageOk?'':' Browser storage is unavailable; changes last only for this visit.'}</p>`;
 function showMarket(){
  flow='browse';
  content.innerHTML=`<div class="river-hero"><div class="river-hero-copy"><span>27 neighborhood merchants</span><h3>What are you saving toward?</h3><p>Meet a merchant, tell them where you like to shop, and keep a price goal for something you want.</p></div></div>
  <div class="river-location"><label for="river-area">Your city or ZIP <small>(optional)</small></label><div><input id="river-area" maxlength="80" value="${escape(data.area)}" placeholder="e.g. Danville, VA" autocomplete="off"><button class="river-action" id="river-area-save">Save area</button></div><span id="river-area-status" role="status"></span></div>
  <div class="river-tools"><button class="river-action" id="river-wishlist">My wishlist · ${data.items.length}</button><label class="river-filter">Find a merchant <input id="river-search" placeholder="Search food, barber, rugs…" autocomplete="off"></label></div>
  <div id="river-stalls"></div>${privateNote()}`;
  const stalls=content.querySelector('#river-stalls');
  function draw(filter='') {
   const f=filter.trim().toLowerCase();
   stalls.innerHTML=groups.map(g=>{const list=merchants.filter(m=>m.group===g&&[m.name,m.category,m.item].join(' ').toLowerCase().includes(f));return list.length?`<section class="river-aisle"><h3>${g}</h3><div class="river-grid">${list.map(m=>`<button class="river-stall" data-merchant="${m.id}"><span class="river-icon">${m.icon}</span><span class="river-person">${escape(m.name)}</span><span class="river-category">${escape(m.category)}</span></button>`).join('')}</div></section>`:'';}).join('')||'<p>No matching merchants. Try another search.</p>';
   stalls.querySelectorAll('[data-merchant]').forEach(b=>b.addEventListener('click',()=>showMerchant(b.dataset.merchant)));
  }
  draw();
  content.querySelector('#river-search').addEventListener('input',e=>draw(e.target.value));
  content.querySelector('#river-area-save').addEventListener('click',()=>{data.area=clean(content.querySelector('#river-area').value,80);persist();content.querySelector('#river-area-status').textContent=storageOk?'Area saved on this device.':'Area saved for this visit only.';});
  content.querySelector('#river-wishlist').addEventListener('click',showWishlist);
  content.scrollTop=0;
 }
 function showMerchant(id,edit=null,selection=false){
  const m=byId(id); if(!m)return;
  flow=selection?'rug-entry':'merchant';
  const row=edit||{};
  content.innerHTML=`<button class="river-link" id="river-back">${selection?'← Return to title':'← Back to the market'}</button><div class="river-shop"><div class="river-shop-icon">${m.icon}</div><div><div class="river-kicker">${escape(m.category)}</div><h3>${escape(m.name)}</h3><p>“${escape(m.dialogue)}”</p></div></div>
  ${id==='georgia'?`<div class="river-rug-preview"><img src="./assets/raven-rug.webp" alt="Raven Rug game artwork"><div><h3>The flying rug collection</h3><p>Visit Georgia's concept shop before choosing your rider and rug. The original game customization is just ahead.</p>${selection||canCustomize?.()?'<button class="river-action" id="river-pick-rug">Choose my flying rug</button>':'<p>Choose a new flying rug from Georgia before your next adventure.</p>'}<p class="river-note">Proposed character credit; not an official storefront or endorsement.</p></div></div>`:''}
  ${selection?'':`<form id="river-goal-form" class="river-form"><h3>${edit?'Edit your wishlist item':'Add your shopping goal'}</h3><label for="river-favorite">Favorite place for ${escape(m.category.toLowerCase())} in your area <small>(optional)</small></label><input id="river-favorite" maxlength="100" placeholder="A local shop, market or independent seller" value="${escape(row.favorite||'')}" autocomplete="off"><label for="river-item">What would you like to save toward?</label><input id="river-item" maxlength="120" required value="${escape(row.item||'')}" placeholder="${escape(m.item)}" autocomplete="off"><label for="river-price">Your estimated price in USD <small>(optional)</small></label><input id="river-price" type="number" min="0.01" max="10000000" step=".01" inputmode="decimal" value="${row.price??''}" placeholder="0.00"><button class="river-action" type="submit">${edit?'Update wishlist':'Save to my wishlist'}</button><span id="river-form-status" role="status"></span></form>`}
  ${privateNote()}`;
  content.querySelector('#river-back').addEventListener('click',()=>selection?close():showMarket());
  content.querySelector('#river-pick-rug')?.addEventListener('click',()=>{close();onRugShop?.(selection);});
  content.querySelector('#river-goal-form')?.addEventListener('submit',e=>{
   e.preventDefault();const item=clean(content.querySelector('#river-item').value,120);
   const input=content.querySelector('#river-price').value, price=input===''?null:Number(input);
   if(!item|| (price!==null&&(!Number.isFinite(price)||price<=0||price>10000000))) {content.querySelector('#river-form-status').textContent='Enter an item and a valid positive price, if known.';return;}
   if(!edit && data.items.length>=150){content.querySelector('#river-form-status').textContent='Your wishlist is full; remove an item first.';return;}
   const result={id:edit?.id||globalThis.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random(),merchant:m.id,area:edit?.area??data.area,favorite:clean(content.querySelector('#river-favorite').value),item,price:price!==null?Math.round(price*100)/100:null};
   if(edit)data.items=data.items.map(x=>x.id===edit.id?result:x);else data.items.push(result);
   persist();showWishlist();
  });
  content.scrollTop=0;
 }
 function showWishlist(){
  flow='wishlist';
  const known=data.items.filter(x=>x.price!==null);
  const total=known.reduce((sum,x)=>sum+Math.round(x.price*100),0)/100;
  content.innerHTML=`<button class="river-link" id="river-back">← Back to the market</button><div class="river-wishlist-header"><div><div class="river-kicker">MY LOCAL SHOPPING GOALS</div><h3>My wishlist</h3><p>${data.items.length} saved goal${data.items.length!==1?'s':''}</p></div><div><span>Known price goals</span><strong>${usd(total)}</strong><small>${data.items.length-known.length} without a price</small></div></div>
  ${data.items.length?data.items.map((x,i)=>`<article class="river-wish"><div><b>${escape(x.item)}</b><span>${escape(byId(x.merchant).category)}${x.area?' · '+escape(x.area):''}</span>${x.favorite?`<span>Favorite: ${escape(x.favorite)}</span>`:''}</div><strong>${x.price===null?'No estimate':usd(x.price)}</strong><div class="river-wish-actions"><button class="river-link" data-edit="${i}">Edit</button><button class="river-link" data-remove="${i}">Remove</button></div></article>`).join(''):'<p class="river-empty">Your wishlist is empty. Visit any merchant to save your first shopping goal.</p>'}
  <p class="river-note">These are your own price estimates, not shop quotes or actual account balances. No money has moved.</p>${privateNote()}`;
  content.querySelector('#river-back').addEventListener('click',showMarket);
  content.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>{const x=data.items[Number(b.dataset.edit)];if(x)showMerchant(x.merchant,x);}));
  content.querySelectorAll('[data-remove]').forEach(b=>b.addEventListener('click',()=>{data.items.splice(Number(b.dataset.remove),1);persist();showWishlist();}));
  content.scrollTop=0;
 }
 function open(opts={}){
  if(opened)return;
  previousFocus=document.activeElement;previousPaused=onOpen?.();opened=true;root.hidden=false;
  root.querySelector('#river-close').focus();
  if(opts.rugEntry) showMerchant('georgia',null,true); else showMarket();
 }
 function close(){
  if(!opened)return;
  opened=false;root.hidden=true;onClose?.(previousPaused);
  if(previousFocus?.isConnected)previousFocus.focus();
 }
 root.querySelector('#river-close').addEventListener('click',close);
 root.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}
  if(e.key==='Tab'){
   const all=[...root.querySelectorAll('button,input,[tabindex="0"]')].filter(x=>!x.disabled&&x.offsetParent!==null);
   if(e.shiftKey&&document.activeElement===all[0]){e.preventDefault();all.at(-1)?.focus();}
   else if(!e.shiftKey&&document.activeElement===all.at(-1)){e.preventDefault();all[0]?.focus();}
  }
 });
 return {open,close,isOpen:()=>opened};
}

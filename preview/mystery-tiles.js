(() => {
  'use strict';
  const copy = {
    es: {demo:'Vista previa · sin premios reales',storeTitle:'Las mejores jugadas empiezan juntas.',open:'Descubre tu sorpresa',proposalTitle:'Premios propuestos',proposalIntro:'Bonos fijos, con compra mínima y sin acumular promociones. Elige uno para probar su pantalla.',tier1:'desde $2,500',tier2:'desde $4,000',tier3:'desde $6,000',title:'Una ficha.<br><em>Una sorpresa.</em>',subtitle:'Elige una y descubre un detalle para tu próxima jugada.',hint:'Tres fichas. Un detalle hecho para ti.',skip:'Seguir explorando',example:'Ver cómo se aplicaría',resultTerms:'Un bono por pedido. No acumulable. Vigencia propuesta: 7 días.',rulesTitle:'Premios y condiciones',rules:'Propuesta para México: $100 en compras desde $2,500; $150 desde $4,000; o $200 desde $6,000 MXN. Mínimo sobre productos elegibles, sin envío. No se combina con descuentos, referidos ni productos ya rebajados. Sujeto a aprobación.',odds:'Distribución propuesta: 60% / 30% / 10%, respectivamente. Esta demo no genera cupones, no pide tus datos y no modifica el carrito.',close:'Cerrar',group:'Elige una ficha',tile:['Elegir la primera ficha','Elegir la segunda ficha','Elegir la tercera ficha'],bonus:'BONO',result:amount=>`Un detalle de $${amount} para ti.`,minimum:amount=>`En tu próxima compra desde $${amount.toLocaleString('en-US')} MXN.`,subtotal:'Productos elegibles',discount:'Tu bono',total:'Total antes de envío',simulation:'Ejemplo ilustrativo. No es un cupón ni un pedido.'},
    en: {demo:'Preview · no real rewards',storeTitle:'The best moments begin together.',open:'Reveal your surprise',proposalTitle:'Proposed rewards',proposalIntro:'Fixed rewards with a minimum spend, never combined with other offers. Pick one to preview its reveal.',tier1:'from MXN $2,500',tier2:'from MXN $4,000',tier3:'from MXN $6,000',title:'One tile.<br><em>A little surprise.</em>',subtitle:'Pick a tile. Find a little joy for your next game.',hint:'Three tiles. A little something for you.',skip:'Keep exploring',example:'See how it would work',resultTerms:'One reward per order. No stacking. Proposed validity: 7 days.',rulesTitle:'Rewards & conditions',rules:'Mexico proposal: MXN $100 on orders from $2,500; $150 from $4,000; or $200 from $6,000. Minimum spend on eligible products, excluding shipping. Cannot be combined with discounts, referral codes or reduced-price products. Subject to approval.',odds:'Proposed distribution: 60% / 30% / 10%, respectively. This demo creates no coupons, collects no data and does not change your cart.',close:'Close',group:'Pick a tile',tile:['Pick the first tile','Pick the second tile','Pick the third tile'],bonus:'REWARD',result:amount=>`A little $${amount} joy, just for you.`,minimum:amount=>`On your next order from MXN $${amount.toLocaleString('en-US')}.`,subtotal:'Eligible products',discount:'Your reward',total:'Total before shipping',simulation:'Illustrative example. Not a coupon or an order.'}
  };
  const prizes=[{amount:100,minimum:2500,weight:60},{amount:150,minimum:4000,weight:30},{amount:200,minimum:6000,weight:10}];
  const dialog=document.querySelector('#game'),tiles=[...document.querySelectorAll('[data-tile]')];
  let lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'es',chosen=null,timer=null,flipTimer=null,returnFocus=null;
  function translate(){
    document.documentElement.lang=lang;
    document.querySelectorAll('[data-copy]').forEach(el=>{const value=copy[lang][el.dataset.copy];if(el.dataset.copy==='title')el.innerHTML=value;else el.textContent=value;});
    document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===lang)));
    document.querySelector('#close-game').setAttribute('aria-label',copy[lang].close);
    document.querySelector('.tiles').setAttribute('aria-label',copy[lang].group);
    tiles.forEach((tile,i)=>{tile.setAttribute('aria-label',copy[lang].tile[i]);tile.querySelector('.bonus-word').textContent=copy[lang].bonus;});
  }
  function reset(){
    clearTimeout(timer);clearTimeout(flipTimer);chosen=null;dialog.classList.remove('revealed');
    document.querySelector('#result').hidden=true;document.querySelector('#receipt').hidden=true;
    document.querySelector('#pick-footer').hidden=false;
    tiles.forEach((tile,i)=>{tile.disabled=false;tile.classList.remove('is-chosen','is-muted','is-revealed');tile.querySelector('.bonus-value').textContent='';tile.setAttribute('aria-label',copy[lang].tile[i]);tile.querySelector('.tile-back').setAttribute('aria-hidden','true');});
  }
  function open(){returnFocus=document.activeElement;reset();if(!dialog.open)dialog.showModal();document.querySelector('#game-title').focus({preventScroll:true});}
  function pick(index,forced){
    if(chosen)return;
    const n=Math.random()*100;
    chosen=forced || prizes[n<60?0:n<90?1:2];
    tiles.forEach((tile,i)=>{tile.disabled=true;tile.classList.add(i===index?'is-chosen':'is-muted');if(i===index){tile.querySelector('.bonus-value').textContent='$'+chosen.amount;tile.querySelector('.tile-back').setAttribute('aria-hidden','false');tile.setAttribute('aria-label',copy[lang].result(chosen.amount));}});
    flipTimer=setTimeout(()=>tiles[index].classList.add('is-revealed'),325);
    timer=setTimeout(()=>{
      document.querySelector('#pick-footer').hidden=true;
      document.querySelector('#result-title').textContent=copy[lang].result(chosen.amount);
      document.querySelector('#result-minimum').textContent=copy[lang].minimum(chosen.minimum);
      document.querySelector('#result').hidden=false;
      document.querySelector('#show-example').focus({preventScroll:true});
    },650);
  }
  tiles.forEach((tile,i)=>tile.addEventListener('click',()=>pick(i)));
  document.querySelector('#open-game').addEventListener('click',open);
  ['close-game','skip-game'].forEach(id=>document.getElementById(id).addEventListener('click',()=>dialog.close()));
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
  dialog.addEventListener('close',()=>{clearTimeout(timer);clearTimeout(flipTimer);returnFocus?.focus();});
  document.querySelectorAll('[data-lang]').forEach(el=>el.addEventListener('click',()=>{lang=el.dataset.lang;translate();open();}));
  document.querySelectorAll('[data-preview-prize]').forEach(el=>el.addEventListener('click',()=>{open();pick(1,prizes[Number(el.dataset.previewPrize)]);}));
  document.querySelector('#show-example').addEventListener('click',()=>{
    const receipt=document.querySelector('#receipt');receipt.replaceChildren();
    [[copy[lang].subtotal,chosen.minimum],[copy[lang].discount,-chosen.amount],[copy[lang].total,chosen.minimum-chosen.amount]].forEach(([label,value])=>{const line=document.createElement('p'),name=document.createElement('span'),amount=document.createElement('strong');name.textContent=label;amount.textContent=new Intl.NumberFormat(lang==='es'?'es-MX':'en-US',{style:'currency',currency:'MXN',currencyDisplay:'code',maximumFractionDigits:0}).format(value);line.append(name,amount);receipt.append(line);});
    const note=document.createElement('small');note.textContent=copy[lang].simulation;receipt.append(note);receipt.hidden=false;
  });
  translate();open();
})();

const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {quoteItems,cartDisplayPrices}=require('../lib/checkout-prices');
const promotion={discountPct:15,labelEs:'Descuento especial por últimas unidades',labelEn:'Special discount on the last remaining units'};
const noel={id:103,sku:'MAT-Merry',name:'Mat Noel',price:1400,priceUsd:90,promotion};
const other={id:10,sku:'MAT-004',name:'Mat Velvet',price:1200,priceUsd:80};
const context={window:{},document:{createElement:tag=>({tag})}};
vm.runInNewContext(fs.readFileSync('js/catalog.js','utf8'),context);
test('Noel discount uses each currency without modifying list prices or other products',()=>{
 const original=JSON.stringify([noel,other]);
 for(const [currency,expected] of [['MXN',1190],['USD',76.5]]) {
  const lines=quoteItems([noel,other],[{sku:noel.sku,qty:2},{sku:other.sku,qty:1}],currency);
  assert.equal(lines[0].unit_price,expected);assert.equal(lines[0].product_discount_pct,15);
  assert.equal(lines[1].unit_price,currency==='MXN'?1200:80);
  assert.equal(cartDisplayPrices([noel],[{sku:noel.sku,qty:1}],currency)[0].unit_price,expected);
 }
 assert.equal(JSON.stringify([noel,other]),original);
});
test('Noel promotion uses the greater discount, never compounds with a coupon',()=>{
 assert.equal(quoteItems([noel],[{sku:noel.sku,qty:1}],'MXN',10)[0].unit_price,1190);
 assert.equal(quoteItems([noel],[{sku:noel.sku,qty:1}],'MXN',20)[0].unit_price,1120);
 assert.throws(()=>quoteItems([{...noel,soldOutEs:true}],[{sku:noel.sku,qty:1}],'MXN'),/sold out/);
});
test('catalog and product helpers show the promotional and original price in both languages',()=>{
 const catalog=context.window.MJCatalog;
 for(const [english,expected,label] of [[false,'$1190.00 MXN',promotion.labelEs],[true,'$76.50 USD',promotion.labelEn]]) {
  assert.equal(catalog.price(noel,english),expected);
  const html=catalog.card(noel,'/noel.jpg',catalog.price(noel,english),english).innerHTML;
  assert.ok(html.includes(label));assert.match(html,/−15%/);assert.match(html,/<del/);
 }
 assert.equal(catalog.promotionMarkup(other,false),'');
});

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
class Element {
  constructor(tag) { this.tag=tag; this.children=[]; this.events={}; this.attributes={}; this.style={}; this.paused=true; this.loads=0; this.classes=new Set(); this.classList={add:c=>this.classes.add(c),toggle:(c,on)=>on?this.classes.add(c):this.classes.delete(c)}; }
  appendChild(child) { this.children.push(child); child.parentElement=this; }
  replaceChildren() { this.children=[]; }
  setAttribute(k,v) { this.attributes[k]=v; }
  removeAttribute(k) { delete this.attributes[k]; }
  getAttribute(k) { return k==='src'?this.src:this.attributes[k]; }
  addEventListener(event,handler) { this.events[event]=handler; if(event==='click')this.click=handler; }
  removeEventListener(event) { delete this.events[event]; }
  remove() { this.parentElement.children=this.parentElement.children.filter(child=>child!==this); }
  play() { this.paused=false; this.events.play?.(); return Promise.resolve(); }
  querySelector() { return null; }
  querySelectorAll() { return this.children; }
  pause() { this.paused=true; }
  load() { this.loads++; }
}
function gallery(videos,english=false,photos=['/photo.jpg'],muted=[],primary=null,framing={},reducedMotion=false) {
  const wrap=new Element('div'),main=new Element('img'),thumbs=new Element('div');wrap.appendChild(main);
  const ctx={window:{addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:reducedMotion})},document:{addEventListener(){},removeEventListener(){},getElementById:id=>id==='pdp-main-img'?main:thumbs,createElement:tag=>new Element(tag)}};
  vm.runInNewContext(fs.readFileSync('js/catalog.js','utf8'),ctx);
  vm.runInNewContext(fs.readFileSync('js/product-gallery.js','utf8'),ctx);
  ctx.window.MJProductGallery(photos,videos,'Product',english,muted,primary,framing);
  return {wrap,main,thumbs,player:wrap.children.find(c=>c.tag==='video')};
}
test('photo-only products keep their primary image without an empty player',()=>{
  const {wrap,thumbs}=gallery([]);assert.equal(wrap.children.length,1);assert.equal(thumbs.children.length,0);
});
test('published videos autoplay and stop when a photo is selected',()=>{
  const {main,player,thumbs}=gallery(['/clip.mp4']);
  assert.equal(player.controls,false);assert.equal(player.playsInline,true);assert.equal(player.hidden,true);assert.equal(player.src,undefined);
  thumbs.children[1].click();assert.equal(player.src,'/clip.mp4');assert.equal(player.loads,1);assert.equal(player.hidden,false);assert.equal(main.hidden,true);
  player.paused=false;thumbs.children[0].click();assert.equal(player.paused,true);assert.equal(player.hidden,true);assert.equal(main.src,'/photo.jpg');assert.equal(main.hidden,false);
  assert.equal(thumbs.children[0].attributes['aria-pressed'],'true');assert.equal(thumbs.children[1].attributes['aria-pressed'],'false');
});
test('gallery controls use the active storefront language',()=>{
  for(const [english,label] of [[false,'Ver video 2'],[true,'View video 2']])assert.equal(gallery(['/clip.mp4'],english).thumbs.children[1].attributes['aria-label'],label);
});

test('a video-only gallery autoplays muted',()=>{
  const {main,player}=gallery(['/clip.mp4'],false,[]);
  assert.equal(main.hidden,true);assert.equal(player.hidden,false);assert.equal(player.src,'/clip.mp4');assert.equal(player.paused,false);
});

test('each video starts with its saved sound preference, including on repeat selection',()=>{
 const {player,thumbs}=gallery(['/silent.mp4','/sound.mp4'],true,undefined,['/silent.mp4']);
 thumbs.children[1].click();assert.equal(player.muted,true);assert.equal(player.defaultMuted,true);
 player.muted=false;thumbs.children[2].click();assert.equal(player.muted,true);assert.equal(player.defaultMuted,true);
 thumbs.children[1].click();assert.equal(player.muted,true);
});

test('a saved primary video opens first and retains its sound preference',()=>{
 const {main,player,thumbs}=gallery(['/one.mp4','/two.mp4'],false,undefined,['/two.mp4'],'/two.mp4');
 assert.equal(player.src,'/two.mp4');assert.equal(main.hidden,true);assert.equal(player.muted,true);assert.equal(player.paused,false);
 assert.equal(thumbs.children[0].attributes['aria-pressed'],'true');
 thumbs.children[1].click();assert.equal(main.hidden,false);assert.equal(player.paused,true);
});
test('an unavailable primary video falls back to the photo',()=>{
 const {player}=gallery(['/one.mp4'],false,undefined,[],'/removed.mp4');assert.equal(player.hidden,true);
});

test('gallery uses saved crop and never stretches the source',()=>{
 const {player}=gallery(['/clip.mp4'],false,[],[],'/clip.mp4',{'/clip.mp4':{fit:'cover',x:20,y:70}});
 assert.equal(player.style.objectFit,'cover');assert.equal(player.style.objectPosition,'20% 70%');assert.equal(player.loop,true);assert.equal(player.autoplay,true);assert.equal(player.muted,true);
});

test('autoplay does not expose a play or pause button',()=>{
 const {wrap,player}=gallery(['/clip.mp4'],false,[],['/clip.mp4']);
 assert.equal(player.paused,false);assert.equal(player.controls,false);
 assert.equal(player.attributes.autoplay,'');assert.equal(player.attributes['webkit-playsinline'],'');
 const actions=wrap.children.find(child=>child.className==='mj-video-actions');
 assert.equal(actions.children.length,0);
});

test('explicit reduced-motion preference keeps a still photo with no play button',()=>{
 const {player,wrap}=gallery(['/clip.mp4'],false,['/photo.jpg'],['/clip.mp4'],'/clip.mp4',{},true);
 assert.equal(player.autoplay,false);assert.equal(player.paused,true);assert.equal(player.poster,'/photo.jpg');
 assert.equal(wrap.children.find(child=>child.className==='mj-video-actions').children.length,0);
});

const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={window:{},document:{createElement:tag=>({tag})}};
vm.runInNewContext(fs.readFileSync('js/catalog.js','utf8'),context);
const card=context.window.MJCatalog.card;
test('catalog primary videos have independent controls and retain the product link',()=>{
 for(const english of [true,false]){
  const result=card({id:62,name:'Tiles',videos:['https://test/video.mp4'],primaryVideo:'https://test/video.mp4',mutedVideos:['https://test/video.mp4']},'/photo.jpg','$10',english);
  assert.equal(result.tag,'div');assert.match(result.innerHTML,/<video[^>]*autoplay loop muted playsinline preload="metadata"/);assert.match(result.innerHTML,/<a href="product.html#62"/);assert.match(result.innerHTML,/poster="\/photo.jpg"/);
 }
});
test('a missing or unpublished primary video keeps the photo card',()=>{
 for(const primaryVideo of [null,'https://test/private.mp4']){
  const result=card({id:62,name:'Tiles',videos:[],primaryVideo},'/photo.jpg','$10',false);
  assert.equal(result.tag,'a');assert.doesNotMatch(result.innerHTML,/<video/);assert.match(result.innerHTML,/<img/);
 }
});

test('relative public media URLs resolve to Proax rather than the storefront',()=>{
 for(const prefix of ['/api/public/media','/public/media']){
  const url=prefix+'?key=products%2Fvideos%2F31%2Ftest.mp4';
  const result=card({id:62,name:'Tiles',videos:[url],primaryVideo:url,mutedVideos:[url]},'/photo.jpg','$10',false);
  assert.match(result.innerHTML,/<video src="https:\/\/proax\.app\/api\/public\/media\?key=/);assert.match(result.innerHTML,/ muted/);
 }
});

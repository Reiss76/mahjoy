const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={window:{},document:{createElement:tag=>({tag})}};
vm.runInNewContext(fs.readFileSync('js/catalog.js','utf8'),context);
const card=context.window.MJCatalog.card;
test('catalog primary videos have independent controls and retain the product link',()=>{
 for(const english of [true,false]){
  const result=card({id:62,name:'Tiles',videos:['https://test/video.mp4'],primaryVideo:'https://test/video.mp4',mutedVideos:['https://test/video.mp4']},'/photo.jpg','$10',english);
  assert.equal(result.tag,'div');assert.match(result.innerHTML,/<video[^>]*data-src=[^>]*muted playsinline preload="none"/);assert.match(result.innerHTML,/<a href="product.html#62"/);assert.match(result.innerHTML,/poster="\/photo.jpg"/);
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
  assert.match(result.innerHTML,/<video data-src="https:\/\/proax\.app\/api\/public\/media\?key=/);assert.match(result.innerHTML,/ muted/);
 }
});

test('card media deduplicates photos, keeps primary first and includes only supplied published videos',()=>{
 const media=context.window.MJCatalog.cardMedia({images:['/a.jpg','/b.jpg','/a.jpg'],videos:['/v.mp4'],primaryVideo:'/v.mp4'},'/a.jpg');
 assert.deepEqual(JSON.parse(JSON.stringify(media)),[{url:'/v.mp4',video:true},{url:'/a.jpg',video:false},{url:'/b.jpg',video:false}]);
});
test('multiple photos are browsable without wrapping the gallery in a product link',()=>{
 for(const english of [true,false]){
  const result=card({id:1,name:'Photo product',images:['/a.jpg','/b.jpg']},'/a.jpg','$10',english);
  assert.equal(result.tag,'div');assert.match(result.innerHTML,/class="mj-card-gallery"/);assert.match(result.innerHTML,/1 \/ 2/);
  assert.ok(result.innerHTML.indexOf('class="mj-card-gallery"')<result.innerHTML.indexOf('<a href='));
  assert.match(result.innerHTML,english?/Swipe to explore/:/Desliza para ver más/);
 }
});

test('explicit publication list includes published photos and excludes private originals',()=>{
 const items=context.window.MJCatalog.cardMedia({images:['private.jpg'],published_image_urls:['public1.jpg','public2.jpg']},'https://proax.app/api/public/media?key=public1.jpg');
 assert.deepEqual(JSON.parse(JSON.stringify(items)),[{url:'https://proax.app/api/public/media?key=public1.jpg',video:false},{url:'https://proax.app/api/public/media?key=public2.jpg',video:false}]);
 assert.equal(context.window.MJCatalog.cardMedia({images:['private.jpg'],published_image_urls:[]},null).length,0);
});

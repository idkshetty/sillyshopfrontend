import test from 'node:test';
import assert from 'node:assert/strict';
import {cartLines,subtotal,totalWithShipping,shippingForQuantity,shippingPaiseForQuantity,filterProducts,validateCustomer,safeImage,escapeHTML,CATEGORIES,isDiyKit} from '../frontend/js/commerce.js';
import {pruneCart} from '../frontend/js/cart-state.js';
const products=[{id:'a',title:'Landscape',description:'Mountain painting',category:'paintings',price:10.10,stock:2,visible:true},{id:'b',title:'Clay friend',description:'Small clay model',category:'clay-models',price:0.20,stock:3,visible:true},{id:'c',title:'Rock bird',description:'Painted river stone',category:'rock-paints',price:5.00,stock:2,visible:true},{id:'hidden',title:'Hidden',price:20,stock:5,visible:false},{id:'sold',title:'Sold',price:30,stock:0,visible:true}];
test('cart drops hidden, removed, sold out, duplicate and malformed lines; caps qty to 1 and allows unlimited distinct items',()=>{
  const result=cartLines([{id:'a',quantity:8},{id:'a',quantity:1},{id:'b',quantity:1.2},{id:'hidden',quantity:1},{id:'sold',quantity:1},{id:'gone',quantity:1},null],products);
  assert.equal(result.length,1);assert.equal(result[0].quantity,1);assert.equal(result[0].total,10.10);
  const manyProducts=Array.from({length:7},(_,i)=>({id:`p${i}`,title:`Art ${i}`,price:10,stock:2,visible:true}));
  const manyCart=cartLines(manyProducts.map(p=>({id:p.id,quantity:3})),manyProducts);
  assert.equal(manyCart.length,7);
  assert.ok(manyCart.every(line=>line.quantity===1));
});
test('pruneCart removes unavailable or sold-out items, clamps qty to 1, and emits user notes',()=>{
  const pruned=pruneCart(
    [{id:'a',quantity:5},{id:'b',quantity:2},{id:'hidden',quantity:1},{id:'sold',quantity:1},{id:'gone',quantity:1}],
    products,
    [{id:'gone',title:'Removed Sketch'}]
  );
  assert.equal(pruned.changed,true);
  assert.deepEqual(pruned.cart,[{id:'a',quantity:1},{id:'b',quantity:1}]);
  assert.deepEqual(pruned.removedIds,['hidden','sold','gone']);
  assert.equal(pruned.notes.length,5);
  assert.ok(pruned.notes.some(n=>n.includes('Landscape')&&n.includes('adjusted to 1')));
  assert.ok(pruned.notes.some(n=>n.includes('Clay friend')&&n.includes('adjusted to 1')));
  assert.ok(pruned.notes.some(n=>n.includes('Sold')&&n.includes('sold out')));
  assert.ok(pruned.notes.some(n=>n.includes('Hidden')&&n.includes('no longer available')));
  assert.ok(pruned.notes.some(n=>n.includes('Removed Sketch')&&n.includes('no longer available')));
  const clean=pruneCart([{id:'b',quantity:1}],products);
  assert.equal(clean.changed,false);
  assert.deepEqual(clean.notes,[]);
});
test('subtotal uses integer paise arithmetic',()=>assert.equal(subtotal(cartLines([{id:'a',quantity:1},{id:'b',quantity:1}],products)),10.30));
test('shipping multiplies ₹40 per total item quantity in totals and paise helpers',()=>{
  assert.equal(shippingForQuantity(1),40);
  assert.equal(shippingForQuantity(2),80);
  assert.equal(shippingPaiseForQuantity(2),8000);
  assert.equal(shippingPaiseForQuantity(3),12000);
  const one=cartLines([{id:'a',quantity:1}],products);
  const two=cartLines([{id:'a',quantity:1},{id:'b',quantity:1}],products);
  const three=cartLines([{id:'a',quantity:1},{id:'b',quantity:1},{id:'c',quantity:1}],products);
  assert.equal(totalWithShipping(one),50.10);
  assert.equal(totalWithShipping(two),90.30);
  assert.equal(totalWithShipping(three),135.30);
  assert.equal(totalWithShipping([]),0);
});
test('public category, search, availability and price sorting compose',()=>{
  assert.deepEqual(filterProducts(products,{search:'CLAY',available:true}).map(p=>p.id),['b']);
  assert.deepEqual(filterProducts(products,{category:'paintings'}).map(p=>p.id),['a']);
  assert.deepEqual(filterProducts(products,{sort:'price-asc',available:true}).map(p=>p.id),['b','c','a']);
  assert.equal(CATEGORIES.length,4);
});
const customer={email:'preview@example.com',phone:'+91 9876543210',firstName:'Sample',lastName:'Customer',address:'12 Example Lane',apartment:'',city:'Bengaluru',state:'Karnataka',postalCode:'560001',country:'India',notes:'',consent:true,location:{latitude:12.9716,longitude:77.5946,source:'pin',accuracy:0,formattedAddress:'Bengaluru',confirmed:true}};
test('checkout validates contact, delivery and consent',()=>{
  assert.equal(validateCustomer(customer),'');
  for(const change of [{email:'bad'},{phone:'123'},{postalCode:'000000'},{firstName:' '},{address:''},{country:'UK'},{consent:false},{location:null},{location:{...customer.location,confirmed:false}}])assert.ok(validateCustomer({...customer,...change}));
});
test('product content and URLs cannot inject HTML or javascript',()=>{
  assert.equal(safeImage('javascript:alert(1)','fallback'),'fallback');
  assert.equal(safeImage('data:text/html,hello','fallback'),'fallback');
  assert.equal(safeImage('https://example.com/art.jpg'),'https://example.com/art.jpg');
  assert.equal(escapeHTML('<img src=x onerror="bad">'),'&lt;img src=x onerror=&quot;bad&quot;&gt;');
});
test('promotions compute bundle tiers, promo codes and 1 rupee payable floor',async()=>{
  const {normalizePromos,calculateDiscounts,nextBundleHint}=await import('../frontend/js/promotions.js');
  const promos=normalizePromos({
    codes:[
      {code:' haha10 ',type:'percent',value:10,maxDiscount:40,minSubtotal:200,active:true,label:'10% off up to ₹40'},
      {code:'FREESHIP',type:'free_shipping',value:0,minSubtotal:0,active:true},
      {code:'FLAT9999',type:'fixed',value:9999,minSubtotal:0,active:true}
    ],
    bundles:[
      {id:'b5',minQty:5,discountType:'percent',value:20,active:true},
      {id:'b2',minQty:2,discountType:'fixed',value:50,active:true,label:'Duo pack ₹50 off'}
    ]
  });
  assert.deepEqual(promos.bundles.map(b=>b.minQty),[2,5]);
  const res1=calculateDiscounts({subtotalPaise:50000,totalQty:2,shippingPaise:4000,promoCode:'haha10',promos});
  assert.equal(res1.bundleDiscountPaise,5000);
  assert.equal(res1.appliedCode,'HAHA10');
  assert.equal(res1.codeDiscountPaise,4000);
  assert.equal(res1.totalPaise,50000-5000-4000+4000);
  const resShip=calculateDiscounts({subtotalPaise:25000,totalQty:1,shippingPaise:4000,promoCode:'FREESHIP',promos});
  assert.equal(resShip.freeShipping,true);
  assert.equal(resShip.shippingPaise,0);
  assert.equal(resShip.totalPaise,25000);
  const resMin=calculateDiscounts({subtotalPaise:10000,totalQty:1,shippingPaise:4000,promoCode:'HAHA10',promos});
  assert.equal(resMin.appliedCode,'');
  assert.match(resMin.promoError,/Add ₹100 more/);
  const resShipFreeItems=calculateDiscounts({subtotalPaise:5000,totalQty:1,shippingPaise:4000,promoCode:'FLAT9999',promos});
  assert.equal(resShipFreeItems.codeDiscountPaise,5000);
  assert.equal(resShipFreeItems.totalPaise,4000);
  const resFloor=calculateDiscounts({subtotalPaise:5000,totalQty:1,shippingPaise:0,promoCode:'FLAT9999',promos});
  assert.equal(resFloor.totalPaise,100);
  const hint=nextBundleHint(1,promos);
  assert.equal(hint?.minQty,2);
  assert.equal(hint?.remaining,1);
});

test('back attachment pricing toggles cleanly and DIY Kit detection keeps 4 primary categories',()=>{
  const art=[{id:'d1',title:'Paint Your Toad',productType:'DIY Kit',category:'paintings',price:300,stock:2,visible:true}];
  assert.equal(isDiyKit(art[0]),true);
  assert.equal(isDiyKit({productType:'Fridge Magnet'}),false);
  assert.equal(CATEGORIES.length,4);

  const offLines=cartLines([{id:'d1',quantity:1,attachmentId:'stand'}],art,{backAttachmentsEnabled:false});
  assert.equal(offLines[0].unitPrice,300);
  assert.equal(offLines[0].attachment,null);

  const onSettings={
    backAttachmentsEnabled:true,
    backAttachmentOptions:[
      {id:'magnet',label:'Fridge Magnet',shortLabel:'Magnet',price:20,enabled:true},
      {id:'tape',label:'Sticky Tape',shortLabel:'Sticky Tape',price:15,enabled:true},
      {id:'stand',label:'Desk Buddy Stand',shortLabel:'Desk Stand',price:50,enabled:true}
    ]
  };
  const defOn=cartLines([{id:'d1',quantity:1}],art,onSettings);
  assert.equal(defOn[0].attachment.id,'magnet');
  assert.equal(defOn[0].unitPrice,320);

  const standOn=cartLines([{id:'d1',quantity:1,attachmentId:'stand'}],art,onSettings);
  assert.equal(standOn[0].attachment.id,'stand');
  assert.equal(standOn[0].attachmentPrice,50);
  assert.equal(standOn[0].unitPrice,350);
  assert.equal(subtotal(standOn),350);
});

test('diyKitEnabled toggles DIY Paint Kit showcase, product cards, and filters cleanly',async()=>{
  const {normalizeSettings,normalizeDiyKit}=await import('../frontend/js/store-settings.js');
  const {homeMarkup,homeFilterPanelMarkup,diyKitShowcaseMarkup}=await import('../frontend/js/storefront-view.js');
  const items=[
    {id:'m1',title:'Moss Toad',productType:'Fridge Magnet',category:'clay-models',price:250,stock:1,visible:true,images:['https://example.com/m1.jpg']},
    {id:'d1',title:'Paint Your Cat',productType:'DIY Kit',category:'paintings',price:299,stock:2,visible:true,images:['https://example.com/d1.jpg']}
  ];

  const offSettings=normalizeSettings({diyKitEnabled:false});
  assert.equal(offSettings.diyKitEnabled,false);
  assert.equal(diyKitShowcaseMarkup(offSettings,items),'');
  const offHome=homeMarkup(items,offSettings);
  assert.ok(offHome.includes('Moss Toad'));
  assert.equal(offHome.includes('Paint Your Cat'),false);
  assert.equal(homeFilterPanelMarkup(items,{},offSettings).includes('DIY Kit'),false);

  const onSettings=normalizeSettings({
    diyKitEnabled:true,
    diyKit:{title:'Weekend DIY Paint Kit',priceHint:349,badgeText:'Custom DIY'}
  });
  assert.equal(onSettings.diyKitEnabled,true);
  assert.equal(normalizeDiyKit(onSettings.diyKit).priceHint,349);
  const onHome=homeMarkup(items,onSettings);
  assert.ok(onHome.includes('Weekend DIY Paint Kit'));
  assert.ok(onHome.includes('Paint Your Cat'));
  assert.ok(homeFilterPanelMarkup(items,{},onSettings).includes('DIY Kit'));
});

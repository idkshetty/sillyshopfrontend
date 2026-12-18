import {MAP_CONFIG} from './map-config.js';
import {escapeHTML as e} from './commerce.js';
import {decodeDigiPin,encodeDigiPin,featureAddress,featureLabel,formatDigiPin,haversineMeters,parseLocationQuery,validCoordinates,validLocation} from './location-utils.js';
import {loadScript} from './browser-library.js';

const PIN_ICON='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 1 1 13 0c0 5.3-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>';
const SAT_ICON='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m13 7-3-3-6 6 3 3m4 4 3 3 6-6-3-3M9 15l6-6M4 19a3 3 0 0 1 3-3m0 4a6 6 0 0 1-6-6"/></svg>';
const MAP_ICON='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/></svg>';
const MAP_PILL_ICON='<svg class="map-view-pill-icon" viewBox="0 0 576 512" aria-hidden="true"><path d="M384 476.1L192 421.2V35.9L384 90.8V476.1zm32-1.2V88.4L543.1 37.5c15.8-6.3 32.9 5.3 32.9 22.3V394.6c0 9.8-6 18.6-15.1 22.3L416 474.8zM15.1 95.1L160 37.2V423.6L32.9 474.5C17.1 480.8 0 469.2 0 452.2V117.4c0-9.8 6-18.6 15.1-22.3z"/></svg>';
const LOADER_ICON='<svg class="map-loader-spin" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
const HOUSE_ICON='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-5.5h5V20"/></svg>';
const NAV_ICON='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 18-8-8 18-2-7-8-3Z"/></svg>';
const SEARCH_ICON='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';
const COPY_ICON='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const CHECK_ICON='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>';
const RESET_ICON='<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
const CENTER_PIN_SVG='<svg viewBox="0 0 36 44" aria-hidden="true"><path d="M18 2C9.7 2 3 8.7 3 17c0 10.6 15 24 15 24s15-13.4 15-24C33 8.7 26.3 2 18 2Z" fill="#de6324" stroke="#ffffff" stroke-width="2.5"/><path d="M18 11.2 12 16v6.5h4.2v-3.8h3.6v3.8H24V16l-6-4.8Z" fill="#ffffff"/></svg>';

const pincodeCache=new Map();
export async function lookupIndianPincode(rawPin){
  const pin=String(rawPin||'').trim();
  if(!/^[1-9]\d{5}$/.test(pin))return null;
  if(pincodeCache.has(pin))return pincodeCache.get(pin);
  try{
    const res=await fetch(`https://api.postalpincode.in/pincode/${pin}`,{signal:AbortSignal.timeout(6000),credentials:'omit'});
    if(!res.ok)return null;
    const rows=await res.json();
    const list=Array.isArray(rows?.[0]?.PostOffice)?rows[0].PostOffice:[];
    if(!list.length)return null;
    const primary=list.find(po=>/delivery/i.test(String(po.DeliveryStatus||'')))||list[0];
    const info={
      pin,
      city:String(primary.District||primary.Block||primary.Name||'').trim(),
      state:String(primary.State||'').trim(),
      area:String(primary.Name||'').trim(),
      postOffices:list.map(po=>String(po.Name||'').trim()).filter(Boolean).slice(0,6)
    };
    pincodeCache.set(pin,info);
    return info;
  }catch{
    return null;
  }
}

export function mapPanel(location) {
  const hasPin = validLocation(location);
  const digi = hasPin ? (formatDigiPin(location.digipin) || encodeDigiPin(location.latitude, location.longitude)) : '';
  const pillText = hasPin
    ? (location.formattedAddress || `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`)
    : 'Pin your entrance or roof';
  return `<section class="delivery-pin delivery-pin-card${hasPin ? ' is-confirmed' : ''}" aria-label="Delivery location">
    <div class="map-compact-bar">
      <div class="map-compact-left">
        <span class="map-floating-pin-dot" aria-hidden="true">${PIN_ICON}</span>
        <div class="map-compact-info">
          <strong class="map-pin-state-title">${hasPin ? 'Delivery pin confirmed' : 'Delivery pin'}</strong>
          <span id="map-floating-address-text" class="map-compact-addr">${e(pillText)}</span>
          ${digi ? `<button type="button" class="map-digipin-copy" data-map="copy-digipin" data-map-digipin-badge data-digipin="${e(digi)}" title="Click to copy DIGIPIN">DIGIPIN · ${e(digi)}</button>` : '<button type="button" class="map-digipin-copy" data-map="copy-digipin" data-map-digipin-badge hidden></button>'}
          <span id="map-summary-distance" class="map-summary-distance" hidden></span>
          <p id="map-status" class="map-status" role="status"${hasPin ? ' hidden' : ''}>${hasPin ? 'Delivery pin confirmed.' : 'Required for India Post delivery.'}</p>
        </div>
      </div>
      <button type="button" class="map-view-pill${hasPin ? ' is-confirmed' : ''}" data-map="open">
        <span class="map-view-pill-bg" aria-hidden="true"></span>
        <span class="map-view-pill-content">
          ${MAP_PILL_ICON}
          <span class="map-view-pill-label">${hasPin ? 'Edit pin' : 'View on Map'}</span>
        </span>
      </button>
    </div>
    <div class="map-actions map-primary-pills"${hasPin ? ' hidden' : ''}>
      <button type="button" class="button map-pill-primary" data-map="device"${hasPin ? ' hidden' : ''}>Locate Me</button>
      <button type="button" class="button map-pill-confirm" data-map="confirm" hidden>Confirm pin</button>
    </div>
  </section>`;
}

export function mountDeliveryMap(root,{getAddress,onChange,onAddress,initial}) {
  let map,mapPromise=null,accuracyCircle,satelliteLayer,streetLayer,activeLayer='satellite',pending=initial&&validCoordinates(initial.latitude,initial.longitude)?{...initial,digipin:formatDigiPin(initial.digipin)||encodeDigiPin(initial.latitude,initial.longitude)}:null,disposed=false,results=[],suggestion=null,version=0,controller,timer,verifyTimer=0,invalidateTimer=0,mapReadyTimer=0,launchTimer=0,lastRequest=0,watchId=null,watchTimer=null,suppressNextMoveEnd=false,resyncingMap=false,mapResizeObserver=null;
  const cache=new Map(),refGeoCache=new Map();
  let distanceCheck={status:'idle',meters:null,pinMeters:null,message:'',overrideWarn:false,checkedVersion:-1};
  document.querySelectorAll('.map-picker-dialog').forEach(node=>node.remove());
  const sheet=document.createElement('dialog');
  sheet.className='map-picker-dialog';
  sheet.setAttribute('aria-label','Set delivery location');
  sheet.innerHTML=`
    <div class="map-sheet-header">
      <div class="map-sheet-handle" aria-hidden="true"></div>
      <div class="map-sheet-toprow">
        <div class="map-sheet-titlewrap">
          <span class="map-sheet-title-pin" aria-hidden="true">${PIN_ICON}</span>
          <div>
            <h2>Set Delivery Location</h2>
            <p id="map-sheet-status" class="map-status" role="status">Move the satellite map so the orange pin sits right on your roof or gate.</p>
          </div>
        </div>
        <button type="button" class="icon-button map-sheet-close" data-map="close" aria-label="Close map"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
      <div class="map-sheet-controls">
        <div class="map-layer-toggle" role="group" aria-label="Map view">
          <button type="button" class="map-layer-btn is-active" data-map="layer-satellite" aria-pressed="true">${SAT_ICON}<span>Satellite</span></button>
          <button type="button" class="map-layer-btn" data-map="layer-street" aria-pressed="false">${MAP_ICON}<span>Street</span></button>
        </div>
        <div class="map-sheet-searchbar">
          <span class="map-search-lens" aria-hidden="true">${SEARCH_ICON}</span>
          <input type="search" id="map-sheet-search" inputmode="search" enterkeyhint="search" placeholder="Area, landmark, 6-digit PIN, DIGIPIN, or Google Maps link" autocomplete="off">
          <button type="button" class="map-search-clear" data-map="clear-search" aria-label="Clear search"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
          <button type="button" class="button small map-search-submit" data-map="search">Search</button>
        </div>
      </div>
      <div id="map-results" class="map-results" aria-label="Address matches"></div>
    </div>
    <div class="map-sheet-stage">
      <div id="delivery-map" aria-label="Delivery location map. Pan or zoom until the center pin sits on your roof or gate."></div>
      <div class="map-stage-loader" aria-hidden="true">${LOADER_ICON}</div>
      <div class="map-center-pin" aria-hidden="true">${CENTER_PIN_SVG}<span class="map-center-pin-dot"></span></div>
      <button type="button" class="map-stage-locate-btn" data-map="device" title="Use my current location" aria-label="Locate Me">${NAV_ICON}</button>
    </div>
    <div class="map-sheet-footer">
      <div id="mapped-address" class="map-floating-card">
        <div class="map-floating-card-left">
          <span class="map-floating-home-icon" aria-hidden="true">${HOUSE_ICON}</span>
          <div class="map-floating-copy">
            <strong>Delivery pin</strong>
            <p id="mapped-address-text" class="map-floating-addr">Pan map to your gate, search a landmark, or paste a Google Maps link / DIGIPIN.</p>
            <div class="map-coords-line">
              <div id="pin-coordinates" class="map-coords-note">
                <button type="button" id="pin-digipin-row" class="map-coords-digipin" data-map="copy-digipin" title="Click to copy DIGIPIN" hidden></button>
                <span id="pin-gps-row" class="map-coords-gps"></span>
              </div>
              <button type="button" class="map-copy-btn" data-map="copy-coords" aria-label="Copy DIGIPIN and coordinates" title="Copy DIGIPIN and coordinates" hidden>${COPY_ICON}</button>
            </div>
            <p id="pin-distance-status" class="map-distance-status" role="status" hidden></p>
          </div>
        </div>
        <button type="button" class="map-card-action-btn" data-map="apply-address" hidden>${PIN_ICON}<span>Use address</span></button>
      </div>
      <div class="map-sheet-confirm-row">
        <button type="button" class="button map-confirm-cta" data-map="confirm" disabled>${CHECK_ICON}<span>Confirm delivery location</span></button>
        <button type="button" class="button outline map-reset-cta" data-map="clear">${RESET_ICON}<span>Reset</span></button>
      </div>
    </div>`;
  document.body.append(sheet);
  const centerPinEl=sheet.querySelector('.map-center-pin');

  const status=(text,{warn=false}={})=>{
    if(disposed)return;
    const s1=root.querySelector('#map-status');
    const s2=sheet.querySelector('#map-sheet-status');
    if(s1){s1.textContent=text;s1.classList.toggle('is-warn',Boolean(warn));}
    if(s2){s2.textContent=text;s2.classList.toggle('is-warn',Boolean(warn));}
  };
  const stopWatch=()=>{
    if(watchId!==null&&typeof navigator!=='undefined'&&navigator.geolocation?.clearWatch){
      try{navigator.geolocation.clearWatch(watchId);}catch{}
      watchId=null;
    }
    if(watchTimer){clearTimeout(watchTimer);watchTimer=null;}
  };
  const moveMapSmooth=(lat,lng,zoom=18)=>{
    if(!map)return;
    suppressNextMoveEnd=true;
    map.setView([lat,lng],zoom,{animate:false});
  };
  const syncSummaryCard=()=>{
    const isOk=validLocation(pending);
    const card=root.querySelector('.delivery-pin-card');
    if(card)card.classList.toggle('is-confirmed',isOk);
    const titleEl=root.querySelector('.map-pin-state-title');
    if(titleEl)titleEl.textContent=isOk?'Delivery pin confirmed':pending?'Confirm pin below':'Delivery pin';
    const openBtn=root.querySelector('[data-map="open"]');
    if(openBtn){
      openBtn.classList.toggle('is-confirmed',isOk);
      const labelEl=openBtn.querySelector('.map-view-pill-label');
      const nextText=isOk?'Edit pin':pending?'Adjust pin':'View on Map';
      if(labelEl)labelEl.textContent=nextText;
      else openBtn.textContent=nextText;
    }
    const actionsRow=root.querySelector('.map-primary-pills');
    const deviceBtn=root.querySelector('[data-map="device"]');
    const inlineConfirm=root.querySelector('.map-pill-confirm');
    const statusEl=root.querySelector('#map-status');
    if(deviceBtn)deviceBtn.hidden=isOk;
    if(inlineConfirm){inlineConfirm.hidden=isOk||!pending;inlineConfirm.disabled=isOk||!pending;}
    if(actionsRow)actionsRow.hidden=isOk;
    if(statusEl)statusEl.hidden=isOk;
  };
  const enabled=()=>{
    const button=sheet.querySelector('[data-map="confirm"]');
    if(button){
      button.disabled=!pending||distanceCheck.status==='error';
      button.classList.toggle('pin-confirmed',!!pending?.confirmed);
      const label=button.querySelector('span');
      if(label)label.textContent=distanceCheck.status==='warn'&&distanceCheck.overrideWarn?'Confirm pin anyway':'Confirm delivery location';
    }
    const clearBtn=sheet.querySelector('[data-map="clear"]');
    if(clearBtn)clearBtn.disabled=!pending;
    syncSummaryCard();
  };
  function setMapLayer(nextLayer){
    if(!map||nextLayer===activeLayer)return;
    if(nextLayer==='street'){map.removeLayer(satelliteLayer);streetLayer.addTo(map);}
    else{map.removeLayer(streetLayer);satelliteLayer.addTo(map);}
    activeLayer=nextLayer;
    sheet.querySelectorAll('[data-map^="layer-"]').forEach(btn=>{
      const selected=btn.dataset.map===`layer-${nextLayer}`;
      btn.classList.toggle('is-active',selected);
      btn.setAttribute('aria-pressed',String(selected));
    });
  }
  const clearResults=()=>{
    results=[];
    const resultsEl=sheet.querySelector('#map-results');
    if(resultsEl)resultsEl.innerHTML='';
  };
  const stageEl=sheet.querySelector('.map-sheet-stage');
  const markMapReady=()=>{
    if(disposed)return;
    clearTimeout(mapReadyTimer);
    stageEl?.classList.add('is-map-ready');
  };
  async function ensureMap(){
    if(map){map.invalidateSize();markMapReady();return;}
    if(!mapPromise){
      mapPromise=(async()=>{
        await loadScript('assets/vendor/leaflet.js');
        if(disposed||map)return;
        map=window.L.map(sheet.querySelector('#delivery-map'),{scrollWheelZoom:true,touchZoom:true,doubleClickZoom:true,keyboard:true,zoomControl:true,wheelPxPerZoomLevel:60,zoomSnap:0.5,maxZoom:22}).setView(pending?[pending.latitude,pending.longitude]:[22.5,79],pending?19:5);
        const imagery=window.L.tileLayer(MAP_CONFIG.satelliteTiles,{attribution:MAP_CONFIG.satelliteAttribution,maxZoom:22,maxNativeZoom:18}).on('tileerror',()=>status('Some satellite tiles could not load. Switch to Street map or retry before confirming.')).on('load',markMapReady);
        const roads=window.L.tileLayer(MAP_CONFIG.roadsTiles,{maxZoom:22,maxNativeZoom:18});
        const labels=window.L.tileLayer(MAP_CONFIG.labelsTiles,{maxZoom:22,maxNativeZoom:18});
        satelliteLayer=window.L.layerGroup([imagery,roads,labels]);
        streetLayer=window.L.tileLayer(MAP_CONFIG.tiles,{attribution:MAP_CONFIG.attribution,maxZoom:22,maxNativeZoom:19}).on('tileerror',()=>status('Some map tiles could not load. Retry your connection before confirming.')).on('load',markMapReady);
        satelliteLayer.addTo(map);
        clearTimeout(mapReadyTimer);
        mapReadyTimer=setTimeout(markMapReady,650);
        map.on('movestart',()=>{if(resyncingMap)return;if(!suppressNextMoveEnd){stopWatch();if(results.length)clearResults();}centerPinEl?.classList.add('is-panning');});
        map.on('moveend',()=>{
          centerPinEl?.classList.remove('is-panning');
          if(resyncingMap)return;
          if(suppressNextMoveEnd){suppressNextMoveEnd=false;return;}
          const c=map.getCenter();
          const pinAcc=map.getZoom()>=20?1:0;
          setPoint(c.lat,c.lng,'pin',pinAcc);
        });
        map.on('click',event=>{if(results.length)clearResults();map.panTo(event.latlng);});
        // Keep the spot under the centre pin fixed when the map box resizes
        // (e.g. a distance warning appears in the footer). Without this Leaflet
        // keeps its old size, the pin drifts and getCenter() reads a wrong point.
        const mapEl=sheet.querySelector('#delivery-map');
        if(mapEl&&typeof ResizeObserver==='function'){
          let lastW=mapEl.clientWidth,lastH=mapEl.clientHeight;
          mapResizeObserver=new ResizeObserver(()=>{
            const w=mapEl.clientWidth,h=mapEl.clientHeight;
            if(!map||disposed||!w||!h||(w===lastW&&h===lastH))return;
            lastW=w;lastH=h;
            const center=map.getCenter(),zoom=map.getZoom();
            resyncingMap=true;
            try{map.invalidateSize({pan:false});map.setView(center,zoom,{animate:false});}
            finally{resyncingMap=false;}
          });
          mapResizeObserver.observe(mapEl);
        }
        if(pending){placeMarker();updatePointUI();}
      })().finally(()=>{mapPromise=null;});
    }
    await mapPromise;
    if(!disposed&&map){
      map.invalidateSize();
      clearTimeout(invalidateTimer);
      invalidateTimer=setTimeout(()=>{if(!disposed&&map&&sheet.open)map.invalidateSize();},80);
    }
  }
  async function openSheet(){
    if(disposed)return;
    clearTimeout(sheet._closeTimer);
    clearTimeout(launchTimer);
    const pillBtn=root.querySelector('[data-map="open"]');
    if(pillBtn){
      pillBtn.classList.add('is-launching');
      launchTimer=setTimeout(()=>pillBtn.classList.remove('is-launching'),340);
    }
    sheet.classList.remove('is-closing','is-dragging');
    sheet.style.transform='';
    const searchInput=sheet.querySelector('#map-sheet-search');
    if(searchInput&&!searchInput.value.trim()){
      const c=getAddress?.()||{};
      const typed=[c.address,c.city,c.postalCode].filter(Boolean).join(', ');
      if(typed)searchInput.value=typed;
    }
    if(!sheet.open){
      sheet.classList.remove('is-open');
      sheet.showModal();
      requestAnimationFrame(()=>requestAnimationFrame(()=>{if(sheet.open)sheet.classList.add('is-open');}));
    }else{
      sheet.classList.add('is-open');
    }
    await ensureMap();
    if(!disposed&&map){
      if(pending)moveMapSmooth(pending.latitude,pending.longitude,Math.max(map.getZoom()||18,17));
      clearTimeout(invalidateTimer);
      invalidateTimer=setTimeout(()=>{if(!disposed&&map&&sheet.open)map.invalidateSize();},360);
    }
  }
  function closeSheet({immediate=false,fromDrag=false}={}){
    stopWatch();
    clearTimeout(launchTimer);
    root.querySelector('[data-map="open"]')?.classList.remove('is-launching');
    if(!sheet.open)return;
    clearTimeout(sheet._closeTimer);
    const reduced=matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if(immediate||reduced){
      sheet.classList.remove('is-open','is-closing','is-dragging');
      sheet.style.transform='';
      sheet.close();
      return;
    }
    sheet.classList.remove('is-open');
    sheet.classList.add('is-closing');
    if(fromDrag)requestAnimationFrame(()=>{sheet.style.transform='';});
    const finish=()=>{
      clearTimeout(sheet._closeTimer);
      sheet.removeEventListener('transitionend',onEnd);
      sheet.classList.remove('is-closing','is-dragging');
      sheet.style.transform='';
      if(sheet.open)sheet.close();
    };
    const onEnd=ev=>{if(ev.target===sheet&&ev.propertyName==='transform')finish();};
    sheet.addEventListener('transitionend',onEnd);
    sheet._closeTimer=setTimeout(finish,360);
  }
  function placeMarker(){
    if(!map)return;
    if(accuracyCircle){accuracyCircle.remove();accuracyCircle=null;}
    if(!pending||!Number(pending.accuracy)||Number(pending.accuracy)<=25)return;
    const at=[pending.latitude,pending.longitude];
    accuracyCircle=window.L.circle(at,{radius:Math.min(Number(pending.accuracy),2500),color:'#de6324',fillColor:'#de6324',weight:1.5,fillOpacity:.14}).addTo(map);
  }
  function updatePointUI(){
    enabled();
    const digiRow=sheet.querySelector('#pin-digipin-row');
    const gpsRow=sheet.querySelector('#pin-gps-row');
    const copyBtn=sheet.querySelector('[data-map="copy-coords"]');
    const badgeEl=root.querySelector('[data-map-digipin-badge]');
    const digi=pending?(formatDigiPin(pending.digipin)||encodeDigiPin(pending.latitude,pending.longitude)):'';
    if(digiRow){
      digiRow.hidden=!pending||!digi;
      digiRow.dataset.digipin=digi;
      if(!digiRow.classList.contains('is-copied'))digiRow.textContent=digi?`DIGIPIN ${digi}`:'';
    }
    if(gpsRow){
      const acc=Number(pending?.accuracy||0);
      const isSpotOn=(pending?.source==='pin'&&acc>0&&acc<=1)||(acc>0&&acc<=5);
      const accText=pending?(isSpotOn?` · <span class="map-precision-pill is-spot">Spot-on (±${Math.max(1,Math.round(acc))}m)</span>`:(acc?` · ±${Math.round(acc)}m`:'')):'';
      gpsRow.innerHTML=pending?`${e(pending.latitude.toFixed(6))}, ${e(pending.longitude.toFixed(6))}${accText}`:'';
    }
    const distEl=sheet.querySelector('#pin-distance-status');
    const sumDistEl=root.querySelector('#map-summary-distance');
    for(const el of [distEl,sumDistEl]){
      if(!el)continue;
      const show=Boolean(pending&&distanceCheck.status!=='idle'&&distanceCheck.message);
      el.hidden=!show;
      el.classList.toggle('is-ok',distanceCheck.status==='ok');
      el.classList.toggle('is-warn',distanceCheck.status==='warn');
      el.classList.toggle('is-error',distanceCheck.status==='error');
      el.textContent=show?distanceCheck.message:'';
    }
    if(copyBtn)copyBtn.hidden=!pending;
    if(badgeEl){
      badgeEl.hidden=!digi||!validLocation(pending);
      badgeEl.dataset.digipin=digi;
      if(!badgeEl.classList.contains('is-copied'))badgeEl.textContent=digi?`DIGIPIN · ${digi}`:'';
    }
    const mappedText=sheet.querySelector('#mapped-address-text');
    const applyBtn=sheet.querySelector('[data-map="apply-address"]');
    const locateInline=sheet.querySelector('.map-card-locate-btn');
    const addrText=suggestion?featureLabel(suggestion):(pending?(pending.formattedAddress||'Pin placed at map center — pan to adjust if needed'):'Pan map to your gate, search a landmark, or paste a Google Maps link / DIGIPIN.');
    if(mappedText)mappedText.textContent=addrText;
    if(applyBtn)applyBtn.hidden=!suggestion;
    if(locateInline)locateInline.hidden=Boolean(suggestion);
    const pillLabel=suggestion?featureLabel(suggestion):(pending?(pending.formattedAddress||`${pending.latitude.toFixed(4)}, ${pending.longitude.toFixed(4)}`):'Locate me or choose your delivery spot on the map');
    const summaryText=root.querySelector('#map-floating-address-text');
    if(summaryText)summaryText.textContent=pillLabel;
  }
  function resetDistanceCheck(){
    clearTimeout(verifyTimer);
    distanceCheck={status:'idle',meters:null,pinMeters:null,message:'',overrideWarn:false,checkedVersion:-1};
  }
  async function geocodeReference(fields={}){
    const addrLine=[fields.address,fields.city,fields.state,fields.postalCode,'India'].map(v=>String(v||'').trim()).filter(Boolean).join(', ');
    const pin=String(fields.postalCode||'').trim();
    const validPin=/^[1-9]\d{5}$/.test(pin)?pin:'';
    let addrCoord=null,pinCoord=null;
    const lookupCoords=async q=>{
      if(!q)return null;
      const key=`q:${q.toLowerCase()}`;
      if(refGeoCache.has(key))return refGeoCache.get(key);
      let list=await nominatimSearch(q).catch(()=>[]);
      if(!list.length){
        list=await request('/api/',{q,limit:1,lang:'en',bbox:'68,6,98,38'}).catch(()=>[]);
      }
      const f=list[0];
      const pt=f&&validCoordinates(f.geometry?.coordinates?.[1],f.geometry?.coordinates?.[0])?{lat:Number(f.geometry.coordinates[1]),lng:Number(f.geometry.coordinates[0])}:null;
      refGeoCache.set(key,pt);
      return pt;
    };
    if(fields.address?.trim()&&(fields.city?.trim()||validPin)){
      addrCoord=await lookupCoords(addrLine);
    }
    if(validPin){
      const pinInfo=await lookupIndianPincode(validPin).catch(()=>null);
      const pinQ=pinInfo?[pinInfo.area,pinInfo.city,pinInfo.state,validPin,'India'].filter(Boolean).join(', '):`${validPin}, India`;
      pinCoord=await lookupCoords(pinQ)||addrCoord;
    }
    return {addrCoord,pinCoord,validPin};
  }
  async function verifyPinAgainstAddress({immediate=false}={}){
    if(disposed||!pending){resetDistanceCheck();updatePointUI();return distanceCheck;}
    const cur=getAddress?.()||{};
    const typedPin=/^[1-9]\d{5}$/.test(String(cur.postalCode||'').trim())?String(cur.postalCode||'').trim():'';
    const hasAddr=Boolean(cur.address?.trim()||cur.city?.trim()||typedPin);
    if(!hasAddr){resetDistanceCheck();updatePointUI();return distanceCheck;}
    const checkVer=version;
    if(!immediate&&distanceCheck.checkedVersion===checkVer)return distanceCheck;
    try{
      const {addrCoord,pinCoord,validPin}=await geocodeReference(cur);
      if(disposed||checkVer!==version||!pending)return distanceCheck;
      const meters=addrCoord?haversineMeters(pending.latitude,pending.longitude,addrCoord.lat,addrCoord.lng):NaN;
      const pinMeters=pinCoord?haversineMeters(pending.latitude,pending.longitude,pinCoord.lat,pinCoord.lng):NaN;
      const revPin=String(suggestion?.properties?.postcode||'').replace(/\D/g,'');
      const revPinMismatch=Boolean(validPin&&/^[1-9]\d{5}$/.test(revPin)&&revPin!==validPin);
      if(validPin&&((Number.isFinite(pinMeters)&&pinMeters>25000)||(revPinMismatch&&(!Number.isFinite(pinMeters)||pinMeters>15000)))){
        const kmStr=Number.isFinite(pinMeters)?`${(pinMeters/1000).toFixed(1)} km`:'far';
        distanceCheck={status:'error',meters:Number.isFinite(meters)?meters:null,pinMeters:Number.isFinite(pinMeters)?pinMeters:null,message:`Pin is ${kmStr} away from PIN ${validPin}. Move the pin to your delivery area or tap "Use address".`,overrideWarn:false,checkedVersion:checkVer};
      }else if(Number.isFinite(meters)&&meters<=500){
        distanceCheck={status:'ok',meters,pinMeters:Number.isFinite(pinMeters)?pinMeters:null,message:`✓ Spot-on — ${Math.round(meters)} m from your typed address`,overrideWarn:false,checkedVersion:checkVer};
      }else if(Number.isFinite(meters)&&meters>500){
        const fmt=meters>=1000?`${(meters/1000).toFixed(2)} km`:`${Math.round(meters)} m`;
        distanceCheck={status:'warn',meters,pinMeters:Number.isFinite(pinMeters)?pinMeters:null,message:`⚠ Pin is ${fmt} from typed address (target < 500 m). Zoom onto your doorway or tap "Use address".`,overrideWarn:distanceCheck.overrideWarn,checkedVersion:checkVer};
      }else{
        distanceCheck={status:'idle',meters:null,pinMeters:Number.isFinite(pinMeters)?pinMeters:null,message:'',overrideWarn:false,checkedVersion:checkVer};
      }
      updatePointUI();
      enabled();
    }catch{}
    return distanceCheck;
  }
  function setPoint(latitude,longitude,source,accuracy=0,feature=null,{confirmed=false,message='',warn=false}={}){
    if(!validCoordinates(latitude,longitude))return;
    version++;controller?.abort();clearTimeout(timer);resetDistanceCheck();
    const lat=Number(latitude.toFixed(7)),lng=Number(longitude.toFixed(7));
    const digipin=encodeDigiPin(lat,lng);
    pending={latitude:lat,longitude:lng,source,accuracy,formattedAddress:feature?featureLabel(feature):'',digipin,confirmed};suggestion=feature;
    onChange({...pending});placeMarker();updatePointUI();
    status(message||'Pin placed — pan map to your roof/gate, then tap Confirm delivery location.',{warn});
    verifyTimer=setTimeout(()=>verifyPinAgainstAddress(),450);
    if(!feature){const current=version;timer=setTimeout(()=>reverse(current),900);}
  }
  async function request(path,params){
    const expectedVersion=version;
    const url=new URL(MAP_CONFIG.geocoder.replace(/\/$/,'')+path);for(const [key,value] of Object.entries(params))url.searchParams.set(key,value);
    if(cache.has(url.href))return cache.get(url.href);
    const delay=Math.max(0,1200-(Date.now()-lastRequest));if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
    if(disposed||expectedVersion!==version)throw new Error('Lookup superseded');
    controller?.abort();controller=new AbortController();const active=controller;lastRequest=Date.now();
    const timeout=setTimeout(()=>active.abort(),12000);
    try{const response=await fetch(url,{signal:active.signal,credentials:'omit'});if(!response.ok)throw new Error('Lookup unavailable');const data=await response.json();const found=(data.features||[]).filter(f=>validCoordinates(f.geometry?.coordinates?.[1],f.geometry?.coordinates?.[0]));cache.set(url.href,found);return found;}finally{clearTimeout(timeout);}
  }
  async function reverse(current){
    const at=pending;if(!at)return;
    try{const found=await request('/reverse',{lat:at.latitude,lon:at.longitude,limit:1,lang:'en'});if(disposed||current!==version)return;suggestion=found[0]||null;if(pending){pending.formattedAddress=suggestion?featureLabel(suggestion):'';if(pending.confirmed)onChange({...pending});}updatePointUI();}
    catch{if(current===version)status('Road lookup unavailable for this lane — your pin and DIGIPIN still work cleanly.');}
  }
  async function nominatimSearch(query){
    const url=new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format','json');
    url.searchParams.set('addressdetails','1');
    url.searchParams.set('countrycodes','in');
    url.searchParams.set('limit','5');
    url.searchParams.set('q',query);
    if(cache.has(url.href))return cache.get(url.href);
    const res=await fetch(url,{signal:AbortSignal.timeout(8000),credentials:'omit'});
    if(!res.ok)return [];
    const rows=await res.json();
    const mapped=(Array.isArray(rows)?rows:[]).map(r=>({
      geometry:{coordinates:[Number(r.lon),Number(r.lat)]},
      properties:{
        name:r.name||String(r.display_name||'').split(',')[0]||'',
        street:r.address?.road||r.address?.suburb||r.address?.neighbourhood||'',
        city:r.address?.city||r.address?.town||r.address?.village||r.address?.state_district||'',
        state:r.address?.state||'',
        postcode:r.address?.postcode||'',
        country:'India',
        countrycode:'IN'
      }
    })).filter(f=>validCoordinates(f.geometry.coordinates[1],f.geometry.coordinates[0]));
    cache.set(url.href,mapped);
    return mapped;
  }
  async function search(){
    await openSheet();
    const typed=sheet.querySelector('#map-sheet-search')?.value?.trim()||'';
    const c=getAddress?.()||{};
    const hasFormAddress=Boolean(c.address||c.city||c.postalCode);
    if(!typed&&!hasFormAddress){status('Type an area, landmark, 6-digit PIN, DIGIPIN, or Google Maps link above.');return;}
    const direct=typed?parseLocationQuery(typed):null;
    if(direct){
      const resultsEl=sheet.querySelector('#map-results');
      if(resultsEl)resultsEl.innerHTML='';
      moveMapSmooth(direct.latitude,direct.longitude,19);
      setPoint(
        direct.latitude,
        direct.longitude,
        direct.type==='digipin'?'pin':'search',
        0,
        null,
        {message:direct.type==='digipin'?`DIGIPIN ${direct.digipin} located — tap Confirm delivery location.`:'Exact Maps coordinates loaded — adjust if needed, then Confirm.'}
      );
      return;
    }
    const current=++version;clearTimeout(timer);controller?.abort();stopWatch();await ensureMap();if(disposed||current!==version)return;
    status('Finding your area…');
    try{
      let pinInfo=null;
      const pinMatch=(typed||c.postalCode||'').match(/\b([1-9]\d{5})\b/);
      if(pinMatch)pinInfo=await lookupIndianPincode(pinMatch[1]);
      if(disposed||current!==version)return;
      const baseQuery=typed
        ?(pinInfo&&/^[1-9]\d{5}$/.test(typed)?`${pinInfo.area}, ${pinInfo.city}, ${pinInfo.state}, ${typed}, India`:(/\bindia\b/i.test(typed)?typed:`${typed}, India`))
        :[c.address,c.apartment,c.city,c.state,c.postalCode,'India'].filter(Boolean).join(', ');
      results=await request('/api/',{q:baseQuery,limit:5,lang:'en',bbox:'68,6,98,38'});
      if(disposed||current!==version)return;
      let approximate=false;
      if(!results.length){
        results=await nominatimSearch(baseQuery).catch(()=>[]);
        if(disposed||current!==version)return;
      }
      if(!results.length&&(c.city||c.postalCode||pinInfo)){
        const fallbackQuery=[pinInfo?.area,c.city||pinInfo?.city,c.state||pinInfo?.state,c.postalCode||pinInfo?.pin,'India'].filter(Boolean).join(', ');
        results=await request('/api/',{q:fallbackQuery,limit:5,lang:'en',bbox:'68,6,98,38'}).catch(()=>[]);
        if(!results.length)results=await nominatimSearch(fallbackQuery).catch(()=>[]);
        approximate=true;
      }
      if(disposed||current!==version)return;
      const resultsEl=sheet.querySelector('#map-results');
      if(resultsEl)resultsEl.innerHTML=results.map((f,i)=>`<button type="button" data-map-result="${i}">${e(featureLabel(f))}<span>Choose →</span></button>`).join('');
      if(results.length){
        const f=results[0];
        moveMapSmooth(f.geometry.coordinates[1],f.geometry.coordinates[0],approximate?14:17);
        status(approximate?'Area found — switch to Satellite & pan the pin onto your roof/gate.':'Pick a match above, or pan the satellite map to your exact roof/gate.');
      }else{
        status('No street match found. Pan the satellite map to your area, or paste a Google Maps link / DIGIPIN above.',{warn:true});
      }
    }catch{if(current===version)status('Address search is unavailable. Pan Satellite view to your building or paste a Google Maps link.');}
  }
  async function locate(){
    await openSheet();
    if(!navigator.geolocation){status('This browser does not support GPS. Pan Satellite view or paste a Google Maps link / DIGIPIN.');return;}
    stopWatch();
    const current=++version;
    status('Getting precise GPS lock…');
    let bestFix=null;
    const acceptFix=pos=>{
      if(disposed||current!==version)return;
      const {latitude,longitude,accuracy}=pos.coords;
      const acc=Math.min(Number(accuracy)||0,1000000);
      if(!bestFix||acc<bestFix.accuracy){
        bestFix={latitude,longitude,accuracy:acc};
        const zoom=acc>400?15:acc>100?17:acc>20?19:20.5;
        moveMapSmooth(latitude,longitude,zoom);
        if(acc<=5){
          stopWatch();
          setPoint(latitude,longitude,'device',acc,null,{message:`Location locked (±${Math.max(1,Math.round(acc))}m) — zoom & nudge onto your doorway if needed, then Confirm.`});
        }else{
          setPoint(latitude,longitude,'device',acc,null,{message:`Refining GPS… (±${Math.round(acc)}m) — wait a moment or zoom in & pan onto your exact gate for <1m accuracy.`});
        }
      }
    };
    watchId=navigator.geolocation.watchPosition(
      acceptFix,
      error=>{
        stopWatch();
        if(disposed||current!==version)return;
        if(bestFix&&bestFix.accuracy>15){
          status(`GPS is ±${Math.round(bestFix.accuracy)}m — zoom in & pan the satellite pin onto your exact gate/door for <1m accuracy.`,{warn:true});
          return;
        }
        if(!bestFix){
          status(error.code===1?'Location permission denied. Pan Satellite view to your gate or paste a Google Maps link.':'Could not get GPS lock. Pan Satellite view or paste a Google Maps link / DIGIPIN.');
        }
      },
      {enableHighAccuracy:true,timeout:15000,maximumAge:0}
    );
    watchTimer=setTimeout(()=>{
      stopWatch();
      if(disposed||current!==version)return;
      if(bestFix&&bestFix.accuracy>15){
        status(`GPS settled at ±${Math.round(bestFix.accuracy)}m — zoom in & pan the satellite pin onto your exact gate/door for <1m accuracy.`,{warn:true});
      }
    },12000);
  }
  async function click(event){
    const target=event.target.closest('[data-map],[data-map-result]');
    if(!target||(!root.contains(target)&&!sheet.contains(target)))return;
    if(target.disabled)return;
    const action=target.dataset.map;
    target.disabled=true;
    try{
      if(target.dataset.mapResult!==undefined){
        const f=results[Number(target.dataset.mapResult)];
        if(f){
          moveMapSmooth(f.geometry.coordinates[1],f.geometry.coordinates[0],18);
          setPoint(f.geometry.coordinates[1],f.geometry.coordinates[0],'search',0,f);
          const resultsEl=sheet.querySelector('#map-results');
          if(resultsEl)resultsEl.innerHTML='';
        }
      }
      else if(action==='open'){await openSheet();}
      else if(action==='close'){closeSheet();}
      else if(action==='clear-search'){
        const input=sheet.querySelector('#map-sheet-search'),resultsEl=sheet.querySelector('#map-results');
        if(input){input.value='';input.focus();}
        if(resultsEl)resultsEl.innerHTML='';
      }
      else if(action==='copy-digipin'){
        const code=target.dataset.digipin||(pending?(formatDigiPin(pending.digipin)||encodeDigiPin(pending.latitude,pending.longitude)):'');
        if(code){
          let copied=false;
          if(navigator.clipboard?.writeText){
            try{await navigator.clipboard.writeText(code);copied=true;}catch{}
          }
          if(!copied&&typeof document!=='undefined'){
            const ta=document.createElement('textarea');
            ta.value=code;
            ta.setAttribute('readonly','');
            ta.style.position='fixed';
            ta.style.opacity='0';
            document.body.appendChild(ta);
            ta.select();
            try{copied=document.execCommand('copy');}catch{}
            ta.remove();
          }
          const origText=target.dataset.origLabel||target.textContent;
          target.dataset.origLabel=origText;
          clearTimeout(Number(target.dataset.copyTimer||0));
          target.classList.add('is-copied');
          target.textContent=`Copied · ${code}`;
          target.dataset.copyTimer=String(setTimeout(()=>{
            target.classList.remove('is-copied');
            target.textContent=target.dataset.origLabel||`DIGIPIN · ${code}`;
            delete target.dataset.origLabel;
          },1800));
          status(`Copied DIGIPIN ${code}.`);
        }
      }
      else if(action==='copy-coords'&&pending){
        const digi=formatDigiPin(pending.digipin)||encodeDigiPin(pending.latitude,pending.longitude);
        const text=`${digi?`DIGIPIN ${digi} (`:''}${pending.latitude.toFixed(6)}, ${pending.longitude.toFixed(6)}${digi?')':''}`;
        await navigator.clipboard?.writeText(text).catch(()=>{});
        status(`Copied ${text}.`);
      }
      else if(action==='layer-satellite')setMapLayer('satellite');
      else if(action==='layer-street')setMapLayer('street');
      else if(action==='search')await search();
      else if(action==='device')await locate();
      else if(action==='confirm'&&pending){
        stopWatch();
        await verifyPinAgainstAddress({immediate:true});
        if(distanceCheck.status==='error'){
          status(distanceCheck.message,{warn:true});
          return;
        }
        if(distanceCheck.status==='warn'&&!distanceCheck.overrideWarn){
          distanceCheck.overrideWarn=true;
          enabled();
          status(`${distanceCheck.message} Tap "Confirm pin anyway" if this spot is right.`,{warn:true});
          return;
        }
        pending.confirmed=true;
        pending.digipin=formatDigiPin(pending.digipin)||encodeDigiPin(pending.latitude,pending.longitude);
        if(suggestion){
          const cur=getAddress?.()||{};
          if(!cur.address?.trim()&&!cur.city?.trim()&&!cur.postalCode?.trim())onAddress?.(featureAddress(suggestion));
        }
        onChange({...pending});
        updatePointUI();
        status('Delivery pin confirmed.');
        closeSheet();
      }
      else if(action==='apply-address'&&suggestion&&pending){
        stopWatch();
        resetDistanceCheck();
        pending.confirmed=true;
        pending.digipin=formatDigiPin(pending.digipin)||encodeDigiPin(pending.latitude,pending.longitude);
        onChange({...pending});
        onAddress(featureAddress(suggestion));
        updatePointUI();
        status('Delivery pin confirmed and address copied.');
        closeSheet();
      }
      else if(action==='clear'){
        version++;clearTimeout(timer);clearTimeout(verifyTimer);resetDistanceCheck();controller?.abort();stopWatch();
        pending=null;suggestion=null;accuracyCircle?.remove();accuracyCircle=null;
        onChange(null);updatePointUI();
        status('Pin cleared. Pan the map to your roof/gate or tap Locate Me.');
      }
    }catch(error){status(error.message);}finally{if(target.isConnected){target.disabled=false;enabled();}}
  }
  const onSheetClick=ev=>{if(ev.target===sheet)closeSheet();};
  const onCancel=ev=>{ev.preventDefault();closeSheet();};
  const onSearchKey=ev=>{if(ev.key==='Enter'){ev.preventDefault();search();}};
  const searchInput=sheet.querySelector('#map-sheet-search');
  const headerEl=sheet.querySelector('.map-sheet-header');
  let dragStartY=0,dragStartTime=0,dragDy=0,dragging=false,dragPointerId=null;
  const onHeaderPointerDown=ev=>{
    if((ev.pointerType==='mouse'&&ev.button!==0)||ev.target.closest('input,button,a,#map-results'))return;
    dragging=true;
    dragPointerId=ev.pointerId;
    dragStartY=ev.clientY;
    dragStartTime=performance.now();
    dragDy=0;
    sheet.classList.add('is-dragging');
    try{headerEl?.setPointerCapture?.(ev.pointerId);}catch{}
  };
  const onHeaderPointerMove=ev=>{
    if(!dragging||ev.pointerId!==dragPointerId)return;
    dragDy=Math.max(0,ev.clientY-dragStartY);
    sheet.style.transform=`translateY(${dragDy}px)`;
  };
  const onHeaderPointerUp=ev=>{
    if(!dragging||ev.pointerId!==dragPointerId)return;
    dragging=false;
    try{headerEl?.releasePointerCapture?.(ev.pointerId);}catch{}
    sheet.classList.remove('is-dragging');
    const vy=dragDy/Math.max(1,performance.now()-dragStartTime);
    if(dragDy>110||(dragDy>40&&vy>0.45))closeSheet({fromDrag:true});
    else sheet.style.transform='';
  };
  root.addEventListener('click',click);
  sheet.addEventListener('click',click);
  sheet.addEventListener('click',onSheetClick);
  sheet.addEventListener('cancel',onCancel);
  searchInput?.addEventListener('keydown',onSearchKey);
  headerEl?.addEventListener('pointerdown',onHeaderPointerDown);
  headerEl?.addEventListener('pointermove',onHeaderPointerMove);
  headerEl?.addEventListener('pointerup',onHeaderPointerUp);
  headerEl?.addEventListener('pointercancel',onHeaderPointerUp);
  if(pending?.confirmed)status('Delivery pin confirmed. Tap Change to adjust it.');
  else if(pending&&!pending.confirmed)status('A pin is placed. Tap Confirm pin or Choose on map.');
  syncSummaryCard();
  return {
    focus(){root.scrollIntoView({block:'center',behavior:'smooth'});},
    needsConfirmation(){return !validLocation(pending);},
    setSavedLocation(point){
      if(pending||!validLocation(point))return false;
      pending={...point,digipin:formatDigiPin(point.digipin)||encodeDigiPin(point.latitude,point.longitude)};
      onChange({...pending});
      if(map){moveMapSmooth(pending.latitude,pending.longitude,18);placeMarker();}
      updatePointUI();
      status('Saved delivery pin confirmed. Tap Change to adjust it.');
      return true;
    },
    setDigiPin(rawCode){
      const formatted=formatDigiPin(rawCode);
      const pos=formatted?decodeDigiPin(formatted):null;
      if(!pos)return false;
      stopWatch();
      if(map)moveMapSmooth(pos.latitude,pos.longitude,19);
      setPoint(pos.latitude,pos.longitude,'pin',0,null,{confirmed:true,message:`DIGIPIN ${formatted} pinned on map.`});
      return true;
    },
    focusArea(query){
      const input=sheet.querySelector('#map-sheet-search');
      if(input&&!pending&&query)input.value=String(query).trim();
    },
    invalidate(){
      if(pending){
        pending.confirmed=false;
        onChange({...pending});
        updatePointUI();
        status('Address changed. Open the map and reconfirm your pin.');
      }
    },
    destroy(){
      disposed=true;
      version++;
      stopWatch();
      controller?.abort();
      clearTimeout(timer);
      clearTimeout(verifyTimer);
      clearTimeout(invalidateTimer);
      clearTimeout(mapReadyTimer);
      clearTimeout(launchTimer);
      mapResizeObserver?.disconnect();
      mapResizeObserver=null;
      clearTimeout(sheet._closeTimer);
      root.removeEventListener('click',click);
      sheet.removeEventListener('click',click);
      sheet.removeEventListener('click',onSheetClick);
      sheet.removeEventListener('cancel',onCancel);
      searchInput?.removeEventListener('keydown',onSearchKey);
      headerEl?.removeEventListener('pointerdown',onHeaderPointerDown);
      headerEl?.removeEventListener('pointermove',onHeaderPointerMove);
      headerEl?.removeEventListener('pointerup',onHeaderPointerUp);
      headerEl?.removeEventListener('pointercancel',onHeaderPointerUp);
      map?.remove();
      if(sheet.open)sheet.close();
      sheet.remove();
    }
  };
}

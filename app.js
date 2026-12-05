const imagePage=n=>({title:`Pagina ${n}`,html:`<img class="page-image" src="assets/pagina-${n}.webp" alt="Pagina ${n} di Celestialis" draggable="false">`});
const cover={title:'Copertina',html:'<img class="page-image" src="assets/copertina.webp" alt="Copertina di Celestialis" draggable="false">'};
const heroes={title:'Gli Eroi di Eldoria',html:'<img class="page-image" src="assets/interno-copertina.webp" alt="Gli Eroi di Eldoria" draggable="false">'};
const page9={title:'Pagina 9 · Terre e Popoli',html:'<img class="page-image" src="assets/pagina-9.webp" alt="Pagina 9 · Terre e Popoli" draggable="false">'};
const farewell={title:'Pagina 10',html:'<img class="page-image" src="assets/pagina-10.webp" alt="Pagina 10 · Vai a preparare il tuo personaggio" draggable="false">'};
const battle={title:'Pagina 11 · Auriel e Tharion contro Asmodeus',html:'<img class="page-image" src="assets/interno-retro-libro.webp" alt="Auriel e Tharion contro Asmodeus" draggable="false">'};
const rear={title:'Pagina 12 · Retro del libro',html:'<img class="page-image" src="assets/retro-libro.webp" alt="Retro del libro · Lathander e Tyr" draggable="false">'};
const sheets=[[cover,heroes],[imagePage(1),imagePage(2)],[imagePage(3),imagePage(4)],[imagePage(5),imagePage(6)],[imagePage(7),imagePage(8)],[page9,farewell],[battle,rear]];
const labels=['La copertina','Gli eroi · Pagina 1','Pagine 2 — 3','Pagine 4 — 5','Pagine 6 — 7','Pagine 8 — 9','Pagina 10 · Prepara il tuo personaggio','Pagina 11 · La lotta dei fratelli','Il retro del libro'];
const book=document.querySelector('#book'),reader=document.querySelector('#reader');let current=0,busy=false,zoom=1,lastFocus;
function face(data,side){const node=document.createElement('div');node.className=`face ${side} ${data.className||''}`;node.innerHTML=data.html;node.setAttribute('aria-label',data.title);return node}
const nodes=sheets.map(([front,back])=>{const el=document.createElement('div');el.className='sheet';el.append(face(front,'front'),face(back,'back'));book.append(el);return el});
const dots=document.querySelector('#dots');labels.forEach((label,i)=>{const b=document.createElement('button');b.setAttribute('aria-label',label);b.onclick=()=>go(i);dots.append(b)});
function render(){book.classList.toggle('open',current>0&&current<sheets.length);book.classList.toggle('closed-back',current===sheets.length);nodes.forEach((el,i)=>{el.classList.toggle('turned',i<current);el.style.zIndex=i<current?i+1:sheets.length-i;el.children[0].setAttribute('aria-hidden',i!==current);el.children[1].setAttribute('aria-hidden',i!==current-1)});document.querySelector('#status').textContent=labels[current];document.querySelector('#prev').disabled=current===0;document.querySelector('#next').disabled=current===sheets.length;document.querySelector('#zoomLeft').disabled=current===0;document.querySelector('#zoomRight').disabled=current===sheets.length;[...dots.children].forEach((b,i)=>{b.classList.toggle('active',i===current);b.setAttribute('aria-current',i===current?'step':'false')})}
function go(target){if(busy||target<0||target>sheets.length||target===current)return;flipSound();const old=current;current=target;render();busy=true;const moving=nodes[target>old?old:old-1];moving.style.zIndex=30;setTimeout(()=>{busy=false;render()},matchMedia('(prefers-reduced-motion: reduce)').matches?0:920)}
document.querySelector('#prev').onclick=()=>go(current-1);document.querySelector('#next').onclick=()=>go(current+1);
let startX=0,startY=0,tapTimer=null,lastTap=0,downFace=null,downPtr='',stDrag=null;
/* Gestuali touch sul tomo (2026-12-04): due dita = pinch zoom (0,5×–3×, segue il punto
   medio); un dito da zoomato = pan in 4 direzioni; tap = sfoglio e doppio tap = pagina
   ingrandita (comportamento invariato). */
const touchPtrs=new Map();let pinch=null,pinchedOnce=false,stPanned=false;
book.addEventListener('pointerdown',e=>{
  startX=e.clientX;startY=e.clientY;downFace=e.target.closest('.face');downPtr=e.pointerType;
  /* Zoom/pan del tomo (2026-12-04): MOUSE — tasto sinistro premuto = trascina il libro. */
  if(downPtr==='mouse'&&e.button===0){stDrag={x:e.clientX,y:e.clientY,px:stPanX,py:stPanY,moved:false};book.setPointerCapture(e.pointerId);return}
  /* FIX 2026-12-04 (bug mobile segnalato: "pinch con due dita non succede nulla"): la guard
   era INVERTITA — `downPtr!=='mouse'` restituiva per OGNI touch, quindi touchPtrs non si
   popolava mai e il pinch non poteva partire. Ora passano solo touch/pen. */
  if(downPtr!=='touch'&&downPtr!=='pen')return;
  clearStageTransition();/* nuovo gesto: la transizione del reset zoom non deve "gommare" pinch/pan (2026-12-05) */
  touchPtrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  book.setPointerCapture(e.pointerId);
  if(touchPtrs.size===1){stPanned=false;return}
  /* Seconda dita: inizia il pinch → annulla tap/swipe pendenti (2026-12-04). */
  clearTimeout(tapTimer);lastTap=0;pinchedOnce=true;stPanned=false;
  const [a,b]=[...touchPtrs.values()];
  pinch={d:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};
});
book.addEventListener('pointermove',e=>{
  if(touchPtrs.has(e.pointerId)){
    const p=touchPtrs.get(e.pointerId);
    if(pinch&&touchPtrs.size>=2){
      /* Pinch: zoom × rapporto delle distanze + segue il punto medio delle due dita. */
      p.x=e.clientX;p.y=e.clientY;
      const [a,b]=[...touchPtrs.values()];
      const nd=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
      const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
      stZoom=Math.max(.5,Math.min(5,stZoom*(nd/pinch.d)));
      stPanX+=mx-pinch.mx;stPanY+=my-pinch.my;
      pinch={d:nd,mx,my};
      clampStagePan();stageFrame();
      return;
    }
    if(!pinch&&stZoom>1.001){
      /* Un dito da zoomato: pan in 4 direzioni (NON sfoglia).
         FIX 2026-12-05 (regressione): stPanned era messo a true con QUALSIASI
         movimento, quindi il jitter di un TAP da zoomato diventava "pan" e la guard
         wasPan in pointerup bloccava sia lo sfoglio sia il doppio-tap di reset.
         Ora: dead-zone di 8px intorno al punto di down. Sotto soglia = TAP
         (stPanned resta false -> sfoglio + reset funzionano). Sopra soglia = PAN
         (stPanned=true -> assorbito, non conta come tap -> niente doppio-tap spurio). */
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      if(!stPanned&&Math.hypot(dx,dy)<8)return;
      p.x=e.clientX;p.y=e.clientY;
      stPanned=true;
      stageEl.classList.add('st-drag');
      stPanX+=dx;stPanY+=dy;clampStagePan();stageFrame();
    }
    return;
  }
  if(!stDrag)return;
  const dx=e.clientX-stDrag.x,dy=e.clientY-stDrag.y;
  if(!stDrag.moved){if(Math.hypot(dx,dy)>7)stDrag.moved=true;else return}
  stageEl.classList.add('st-drag');
  stPanX=stDrag.px+dx;stPanY=stDrag.py+dy;clampStagePan();stageFrame();
});
const endStageDrag=()=>{if(!stDrag)return;stDrag=null;stageEl.classList.remove('st-drag')};
book.addEventListener('pointerup',e=>{
  const wasDrag=stDrag&&stDrag.moved;endStageDrag();
  /* Drag col mouse = pan del tomo: NON sfoglia e NON apre nulla (2026-12-04). */
  if(wasDrag){clearTimeout(tapTimer);lastTap=0;return}
  const wasTouch=touchPtrs.has(e.pointerId);
  /* Lo stato "pinch/pan" va valutato PRIMA della reset a size===0, altrimenti sul
     sollevamento dell'ULTIMA dita del pinch il check cadeva (pinchedOnce già a false)
     e la distanza >35px dalla prima pointerdown sfogliava per sbaglio (2026-12-04). */
  const wasPinch=pinchedOnce,wasPan=stPanned;
  touchPtrs.delete(e.pointerId);
  if(touchPtrs.size===0){pinch=null;pinchedOnce=false;stPanned=false;stageEl.classList.remove('st-drag')}
  if(wasTouch&&touchPtrs.size>0)return;
  /* Touch: dopo un pinch questo rilascio è assorbito (niente tap, niente sfoglio). */
  if(wasPinch){clearTimeout(tapTimer);lastTap=0;return}
  /* FIX 2026-12-05 (bug mobile: "da zoomato, trascinando con il dito il tomo impazzisce,
     si fa piccolo e resta bloccato fino al doppio tap"): un rilascio che era un PAN
     (stPanned=true, anche con movimento <24px) NON è un tap. Senza questa guard, due
     piccoli pan ravvicinati (<350ms) venivano letti come DOPPIO TAP → resetStageZoom():
     collasso a 1× ("diventa piccolo") e blocco (non si può più pan a zoom 1). */
  if(wasPan){clearTimeout(tapTimer);lastTap=0;return}
  const rect=book.getBoundingClientRect();const side=e.clientX>rect.left+rect.width/2?'right':'left';
  /* FIX 2026-12-05 (report utente: "se scorro con un dito mi gira le pagine"):
     il drag a 1 dito NON sfoglia MAI. Movimento dal down ≥24px = drag: da zoomato
     è PAN (gestito da pointermove), a zoom originale è assorbito e non fa nulla.
     Sfogliano SOLO i TAP (movimento <24px): metà destra = avanti, sinistra = indietro.
     Sostituisce il ramo swipe >35px e il vecchio ramo wasPan. */
  if(wasTouch&&Math.hypot(e.clientX-startX,e.clientY-startY)>=24){clearTimeout(tapTimer);lastTap=0;return}
  const now=Date.now();
  /* DOUBLE TAP/CLICK. Touch (2026-12-05, richiesto): doppio tap = SOLO reset dello
     zoom (se zoom≠1) e funziona SEMPRE, anche durante un flip (busy). A zoom
     originale non fa nulla. Mouse (desktop invariato): doppio clic = pagina
     ingrandita o lettore (bloccato se in corso un flip, come prima). */
  if(now-lastTap<350){clearTimeout(tapTimer);lastTap=0;
    if(wasTouch){if(Math.abs(stZoom-1)>0.001)resetStageZoom();return}
    if(busy)return;
    if(downFace){expandFace(downFace);return}openReader(side);return}
  /* TAP/CLICK singolo: sfoglio (dopo una finestra di 350ms che permette il doppio tap). */
  if(busy)return;
  lastTap=now;clearTimeout(tapTimer);tapTimer=setTimeout(()=>{go(current+(side==='right'?1:-1));lastTap=0},350)
});
book.addEventListener('pointercancel',()=>{endStageDrag();touchPtrs.clear();pinch=null;pinchedOnce=false;stPanned=false;stageEl.classList.remove('st-drag');clearTimeout(tapTimer);lastTap=0});
function openReader(side){const page=side==='left'?sheets[current-1]?.[1]:sheets[current]?.[0];if(!page)return;lastFocus=document.activeElement;zoom=1;const content=document.querySelector('#enlarged');content.replaceChildren(face(page,''));document.querySelector('#readerTitle').textContent=page.title;reader.showModal();setZoom(1)}
function setZoom(value){zoom=Math.max(1,Math.min(5,value));document.querySelector('#scale').textContent=`${Math.round(zoom*100)}%`;const viewport=document.querySelector('#viewport');document.querySelector('#enlarged').style.width=`${Math.min(800,viewport.clientWidth-40)*zoom}px`}
document.querySelector('#zoomLeft').onclick=()=>openReader('left');document.querySelector('#zoomRight').onclick=()=>openReader('right');document.querySelector('#plus').onclick=()=>setZoom(zoom+.5);document.querySelector('#minus').onclick=()=>setZoom(zoom-.5);document.querySelector('#close').onclick=()=>reader.close();reader.addEventListener('close',()=>lastFocus?.focus());
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='m'){music.muted=!music.muted;sfx.forEach(a=>a.muted=music.muted);return}if(expandOpen){if(e.key==='Escape')closeExpand();return}if(reader.open)return;if(e.key==='ArrowRight'||e.key==='Enter'){e.preventDefault();go(current+1)}if(e.key==='ArrowLeft'){e.preventDefault();go(current-1)}if(e.key.toLowerCase()==='z'){e.preventDefault();openReader(e.shiftKey?'left':'right')}});
document.querySelector('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{document.querySelector('#fullscreen').textContent='Schermo intero non disponibile'}};
render();

const MUSIC_SOURCE='assets/soundtrack.mp3';
const music=document.querySelector('#soundtrack');
music.loop=true;music.preload='auto';music.volume=.45;
function playMusic(){const p=music.play();if(p&&p.catch)p.catch(()=>{})}
/* Pausa/riprende la soundtrack in base alla visibilità della scheda
   (Page Visibility API, 2026-12-05): hidden = altra scheda / minimizzata /
   schermo bloccato / in background → PAUSA; tornata visible → RIPRENDI solo se
   era in riproduzione (prima dello splash, o se l'utente l'ha fermata, resta
   ferma). Lo stato di muto (tasto M) non viene toccato. */
let musicShouldResume=false;
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden'){
    musicShouldResume=!music.paused;
    if(!music.paused)music.pause();
  }else if(document.visibilityState==='visible'){
    if(musicShouldResume){const p=music.play();if(p&&p.catch)p.catch(()=>{})}
    musicShouldResume=false;
  }
});
/* SFX per il cambio pagina (consentiti su iOS dopo il primo gesto). */
const sfx=[1,2,3,4,5,6,7].map(n=>new Audio(`assets/pagina-0${n}.mp3`));sfx.forEach(a=>a.volume=.9);let sfxI=0;
function flipSound(){const a=sfx[sfxI];sfxI=(sfxI+1)%sfx.length;a.currentTime=0;a.play().catch(()=>{})}
/* Musica (2026-12-05):
   iOS/Android NON permettono audio "a sorpresa" a zero tocchi: è una policy del
   browser (anti-audio-imprevisto), non aggirabile in modo legittimo. Soluzione
   approvata dall'utente: uno SPLASH iniziale (nuvole + pergamena + “- clicca
   qua -”) che il browser non blocca. Quel click = l'UNICO play() della
   soundtrack, dentro il gesto utente → suono immediato, nessun play() in gara.
   Il muto utente (tasto M) resta disponibile in qualsiasi momento. */
/* Splash “clicca per inizio” (2026-12-05):
   l'audio parte SOLO da questo click — l'UNICO play() della soundtrack, dentro il
   gesto utente. Sblocca l'autoplay su iOS/Android (bloccato a zero tocchi) e dà
   suono immediato. Niente più hook su window (evita play() in gara). */
music.src=MUSIC_SOURCE;
music.muted=false;
const splash=document.querySelector('#splash');
const splashParchment=document.querySelector('#splash .parchment');
const splashCta=document.querySelector('#splash .cta');
const taglineEl=document.querySelector('#tagline');
if(taglineEl&&splashParchment&&splashCta){splashParchment.insertBefore(taglineEl,splashCta)}
let splashDone=false;
function dismissSplash(){
  if(!splash||splashDone)return;
  splashDone=true;
  music.muted=false;
  playMusic();
  splash.classList.add('open');
  const dur=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1150;
  setTimeout(()=>{splash.setAttribute('hidden','');splash.style.display='none';window.dispatchEvent(new CustomEvent('splash-dismiss'));if(book)book.focus({preventScroll:true})},dur)
}
if(splash){
  splash.addEventListener('click',dismissSplash);
  splash.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();dismissSplash()}});
}

/* ── Zoom interattivo per desktop (2026-12-04) ───────────────────────────────
   Doppio clic su una pagina → la pagina si allarga in animazione (dal suo
   rettangolo a schermo al centro del viewport). Rotella = zoom in/out centrato
   sul cursore (1×–4×). Tasto sinistro premuto = scorrimento in 4 direzioni,
   con limiti ai bordi dell'immagine. Pergamena con X in alto a sinistra (o
   Escape) = ritorno al tomo con animazione inversa.
   Selettori nuovi/isolati (#expand, #expandImg, #expandClose): .book/.sheet/
   .stage intatte → lo sfoglio non viene toccato. */
const expand=document.querySelector('#expand'),expandImg=document.querySelector('#expandImg'),expandClose=document.querySelector('#expandClose');
let expandOpen=false,expandFaceEl=null,expZoom=1,expPanX=0,expPanY=0,expBase={x:0,y:0,w:0,h:0},expDrag=null,expCommitted=false,bgDown=null;
function applyExp(){expandImg.style.transform=`translate(${expPanX}px,${expPanY}px) scale(${expZoom})`}
function clampExpPan(){
  /* FIX 2026-12-04 (bug segnalato: "ruoto la rotella e la pagina scompare, compare un
     pezzo da destra"): la versione precedente usava Math.max(innerWidth-w, …) — quando
     l'immagine è PIÙ PICCOLA dello schermo (innerWidth-w > 0) il pan veniva spinto a un
     valore POSITIVO → la pagina volava fuori a destra. Regola corretta:
     · immagine che sta dentro lo schermo → pan fissato al CENTRO a quello zoom;
     · immagine più grande dello schermo → pan tra i due bordi esatti (vedi FIX sotto). */
  const w=expBase.w*expZoom,h=expBase.h*expZoom;
  /* FIX 2026-12-04 ("cresce verso destra"): quando l'immagine è più PICCOLA del viewport,
     il pan veniva bloccato a 0 → cioè alla base (centrata solo a zoom 1). Ad ogni
     rotella la crescita finiva tutta a destra. Ora: immagine dentro → pan fissato al
     CENTRO A QUELLO ZOOM; immagine più grande → pan tra i due bordi esatti. */
  if(w<=innerWidth){expPanX=(innerWidth-w)/2-expBase.x}else{expPanX=Math.max(innerWidth-expBase.x-w,Math.min(-expBase.x,expPanX))}
  if(h<=innerHeight){expPanY=(innerHeight-h)/2-expBase.y}else{expPanY=Math.max(innerHeight-expBase.y-h,Math.min(-expBase.y,expPanY))}
}
function commitExpandGeometry(){expCommitted=true;expandImg.style.transitionProperty='none';expandImg.style.left=expBase.x+'px';expandImg.style.top=expBase.y+'px';expandImg.style.width=expBase.w+'px';expandImg.style.height=expBase.h+'px';expandImg.style.transform='none';applyExp()}
function expandFace(faceEl){
  if(expandOpen||busy)return;
  const img=faceEl.querySelector('img');if(!img)return;
  const rect=faceEl.getBoundingClientRect();
  if(rect.width<40||rect.height<40)return;
  /* FIX 2026-12-04 ("zoom schiacciato in orizzontale"): la scatola finale usava l'aspetto
     del RETTANGOLO DELLA FACCIA nel libro; l'<img> viene steso nella box → testo schiacciato.
     Uso l'aspetto NATIVO dell'immagine (naturalWidth/naturalHeight): zero stretch. */
  const aspect=(img.naturalWidth&&img.naturalHeight)?img.naturalWidth/img.naturalHeight:rect.width/rect.height;
  const targetH=Math.min(innerHeight*.9,innerWidth*.92/aspect);
  const targetW=targetH*aspect,tx=(innerWidth-targetW)/2,ty=(innerHeight-targetH)/2;
  expandFaceEl=faceEl;expandOpen=true;expCommitted=false;
  expandImg.src=img.currentSrc||img.src;
  expandImg.alt=img.alt||faceEl.getAttribute('aria-label')||'';
  expandImg.style.transitionProperty='none';
  expandImg.style.left=rect.left+'px';expandImg.style.top=rect.top+'px';
  expandImg.style.width=rect.width+'px';expandImg.style.height=rect.height+'px';
  expandImg.style.transform='none';
  expand.hidden=false;
  expandClose.focus({preventScroll:true});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){expBase={x:tx,y:ty,w:targetW,h:targetH};requestAnimationFrame(()=>{commitExpandGeometry();expand.classList.add('open')});return}
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    expand.classList.add('open');
    expBase={x:tx,y:ty,w:targetW,h:targetH};
    expandImg.style.transitionProperty='transform';
    expandImg.style.transitionDuration='.72s';
    expandImg.style.transitionTimingFunction='cubic-bezier(.22,.9,.3,1)';
    expandImg.style.transform=`translate(${tx-rect.left}px,${ty-rect.top}px) scale(${targetW/rect.width})`;
    expandImg.addEventListener('transitionend',function done(){
      expandImg.removeEventListener('transitionend',done);
      commitExpandGeometry();
    });
    /* FIX 2026-12-04: se transitionend NON scatta (tab in background, transizione
       interrotta), la geometria resterebbe quella della faccia e lo zoom sarebbe
       sbagliato (pagina fuori asse / "schiacciata"). Fallback: commit forzato a 900 ms. */
    setTimeout(()=>{if(expandOpen&&!expCommitted)commitExpandGeometry()},900);
  }));
}
function closeExpand(){
  if(!expandOpen||!expandFaceEl)return;
  const faceEl=expandFaceEl;
  expand.classList.remove('open');
  expandImg.style.transitionProperty='none';
  expZoom=1;expPanX=0;expPanY=0;applyExp();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const rect=faceEl.getBoundingClientRect();
    if(rect.width>40){
      expandImg.style.transitionProperty='transform';
      expandImg.style.transitionDuration='.6s';
      expandImg.style.transitionTimingFunction='cubic-bezier(.5,.05,.35,1)';
      expandImg.style.transform=`translate(${rect.left-expBase.x}px,${rect.top-expBase.y}px) scale(${rect.width/expBase.w})`;
    }
    setTimeout(()=>{expand.hidden=true;expandImg.style.transitionProperty='none';expandOpen=false;expandFaceEl=null;expCommitted=false},620);
  }));
}
expandClose.addEventListener('click',closeExpand);
/* 2026-12-04: clic al di fuori della pagina (sul fondo) = chiusura con la stessa
   animazione della pergamena. Soglia 7px: un drag iniziato sul fondo non chiude, e un
   click "fantasma" rilasciato sul fondo dopo aver trascinato la pagina non chiude. */
expand.addEventListener('click',e=>{
  if(e.target!==expand||!bgDown||bgDown.moved)return;
  bgDown=null;closeExpand();
});
expand.addEventListener('wheel',e=>{
  if(!expandOpen)return;
  if(!expCommitted)commitExpandGeometry();
  e.preventDefault();
  const nz=Math.max(1,Math.min(5,expZoom*(e.deltaY<0?1.12:1/1.12)));
  const k=nz/expZoom;
  /* FIX 2026-12-04 ("si allarga verso destra"): prima l'ancora era il cursore del
     mouse → se il cursore stava a sinistra, la crescita andava tutta a destra.
     Ora lo zoom è CENTRICO: la pagina cresce simmetricamente dal centro viewport. */
  const ax=innerWidth/2-expBase.x,ay=innerHeight/2-expBase.y;
  expPanX=ax-(ax-expPanX)*k;expPanY=ay-(ay-expPanY)*k;
  expZoom=nz;clampExpPan();applyExp();
},{passive:false});
/* Pinch zoom nella pagina ingrandita (2026-12-04): due dita = zoom 1×–4× (segue il
   punto medio), un dito = pan in 4 direzioni (già esistente per il mouse, ora anche
   touch). Il pan a un dito resta attivo dopo la fine del pinch, agganciato alla dita
   ancora appoggiata. */
const expPtrs=new Map();let expPinch=null;
expand.addEventListener('pointerdown',e=>{
  if(!expandOpen||e.button!==0||e.target===expandClose)return;
  if(!expCommitted)commitExpandGeometry();
  expPtrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(expPtrs.size===1){
    expDrag={x:e.clientX,y:e.clientY,px:expPanX,py:expPanY};
  }else if(expPtrs.size>=2){
    expDrag=null;/* pinch in corso: sospende il pan a un dito */
    const [a,b]=[...expPtrs.values()];
    expPinch={d:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};
  }
  if(e.target===expand)bgDown={x:e.clientX,y:e.clientY,moved:false};
  expand.classList.add('dragging');
  expand.setPointerCapture(e.pointerId);
});
expand.addEventListener('pointermove',e=>{
  if(expPtrs.has(e.pointerId)&&expPinch&&expPtrs.size>=2){
    const p=expPtrs.get(e.pointerId);
    p.x=e.clientX;p.y=e.clientY;
    const [a,b]=[...expPtrs.values()];
    const nd=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
    const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
    expZoom=Math.max(1,Math.min(5,expZoom*(nd/expPinch.d)));
    expPanX+=mx-expPinch.mx;expPanY+=my-expPinch.my;
    expPinch={d:nd,mx,my};
    if(bgDown)bgDown.moved=true;
    clampExpPan();applyExp();
    return;
  }
  if(!expDrag)return;
  expPanX=expDrag.px+(e.clientX-expDrag.x);
  expPanY=expDrag.py+(e.clientY-expDrag.y);
  if(bgDown&&!bgDown.moved&&Math.hypot(e.clientX-bgDown.x,e.clientY-bgDown.y)>7)bgDown.moved=true;
  clampExpPan();applyExp();
});
const endExpDrag=()=>{expDrag=null;expand.classList.remove('dragging')};
expand.addEventListener('pointerup',e=>{
  if(expPtrs.has(e.pointerId)){
    expPtrs.delete(e.pointerId);
    if(expPtrs.size<2)expPinch=null;
    if(expPtrs.size===1){
      /* Dita ancora appoggiata dopo il pinch: riparte il pan da quella posizione. */
      const [p]=[...expPtrs.values()];
      expDrag={x:p.x,y:p.y,px:expPanX,py:expPanY};
      return;
    }
  }
  endExpDrag();
});
expand.addEventListener('pointercancel',e=>{expPtrs.delete(e.pointerId);expPinch=null;endExpDrag()});
window.addEventListener('resize',()=>{if(expandOpen)closeExpand()});

/* ── Zoom/pan del tomo (2026-12-04) ─────────────────────────────────────────
   Con il libro a schermo (senza doppio clic): rotella = zoom sul libro stesso
   (0,5×–3×, CENTRICO: il libro cresce/si riduce simmetricamente attorno al suo
   centro). Tasto sinistro premuto (mouse) = scorrimento in 4 direzioni, con
   limiti che impediscono di farlo sparire fuori schermo. Lo swipe touch per
   sfogliare NON cambia. Implementato con un transform su .stage
   (transform-origin center → zoom centrico "gratis"): .book/.sheet/.sheet non
   vengono toccate → lo sfoglio è al sicuro (regola d'oro). */
const stageEl=document.querySelector('.stage');
let stZoom=1,stPanX=0,stPanY=0;
function applyStage(){stageEl.style.transform=`translate(${stPanX}px,${stPanY}px) scale(${stZoom})`}
/* FLICKER FIX (2026-12-05): (1) cache di offsetWidth/Height → NIENTE forced-reflow
   a ogni evento pinch/pan/wheel (era la causa principale dei dropped frame); si
   aggiorna solo su resize; (2) il transform viene scritto UNA volta per frame (rAF)
   → un solo composite, niente frame "a metà" con i piani 3D disordinati o il layer
   non composto. Non tocca .book/.sheet né le transizioni (regola d'oro al sicuro). */
let stageW=stageEl.offsetWidth,stageH=stageEl.offsetHeight;
function refreshStageSize(){stageW=stageEl.offsetWidth;stageH=stageEl.offsetHeight}
function clampStagePan(){
  /* Richiede sempre ≥100px di tomo visibile su ogni asse. Usa la CACHED stageW/H
     (niente offsetWidth a ogni evento = niente layout-thrash durante lo zoom). */
  const mx=stageW*stZoom/2+innerWidth/2-100,my=stageH*stZoom/2+innerHeight/2-100;
  stPanX=Math.max(-mx,Math.min(mx,stPanX));stPanY=Math.max(-my,Math.min(my,stPanY));
}
let stageRaf=0;
function stageFrame(){if(stageRaf)return;stageRaf=requestAnimationFrame(()=>{stageRaf=0;applyStage()})}
function cancelStageFrame(){if(stageRaf){cancelAnimationFrame(stageRaf);stageRaf=0}}
let resetStageT=null;
function clearStageTransition(){stageEl.style.transitionProperty='';stageEl.style.transitionDuration='';stageEl.style.transitionTimingFunction=''}
function resetStageZoom(){
  /* Doppio tap rapido (2026-12-05): torna al livello originale (1×, centrato),
     animato. Transizione TEMPORANEA in LONGHAND su .stage (regola d'oro: mai
     shorthand; .book/.sheet intatte → sfoglio al sicuro). Rimossa dopo 400ms e
     a ogni nuovo gesto (pointerdown/wheel), altrimenti resterebbe "gommosa". */
  stZoom=1;stPanX=0;stPanY=0;
  cancelStageFrame();
  stageEl.style.transitionProperty='transform';stageEl.style.transitionDuration='.35s';stageEl.style.transitionTimingFunction='cubic-bezier(.22,.61,.36,1)';
  applyStage();
  clearTimeout(resetStageT);resetStageT=setTimeout(clearStageTransition,400)
}
document.querySelector('main').addEventListener('wheel',e=>{
  if(expandOpen||reader.open)return;
  e.preventDefault();
  clearStageTransition();
  stZoom=Math.max(.5,Math.min(5,stZoom*(e.deltaY<0?1.1:1/1.1)));
  clampStagePan();stageFrame();
},{passive:false});
window.addEventListener('resize',()=>{refreshStageSize();clampStagePan();applyStage()});



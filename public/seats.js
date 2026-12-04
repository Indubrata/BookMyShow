async function startSeats(){
 const root=$('#studio'),s=shows.find(show=>show.id===Number(new URLSearchParams(location.search).get('show')));
 $('#discover').onclick=()=>location.assign('/');$('#location').onclick=()=>location.assign('/');
 if(!s){root.innerHTML='<h2>Show unavailable</h2><a href="/">Return to events</a>';return}
 document.title=s.title+' · Select seats | BookMyShow';
 const sport=['Football','Cricket'].includes(s.kind),sections=sport?['North','East','South','West']:['Front','Centre','Rear','Balcony'];
 const selected=new Set();let section=1,current=null,mode='overview',taken=await api('seats/'+s.id);
 root.innerHTML='<a class="crumb" href="/">←　All events</a><div class="studiohead"><div><small>'+s.kind.toUpperCase()+'　/　SEAT SELECTION</small><h2>'+esc(s.title)+'</h2><p class="muted">'+esc(s.venue+', '+s.city)+'　·　'+when(s)+'</p></div></div><div class="studio-layout"><section><div class="viewport"><canvas aria-label="Interactive venue model"></canvas><div class="viewtag"><i class="dot"></i> <span id="viewname"></span></div><span id="lookhint" hidden>Drag across seats to add · Shift-drag to look around</span><div id="modes"></div><button id="mapToggle" aria-label="Seat map" aria-expanded="false" aria-controls="mapDrawer">▦</button><button id="quickReview" class="primary" hidden></button></div><div class="modelnote">Simulated venue · Approximate sightlines</div></section><aside id="mapDrawer" class="seatpanel" hidden><button id="hideMap" aria-label="Close seat map">×</button><small>SEAT MAP</small><h2>Choose your seats</h2><label for="section">Section</label><select id="section">'+sections.map((name,i)=>'<option value="'+(i+1)+'">'+name+'</option>').join('')+'</select>'+(sport?'<button id="vipRoom" class="tab">AC VIP suite · K3–K8</button>':'')+'<div class="seatlegend">○ Available　<span>● Selected</span>　× Booked</div><div class="grid" id="picker"></div><div id="selection"></div><p class="error" role="alert"></p><div class="sum"><span>Total</span><b id="total"></b></div><button id="checkout" class="primary wide">Review booking　→</button></aside></div>';
 const toggle=$('#mapToggle'),drawer=$('#mapDrawer');let pinned=false,closeTimer;
 function openMap(open){clearTimeout(closeTimer);drawer.hidden=!open;toggle.setAttribute('aria-expanded',String(open))}
 function closeLater(){if(!pinned)closeTimer=setTimeout(()=>openMap(false),200)}
 toggle.onclick=()=>{pinned=!pinned;openMap(pinned)};
 toggle.onpointerenter=e=>{if(e.pointerType==='mouse')openMap(true)};
 toggle.onpointerleave=drawer.onpointerleave=closeLater;drawer.onpointerenter=()=>clearTimeout(closeTimer);
 function dismiss(){pinned=false;openMap(false);toggle.focus()}
 $('#hideMap').onclick=dismiss;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open)dismiss()});
 $('#quickReview').onclick=()=>$('#checkout').click();
 if(sport){const credit=document.createElement('span');credit.className='imagery-credit';credit.textContent='Aerial imagery · Esri World Imagery';root.querySelector('.viewport').append(credit)}
 const viewport=root.querySelector('.viewport');
 const priceTag=document.createElement('output'),action=document.createElement('button'),groups=document.createElement('div');
 priceTag.className='seat-price';action.className='preview-action primary';groups.className='mobile-rates';viewport.append(priceTag,action,groups);
 const total=()=>[...selected].reduce((sum,id)=>sum+seatRate(s,id),0);
 if(s.kind==='Football'){
  const legend=document.createElement('div');legend.className='fan-ends';
  legend.textContent='West end · Home fans　|　East end · Away fans';viewport.append(legend)
 }
 action.onclick=()=>{if(selected.has(current))selected.delete(current);else if(selected.size<8)selected.add(current);draw(false)};
 const model=venueModel(root.querySelector('canvas'),s.kind,s.venue,(id,sectionLabel)=>{if(sectionLabel){section=+id[0];mode='section';draw()}else choose(id)},id=>{priceTag.hidden=!id||mode!=='section';if(id)priceTag.textContent=sections[+id[0]-1]+' '+id.slice(2)+' · '+money(seatRate(s,id));root.querySelector('.seat-glow')?.classList.remove('seat-glow');if(id)root.querySelector('[data-id="'+id+'"]')?.classList.add('seat-glow')},id=>{if(selected.has(id)||taken.includes(id))return;if(selected.size===8)return;selected.add(id);draw(false)});
 function choose(id){if(taken.includes(id))return;section=+id[0];current=id;mode='seat';dismiss();draw()}
 function draw(moveCamera=true){
  priceTag.hidden=true;action.hidden=mode!=='seat';if(current){action.disabled=!selected.has(current)&&selected.size>=8;action.textContent=(selected.has(current)?'Remove ':'Select ')+current.slice(2)+' · '+money(seatRate(s,current))}
  groups.textContent=(sport?[['Lower deck',section+'-A1'],['Upper deck',section+'-G1'],['VIP',section+'-K5']]:sections.map((name,i)=>[name,(i+1)+'-A1'])).map(([name,id])=>name+' '+money(seatRate(s,id))).join('　·　');

 if(sport)root.querySelector('.imagery-credit').hidden=mode!=='overview';const hallOverview=!sport&&(mode==='overview'||mode==='section');$('#lookhint').hidden=mode!=='seat'&&!hallOverview;$('#lookhint').textContent=hallOverview?(mode==='section'?'Drag to look around · Shift-drag across seats to select':'Drag to look around the hall'):'Drag across seats to add · Shift-drag to look around';root.querySelector('canvas').style.touchAction=(mode==='section'||mode==='suite'||mode==='seat'||hallOverview)?'none':'auto';$('#section').value=section;$('#viewname').textContent=mode==='overview'?'VENUE OVERVIEW':mode==='suite'?sections[section-1].toUpperCase()+' · AC VIP SUITE':mode==='section'?sections[section-1].toUpperCase()+' SECTION':sections[+current[0]-1].toUpperCase()+' · SEAT '+current.slice(2);
 $('#modes').innerHTML=['overview','section','seat'].map((m,i)=>'<button class="'+(mode===m?'active':'')+'" '+(m==='seat'&&!current?'disabled':'')+' data-mode="'+m+'">'+['Overview','Section','Seat view'][i]+'</button>').join('');
 $('#modes').querySelectorAll('button').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;if(mode==='seat')section=+current[0];draw()});
 $('#picker').innerHTML=Array.from({length:sport?330:60},(_,i)=>{const columns=sport?30:10;const label=String.fromCharCode(65+Math.floor(i/columns))+(i%columns+1),id=section+'-'+label;return '<button data-id="'+id+'" aria-label="'+sections[section-1]+' seat '+label+'" aria-pressed="'+selected.has(id)+'" class="'+(selected.has(id)?'chosen':'')+'" '+(taken.includes(id)?'disabled':'')+' title="'+(sport&&/^K[3-8]$/.test(label)?'AC VIP suite · ':'')+label+'">'+label+'</button>'}).join('');
 $('#picker').querySelectorAll('button').forEach(b=>{b.onclick=()=>choose(b.dataset.id);b.onpointerenter=b.onfocus=()=>model.hover(b.dataset.id);b.onpointerleave=b.onblur=()=>model.hover(null)});
 $('#selection').innerHTML=selected.size?'<label>Selected seats · click to preview</label><div class="seat-chips">'+[...selected].map(id=>'<button class="tab '+(current===id?'active':'')+'" data-view="'+id+'">'+sections[+id[0]-1]+' '+id.slice(2)+'</button>').join('')+'</div>':'<p class="muted">Pick a seat to see its view.</p>';
 $('#selection').querySelectorAll('button').forEach(b=>b.onclick=()=>{current=b.dataset.view;section=+current[0];mode='seat';draw()});
 $('#total').textContent=money(total());$('#checkout').disabled=!selected.size;root.querySelector('.error').textContent='';model.paint(selected,taken);if(moveCamera)model.view(mode,section,current);$('#quickReview').hidden=!selected.size;$('#quickReview').textContent='Review · '+selected.size+' seat'+(selected.size===1?'':'s')+' · '+money(total())
 }
 async function refresh(){taken=await api('seats/'+s.id);taken.forEach(id=>selected.delete(id));current=[...selected].at(-1)||null;if(!current)mode='section';draw()}
 if(sport)$('#vipRoom').onclick=()=>{mode='suite';dismiss();draw()};
 $('#section').onchange=e=>{section=+e.target.value;mode='section';draw()};
 $('#checkout').onclick=()=>{if(user?.role!=='user')return auth('user',false,review);review()};
 function review(){
modal('<small>BOOKING SUMMARY</small><h2>'+esc(s.title)+'</h2><div class="ticket"><b>'+esc(s.venue+', '+s.city)+'</b>'+when(s)+'<br>'+[...selected].map(id=>sections[+id[0]-1]+' '+id.slice(2)).join(', ')+'</div><p>'+'Total for '+selected.size+' seat(s) · <strong>'+money(total())+'</strong></p><p class="muted">Demo reservation. No payment is collected.</p><button class="primary wide" id="confirm">Confirm reservation</button><button class="link" id="back">Change seats</button>');$('#back').onclick=()=>dialog.close();$('#confirm').onclick=async e=>{e.target.disabled=true;try{const {ref}=await api('book',{id:s.id,seats:[...selected]});modal('<small>RESERVATION CONFIRMED</small><h2>Your tickets are ready.</h2><div class="ticket"><b>'+esc(s.title)+'</b>'+esc(s.venue)+' · '+when(s)+'<br>Booking reference '+ref+'</div><button id="view" class="primary wide">View my tickets</button>');selected.clear();await refresh();$('#view').onclick=tickets}catch(ex){if(ex.status===409){dialog.close();await refresh()}else e.target.disabled=false;err(ex)}}}
 draw()
}

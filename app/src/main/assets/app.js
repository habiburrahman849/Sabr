'use strict'
const $=s=>document.querySelector(s), main=$('main')
const phone=window.Phone
function readData(){
 try{return migrate(JSON.parse(phone?phone.read():'{}'),day())}
 catch{return {...fresh(),unreadable:true}}
}
let data=readData()
let today=day(),selected=today,page='Today',range=7,chat=[],timer,toastTimer,draft='',previous='Today'
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const tabs={
 Today:'M3 10L12 3L21 10V21H15V14H9V21H3Z',
 Journal:'M5 3H20V21H5ZM9 3V21M12 8H17M12 12H17',
 Progress:'M4 20V12M12 20V4M20 20V8',
 Chat:'M3 4H21V17H10L4 21V17H3Z',
 More:'M4 6H20M4 12H20M4 18H20'}
const kinds=['Motivation','Streak','Check-in','Milestones']
const moods=['Very low','Low','Okay','Good','Great']
const dateLabel=k=>new Date(k+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
function toast(msg){
 $('#toast').textContent=msg
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('#toast').textContent='',4000)
}
function save(){
 if(phone && !phone.save(JSON.stringify(data))){
   data=readData()
   toast('Could not save. Check available storage and try again.')
   return false
 }
 return true
}
function theme(){
 document.documentElement.classList.toggle('dark',data.theme==='Dark'||data.theme==='System'&&(phone?.dark?phone.dark():matchMedia('(prefers-color-scheme: dark)').matches))
}
const title=(s,k='Sabr')=>`<div class="kicker sub">${k}</div><h1>${s}</h1>`
const tile=(p,desc)=>`<button class="tile" data-go="${p}">${p}<small>${desc}</small></button>`
const btn=(go,label,cls='full')=>`<button class="${cls}" data-go="${go}">${label}</button>`
const select=(id,label,values,value)=>`<label>${label}<select id="${id}">${values.map(v=>`<option ${v===value?'selected':''}>${v}</option>`).join('')}</select></label>`
const note=(label,text='')=>`<label>${label}<textarea id="note" maxlength="4000" autocomplete="off" spellcheck="false">${esc(text)}</textarea></label>`
const quote=([source,meaning,act])=>`<section><div class="kicker sub">${source} · Meaning</div><p class="quote">${meaning}</p><small>${act}</small></section>`
const daily=()=>wisdom[Math.floor(Date.parse(today)/86400000)%wisdom.length]
const steps=[
 ['habit','What would you like to change?',['A personal habit','Screen time','Late-night browsing','Something else']],
 ['frequency','How often does it happen?',['Daily','Weekly','Less often']],
 ['trigger','When is it hardest?',['At night','When alone','When stressed','When bored','Another time']],
 ['faith','Include Islamic guidance?',['On','Off']],
 ['time','Choose a preferred reminder time']
]
let step=0
const guided=()=>data.profile.faith==='On'&&!gate()
const teen=()=>data.profile.group==='13-17'
function gate(){
 if(data.unreadable)return 'Unavailable'
 if(data.profile.restricted)return 'Restricted'
 if(!data.profile.group)return 'Age'
 return data.profile.complete?'':'Setup'
}
function ageScreen(){
 return title('How old are you?','Welcome')+
 '<section><label>Age in years<input id="age" type="text" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="Enter your age"></label><p class="sub">Your exact age is never saved.</p><button class="full" id="continueAge">Continue</button></section>'
}
function setup(){
 const [key,label,options]=steps[step]
 return title(label,'Optional · '+(step+1)+' of 5')+'<section>'+
 (options?options.map(v=>'<button class="full choice '+(data.profile[key]===v?'':'soft')+'" data-answer="'+v+'">'+v+'</button>').join(''):
 '<p>Choosing a time does not turn reminders on. Manage reminders in More.</p><label>Local time<input id="preferred" type="time" value="'+esc(data.profile.time||'20:00')+'"></label><button class="full choice" id="chooseTime">Save time</button>')+
 '<div class="row">'+(step?'<button class="soft" id="prev">Back</button>':'')+'<button class="soft" id="skip">Skip</button></div></section>'+
 (teen()?'<p>You can talk to a trusted adult whenever you need support.</p>':'')
}
function answer(v){
 const p={...data.profile},key=steps[step][0]
 if(v)p[key]=v
 else delete p[key]
 if(step===steps.length-1){
   p.complete=true
   const candidate={...data,profile:p,earned:[...data.earned]}
   credit(candidate,day())
   if(phone&&!phone.save(JSON.stringify(candidate)))return toast('Could not save. Please try again.')
   data=candidate
   step=0
   render('Today')
 }else{data.profile=p;step++;render('Setup')}
}
function ageChoice(){
 const field=$('#age'),v=field.value.trim()
 if(!/^\d{1,3}$/.test(v)||Number(v)>125)return toast('Enter your age in whole years.')
 field.value=''
 const profile=Number(v)<13?{restricted:true}:{group:Number(v)<18?'13-17':'18+'}
 const candidate={...data,profile}
 if(phone&&!phone.save(JSON.stringify(candidate))){
   data={...fresh(),unreadable:true}
   render('Unavailable')
   return
 }
 data=candidate
 render('Today')
}
function home(){
 const {current,best,total}=stats(data.days,today)
 const next=nextGoal(current,data.profile.frequency)
 return title('One day at a time',dateLabel(today))+`
 <section class="hero"><div class="kicker">Current streak</div>
 <div><span class="big">${current}</span> ${current===1?'day':'days'} clean</div>
 <div class="track"><div style="width:${next?Math.min(100,current/next*100):100}%"></div></div>
 <small>${!next?'90 days reached · Keep going gently':(next-current)+(next-current===1?' day':' days')+' to your '+next+'-day milestone'}</small>
 <div class="row" style="margin-top:20px"><div><small>Longest streak</small><br><b>${best} days</b></div><div><small>Total clean</small><br><b>${total} days</b></div></div></section>
 <div class="row">${btn('Check-in',data.days[today]?'Edit today':'Check in')}${btn('Urge','Log an urge','soft')}</div>
 <p class="sub" style="margin-top:10px">Only days you mark clean count. You can fill in a missed day.</p>
 ${teen()?'<p>It’s okay to ask a trusted adult for support.</p>':''}${guided()?quote(daily())+tile('Reflections','Quran and Hadith for your day'):''}${tile('Blockers','Build a calmer phone environment')}`
}
function checkin(){
 const d=data.days[selected]||{}
 return title('Daily check-in')+`<section><label>Day<input type="date" id="date" max="${today}" value="${selected}"></label>
 ${select('status','How did the day go?',['Still open','Clean','Setback'],d.status)}
 <p class="sub">Choose Clean at the end of a day you met your goal. A setback keeps all earlier progress.</p>
 ${select('mood','Mood',moods,moods[(d.mood||3)-1])}
 ${select('energy','Energy',['Low','Medium','High'],d.energy||'Medium')}
 ${note('A few words about today (optional)',d.note)}
 <button class="full" id="check">Save day</button></section>`
}
function logUrge(){
 return title('Log an urge','Notice without judgment')+`<section>
 ${select('intensity','Intensity',['Low','Medium','High'],'Medium')}
 ${note('What was happening? (optional)')}
 <button class="full" id="log">Save urge</button></section><h2>Recent urges</h2>`+
 (data.urges.slice(0,15).map((u,i)=>record(u,u.level,'urges',i)).join('')||'Nothing logged yet.')
}
function record(e,name,list,i){
 return `<section><small>${dateLabel(e.date)} · ${e.time}</small><h2>${name}</h2><p class="pre">${esc(e.note)}</p>
 <button class="soft" data-remove="${list}:${i}">Delete</button></section>`
}
function journal(){
 return title('Private journal','On this device')+`<section>
 <p>What did you notice? What helped you respond, even a little?</p>
 ${note('Your thoughts',draft)}<button id="write" class="full">Save entry</button></section>`+
 data.entries.map((e,i)=>record(e,'Reflection','entries',i)).join('')
}
function progress(){
 const rows=series(data,today,range),m=rows.filter(r=>r.mood),sum=k=>rows.reduce((a,r)=>a+r[k],0)
 const badges=data.earned.includes(21)?[...goals,21].sort((a,b)=>a-b):goals
 function chart(k,name,total,max){
  return `<section><div class="spread"><b>${name}</b><strong>${total}</strong></div>
  <div class="bars">${rows.map(r=>`<i aria-label="${r.date} ${r[k]}" style="height:${100*r[k]/max}%"></i>`).join('')}</div>
  <div class="spread sub"><span>${dateLabel(rows[0].date)}</span><span>Today</span></div></section>`
 }
 return title('Your progress')+`<div class="row">${[7,30].map(n=>`<button data-range="${n}" class="${range===n?'':'soft'}">Last ${n} days</button>`).join('')}</div>`+
 chart('clean','Clean days',sum('clean'),1)+chart('urges','Urges logged',sum('urges'),Math.max(1,...rows.map(r=>r.urges)))+
 chart('mood','Average mood',m.length?(sum('mood')/m.length).toFixed(1)+' / 5':'No ratings',5)+
 `<details><summary>Daily breakdown</summary>${rows.reverse().map(r=>`<p>${dateLabel(r.date)} · ${data.days[r.date]?.status||'Open'} · ${r.urges} urges · ${moods[r.mood-1]||'No mood'}</p>`).join('')}</details>
 <section><h2>Milestones</h2><div class="badges">${badges.map(n=>`<div class="${data.earned.includes(n)?'won':''}">${data.earned.includes(n)?'✓ ':''}${n}d</div>`).join('')}</div><small>Earned badges stay with you when you start again.</small></section>`
}
function pause(){
 return title('Stay with this moment','You have a choice')+`<section class="hero">
 <p>Close the trigger. Put both feet on the floor. An urge is a feeling you can notice without following it.</p>
 <div id="breath">Breathe in</div><small>In for 4 seconds, out for 6. Follow your own comfortable pace.</small></section>
 <section><h2>Choose one next step</h2><p>1. Move to a shared space. Leave the phone behind.</p>
 <p>2. Splash cool water on your face${guided()?' or make wudu':''}.</p>
 <p>3. Take a short walk or try five wall push-ups if comfortable.</p>
 <p>4. Wait ten minutes. Notice how the feeling changes.</p>
 ${gate()||teen()?'<p>Talk to a trusted adult if you need help.</p>':''}${gate()?'':btn('Urge','Record this urge')}</section>${guided()?quote(wisdom[0]):''}${btn('Return','I’m ready to return','full soft')}`
}
function counselor(){
 return title('AI Counselor','Offline · Guided replies')+`<p class="sub">A small English classifier selects prepared replies. It can misunderstand you. This is a reflection tool, not therapy or emergency care. Messages stay in memory until cleared or the app process closes.</p>
 <div class="bubble">${guided()?'Assalamu alaikum.':'Hello.'} What feels difficult right now?</div>
 ${chat.map((s,i)=>`<div class="bubble ${i%2?'':'mine'}">${esc(s)}</div>`).join('')}
 <label>Message<textarea id="msg" maxlength="600" autocomplete="off" spellcheck="false" placeholder="I'm feeling tempted…"></textarea></label>
 <div class="row"><button id="send">Send</button><button class="soft" id="clear">Clear chat</button></div>`
}
function reminders(){
 return title('Reminders','Private by default')+`<p>Schedules use local time. Weekly means Monday. Android may delay delivery. Milestones send once for the latest new award at the next chosen time.</p>
 ${phone&&Object.values(data.timers).some(t=>t.freq!=='Off')?`<button class="full soft" id="allow">${phone.enabled()?'Manage Android notifications':'Enable Android notifications'}</button>`:''}
 ${kinds.map((k,i)=>{
 const t=data.timers[k]||{}
 return `<section><h2>${k}</h2><div class="row">${select('freq'+i,'Repeat',['Off','Daily','Weekdays','Weekly'],t.freq)}
 <label>Time<input type="time" id="time${i}" value="${t.time||data.profile.time||['08:00','18:00','21:00','20:00'][i]}"></label></div></section>`
 }).join('')}<button class="full" id="schedule">Save reminders</button>`
}
function more(){
 return title('Tools & settings')+(guided()?tile('Reflections','Quran, Hadith and daily practice'):'')+tile('Blockers','Web filters, apps and ads')+tile('Reminders','Set times and frequency')+
 `<section>${select('theme','Appearance',['System','Light','Dark'],data.theme)}
 ${select('guidance','Islamic guidance',['Off','On'],data.profile.faith||'Off')}<h2>Privacy</h2><p>Records stay in this app on this phone. No account, analytics or sync. Deleting app data removes your history. Use a trusted offline keyboard for sensitive writing.</p>
 ${phone?`<button id="lock" class="full">Turn ${phone.isLocked()?'off':'on'} device lock</button><p class="sub">Uses your phone’s screen lock when returning from the background. Anyone who can unlock your phone can unlock Sabr.</p>`:''}
 <button class="full soft" id="erase">Erase all records</button></section>`
}
function blockers(){
 return title('A calmer phone')+`<section><h2>1 · Filter adult domains</h2>
 <p>Open Android Settings. Search for Private DNS. Choose Private DNS provider hostname and enter</p><b>family.cloudflare-dns.com</b>
 <p>Save, then test normal browsing. Return to Automatic if connectivity fails.</p>
 <small>Optional Cloudflare Families filter. DNS queries go to Cloudflare. Filters may miss content inside apps or be bypassed by a VPN or browser DNS settings.</small></section>
 <section><h2>2 · Limit apps</h2><p>Open Settings → Digital Wellbeing → Dashboard or app usage. Tap the timer beside an app and choose a limit.</p>
 <p>In Focus mode, select distracting apps and schedule your difficult hours. Uninstall apps you no longer want.</p>
 <small>Digital Wellbeing varies by phone. For stronger limits, consider AppBlock. Review permissions and privacy before installing.</small></section>
 <section><h2>3 · Reduce explicit results and ads</h2>
 <p>In the Google app, tap your profile → Settings → SafeSearch → Filter. This covers Google Search only.</p>
 <p>In Chrome, tap ⋮ → Settings → Site settings. Block Pop-ups and redirects and Intrusive ads. Open Notifications and remove unwanted sites.</p>
 <p>For broader browser filtering, consider Firefox for Android with uBlock Origin from the browser’s extensions menu. Check the publisher and requested access.</p>
 <small>No filter catches everything. Sabr provides guidance and does not monitor your browsing or change your settings.</small></section>`
}
const pages={Age:ageScreen,Setup:setup,
 Restricted:()=>title('Sabr is unavailable for your age')+'<section>It’s okay to have questions. Please talk to a trusted adult who can help you.</section>',
 Unavailable:()=>title('Could not open your records')+'<p>Restart your phone and try again. Your records have not been cleared.</p>',
 Today:home,'Check-in':checkin,Urge:logUrge,Journal:journal,Progress:progress,Pause:pause,Chat:counselor,More:more,Reminders:reminders,Blockers:blockers,
 Reflections:()=>title('Reflections','English summaries')+wisdom.map(quote).join('')}
function render(p){
 if(p==='Return')p=previous
 if(p!=='Pause'&&gate())p=gate()
 if(p==='Reflections'&&!guided())p='Today'
 if(page==='Journal'&&$('#note'))draft=$('#note').value
 if(p==='Pause'&&page!=='Pause')previous=page
 if(p==='Check-in'&&page!=='Check-in'&&page!=='Pause')selected=day()
 page=p
 today=day()
 clearInterval(timer)
 theme()
 $('nav').hidden=!!gate()
 $('nav').innerHTML=gate()?'':Object.entries(tabs).map(([tab,path])=>`<button data-go="${tab}" class="${tab===p?'active':''}"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>${tab}</button>`).join('')
 main.innerHTML=(!phone?'<small>Preview only · No persistent storage</small>':'')+pages[p]()
 window.scrollTo(0,0)
 if(p==='Pause'){
   const start=Date.now()
   timer=setInterval(()=>$('#breath').textContent=(Date.now()-start)%10000<4000?'Breathe in':'Breathe out',250)
 }
}
function backHome(){
 if(page==='Setup'&&step){step--;render('Setup');return true}
 if(page==='Today'||page===gate())return false
 render(page==='Pause'?'Return':'Today')
 return true
}
function refreshDay(){
 theme()
 if((today!==day()&&['Today','Progress'].includes(page))||page==='Reminders'&&!$('#freq0'))render(page)
 if($('#allow'))$('#allow').textContent=phone.enabled()?'Manage Android notifications':'Enable Android notifications'
}
setInterval(refreshDay,60000)
function confirmAction(b,txt){
 if(b.dataset.sure)return true
 b.dataset.sure='yes'
 b.textContent=txt
 return false
}
document.addEventListener('change',e=>{
 if(gate())return
 if(e.target.id==='guidance'){data.profile.faith=e.target.value;chat=[];if(save())render('More');return}
 if(e.target.id==='theme'){data.theme=e.target.value;save();theme()}
 if(e.target.id==='date'){
  if(!e.target.value||e.target.value>day()){e.target.value=selected;return}
  selected=e.target.value
  render('Check-in')
 }
})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const {go,range:n,remove}=b.dataset
 if(go)return render(go)
 if(gate()){
   if(page==='Age'&&b.id==='continueAge')return ageChoice()
   if(page==='Setup'){
     if(b.id==='prev'&&step){step--;render('Setup')}
     else if(b.id==='skip')answer('')
     else if(b.id==='chooseTime'&&$('#preferred').value)answer($('#preferred').value)
     else if(b.dataset.answer)answer(b.dataset.answer)
   }
   return
 }
 if(n){range=Number(n);return render(page)}
 if(remove){
   if(!confirmAction(b,'Tap again to delete'))return
   const [list,i]=remove.split(':')
   data[list].splice(Number(i),1)
   if(save())render(page)
   return
 }
 const value=id=>$('#'+id).value.trim()
 const stamp=()=>({date:day(),time:new Date().toTimeString().slice(0,5),note:value('note')})
 switch(b.id){
 case 'check':{
   if(selected>day())return toast('Select today or an earlier date.')

   const status=value('status')
   data.days[selected]={status:status==='Still open'?'':status,mood:moods.indexOf(value('mood'))+1,energy:value('energy'),note:value('note')}
   const award=credit(data,day())
   if(award)data.badge=selected+'-'+award
   if(save()){
    render('Today')
    toast(award?award+' days! Your steady effort is worth celebrating.':status==='Setback'?'Thank you for being honest. You can start again.':'Check-in saved.')
   }
   break
 }
 case 'write':
   if(!value('note'))return toast('Write something first.')
   data.entries.unshift(stamp())
   if(save()){$('#note').value='';render(page);toast('Saved privately.')}
   break
 case 'log':
   data.urges.unshift({...stamp(),level:value('intensity')})
   if(save()){render(page);toast('Urge logged. Your streak is unchanged.')}
   break
 case 'clear':chat=[];render('Chat');break
 case 'send':{
   const s=value('msg')
   if(!s)return
   chat.push(s,reply(s,chat.length/2,guided(),teen()))
   render('Chat')
   window.scrollTo(0,document.body.scrollHeight)
   break
 }
 case 'lock':
   if(phone.setLock(!phone.isLocked()))render('More')
   else toast('Set up a secure screen lock in Android Settings first.')
   break
 case 'erase':
   if(!confirmAction(b,'Confirm permanent deletion'))return
   data=fresh();step=0;chat=[];draft=''
   if(save()){render('Today');toast('Records cleared and reminders turned off.')}
   break
 case 'allow':phone.allow();break
 case 'schedule':{
   const timers={}
   for(const [i,k] of kinds.entries()){
     if(!value('time'+i))return toast('Choose a time for '+k)
     timers[k]={freq:value('freq'+i),time:value('time'+i)}
   }
   const newlyEnabled=kinds.some(k=>timers[k].freq!=='Off'&&(!data.timers[k]||data.timers[k].freq==='Off'))
   data.timers=timers
   if(save()){
    toast('Reminder schedule saved.')
    if(phone&&!phone.enabled()&&newlyEnabled)phone.allow()
    render('Reminders')
   }
   break
 }
 }
})
render('Today')

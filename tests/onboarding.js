// Synthetic, isolated app sessions with a persistent bridge substitute.
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const assets=__dirname+'/../app/src/main/assets/'
const {day,shift,stats,fresh,migrate,credit,nextGoal,goals}=require(assets+'core')
const now=day()
function boot(raw={},fail=false){
 const fields={},events={}
 let saved=JSON.stringify(raw),writes=0,requests=0
 const field=k=>fields[k]??={value:''}
 const ctx=vm.createContext({
   document:{querySelector:field,documentElement:{classList:{toggle(){}}},addEventListener:(k,f)=>events[k]=f},
   window:{Phone:{read:()=>saved,save:s=>{writes++;if(fail)return false;saved=s;return true},
    enabled:()=>false,isLocked:()=>false,allow:()=>requests++},scrollTo(){}},
   matchMedia:()=>({matches:false}),setInterval(){},clearInterval(){},clearTimeout(){},setTimeout(){}
 })
 const run=s=>vm.runInContext(s,ctx)
 for(const f of ['core','wisdom','coach','app'])run(fs.readFileSync(assets+f+'.js','utf8'))
 const click=(id,dataset={})=>events.click({target:{closest:()=>({id,dataset})}})
 return {run,field,click,change:(id,value)=>events.change({target:{id,value}}),html:()=>field('main').innerHTML,age:n=>{field('#age').value=String(n);click('continueAge')},
  help(){click('',{go:'Pause'});assert.match(field('main').innerHTML,/Breathe in/);run('backHome()')},
  read:()=>JSON.parse(saved),writes:()=>writes,requests:()=>requests}
}
const old={theme:'Dark',days:{},entries:[{note:'sample',date:now,time:'08:00'}],urges:[{date:now,time:'12:00',level:'Low',note:'test'}],timers:{},badge:''}
for(let i=1;i<=21;i++)old.days[shift(now,-i)]={status:'Clean'}
old.days[now]={status:'Setback'}
const before=JSON.stringify(old)
const converted=migrate(old,now)
assert.ok(converted.earned.includes(21))
assert.deepEqual(migrate(converted,now),converted)
assert.equal(JSON.stringify(old),before)
assert.ok(migrate({...old,days:{},badge:now+'-21'},now).earned.includes(21))
let app=boot(old,true)
app.age(18)
assert.deepEqual(app.read(),old)
assert.equal(app.run('page'),'Unavailable')
app.help()
for(const bad of [{unreadable:true},{...old,days:null},{...old,version:99}]){
 const a=boot(bad)
 assert.equal(a.run('page'),'Unavailable')
 assert.equal(a.writes(),0)
}
for(const n of [0,12,13,17,18,75]){
 app=boot(old)
 assert.equal(app.writes(),0)
 assert.doesNotMatch(app.html(),/13|minimum/i)
 app.help()
 app.age(n)
 const saved=app.read()
 for(const field of ['days','entries','urges','theme','timers'])assert.deepEqual(saved[field],old[field])
 assert.deepEqual(saved.profile,n<13?{restricted:true}:{group:n<18?'13-17':'18+'})
 app=boot(saved)
 if(n<13){
   app.run("render('Today')")
   app.help()
   assert.equal(app.run('page'),'Restricted')
   assert.match(app.html(),/trusted adult/)
   continue
 }
 assert.equal(app.run('page'),'Setup')
 for(let i=0;i<5;i++){app.help();app.click('skip')}
 assert.equal(app.requests(),0)
 assert.match(app.html(),/7-day/)
 app=boot(app.read())
 assert.equal(app.run('page'),'Today')
 app.run("render('Progress')")
 assert.match(app.html(),/21d/)
 for(const p of ['Today','Check-in','Urge','Journal','Progress','Chat','More','Blockers','Reminders','Reflections','Pause']){
   app.run("render('"+p+"')")
   assert.doesNotMatch(app.html(),/Quran|Hadith|wudu|Allah|Assalamu|dua\b/i)
   if(p!=='Pause')app.help()
 }
 assert.doesNotMatch(app.run("reply('pray',0,guided(),teen())"),/Quran|Hadith|Allah/)
}
for(const f of ['Daily','Weekly','Less often']){
 app=boot()
 app.age(13)
 app.click('skip')
 app.click('',{answer:f})
 app.click('skip')
 app.click('',{answer:'On'})
 app.field('#preferred').value='19:30'
 app.click('chooseTime')
 assert.match(app.html(),/Meaning/)
 app.run("chat=['sample',reply('pray',0,true,true)];render('More')")
 app.change('guidance','Off')
 app=boot(app.read())
 assert.equal(app.read().profile.faith,'Off')
 for(const p of ['Today','Pause','Chat','Reflections']){
   app.run("render('"+p+"')")
   assert.doesNotMatch(app.html(),/Meaning|Quran|Hadith|wudu|Allah|Assalamu/i)
 }
 assert.equal(app.requests(),0)
 assert.deepEqual(app.read().timers,{})
 assert.equal(app.read().profile.time,'19:30')
 assert.equal(app.read().profile.frequency,f)
 app.run("render('Reminders')")
 for(let i=0;i<4;i++){app.field('#time'+i).value='19:30';app.field('#freq'+i).value='Off'}
 app.click('schedule')
 assert.equal(app.requests(),0)
 app.field('#freq0').value='Daily'
 app.click('schedule')
 app.click('schedule')
 assert.equal(app.requests(),1)
}
const r=fresh()
r.profile.frequency='Daily'
for(let n=1;n<=90;n++){
 r.days[shift(now,n-91)]={status:'Clean'}
 assert.equal(credit(r,now),goals.includes(n)?n:undefined)
}
r.days[now]={status:'Setback'}
assert.deepEqual(stats(r.days,now),{current:0,best:90,total:90})
assert.deepEqual(r.earned,goals)
assert.equal(nextGoal(stats(r.days,now).current,'Daily'),2)
delete r.days[shift(now,-2)]
assert.equal(stats(r.days,now).best,88)
r.days[shift(now,-2)]={status:'Clean'}
assert.equal(stats(r.days,now).best,90)
console.log('Age, help, skipped answers, guidance, reminders, migration, legacy badges and goal checks passed')

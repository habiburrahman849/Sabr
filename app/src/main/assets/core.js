const goals=[2,3,7,14,20,28,30,60,90]
function day(d=new Date()){
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function shift(key,n){
  const d=new Date(key+'T12:00:00')
  d.setDate(d.getDate()+n)
  return day(d)
}
// Only explicitly confirmed days earn credit. Today stays open until recorded.
function stats(days,today){
  let best=0,total=0,run=0,last=''
  for(const k of Object.keys(days).sort()){
    if(k>today || days[k].status!=='Clean') continue
    run=last && shift(last,1)===k?run+1:1
    best=Math.max(best,run)
    total++
    last=k
  }
  const current=last===today || (!days[today]?.status && last===shift(today,-1))?run:0
  return {current,best,total}
}
function series(data,today,n){
  const counts={}
  for(const u of data.urges) counts[u.date]=(counts[u.date]||0)+1
  return Array.from({length:n},(_,i)=>{
    const date=shift(today,i+1-n), d=data.days[date]||{}
    return {date,clean:Number(d.status==='Clean'),mood:d.mood||0,urges:counts[date]||0}
  })
}
if(typeof module!=='undefined')module.exports={stats,series,day,shift}

// Goals measure consecutive confirmed days. Earned badges survive a restarted run.
function firstGoal(frequency){
 return frequency==='Daily'?2:frequency==='Weekly'?3:7
}
function nextGoal(current,frequency){
 return goals.find(n=>n>=firstGoal(frequency)&&n>current)||null
}
function fresh(){
 return {days:{},urges:[],entries:[],theme:'System',timers:{},badge:'',version:2,profile:{},earned:[]}
}
function objectValue(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)}
// Pure conversion. Never write a default document over an unreadable record.
function migrate(raw,today){
 if(!objectValue(raw)||raw.unreadable)throw Error('Unreadable')
 if(!Object.keys(raw).length)return fresh()
 if(!objectValue(raw.days)||!objectValue(raw.timers)||!Array.isArray(raw.entries)||
    !Array.isArray(raw.urges)||Object.values(raw.days).some(d=>!objectValue(d))||
    [...raw.entries,...raw.urges].some(e=>!objectValue(e)))throw Error('Invalid history')
 if(raw.version===2){
   if(!objectValue(raw.profile)||!Array.isArray(raw.earned)||
      ![undefined,'13-17','18+'].includes(raw.profile.group))throw Error('Invalid profile')
   return raw
 }
 if(raw.version!==undefined)throw Error('Unknown version')
 const best=stats(raw.days,today).best
 const last=Number(String(raw.badge||'').split('-').pop())
 const earned=[7,14,21,30,60,90].filter(n=>best>=n||last>=n)
 return {...fresh(),...raw,profile:{},earned,version:2}
}
function credit(record,today){
 const best=stats(record.days,today).best
 const added=goals.filter(n=>n>=firstGoal(record.profile.frequency)&&best>=n&&!record.earned.includes(n))
 record.earned.push(...added)
 return added.pop()
}
if(typeof module!=='undefined')Object.assign(module.exports,{goals,firstGoal,nextGoal,migrate,credit,fresh})

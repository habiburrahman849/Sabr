// Exercise screen rendering and click handlers with a minimal DOM and local storage substitute.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
let fields={},events={},saved='{}'
function field(k){return fields[k]??={value:'',dataset:{},closest(){return this}}}
const context=vm.createContext({
 document:{querySelector:field,documentElement:{classList:{toggle(){}}},body:{},addEventListener:(k,f)=>events[k]=f},
 window:{Phone:{read:()=>saved,save:s=>{saved=s;return true},isLocked:()=>false,enabled:()=>true},scrollTo(){}},
 matchMedia:()=>({matches:false}),setInterval(){},clearInterval(){},clearTimeout(){},setTimeout(){}
})
const run=s=>vm.runInContext(s,context)
for(const f of ['core','wisdom','coach','app'])run(fs.readFileSync(__dirname+'/../app/src/main/assets/'+f+'.js','utf8'))
const click=id=>events.click({target:{closest:()=>({id,dataset:{}})}})
run("data.profile={group:'18+',complete:true,faith:'On'}")
for(const key of run('Object.keys(pages)')){
 run('render('+JSON.stringify(key)+')')
 assert.match(field('main').innerHTML,/<h1>/)
}
run("render('Check-in')")
for(const [id,v] of Object.entries({status:'Clean',mood:'Good',energy:'High',note:'test'}))field('#'+id).value=v
click('check')
assert.match(field('main').innerHTML,/class="big">1</)
run("render('Journal')")
field('#note').value='<img src=x>'
click('write')
assert.match(field('main').innerHTML,/&lt;img/)
run("render('Urge')")
field('#intensity').value='Low'
click('log')
assert.equal(JSON.parse(saved).urges.length,1)
run("render('Progress')")
assert.equal((field('main').innerHTML.match(/<i /g)||[]).length,21)
run("render('Chat')")
field('#msg').value='a strong urge'
click('send')
assert.match(field('main').innerHTML,/paused/)
assert.ok(!saved.includes('strong urge'))
run("render('Reminders')")
for(let i=0;i<4;i++){field('#time'+i).value='09:00';field('#freq'+i).value='Daily'}
click('schedule')
assert.equal(JSON.parse(saved).timers.Streak.time,'09:00')
console.log('Screen and storage simulation passed')

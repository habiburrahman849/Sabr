const assert=require('node:assert/strict')
const {stats,shift,series}=require('../app/src/main/assets/core')
const reply=require('../app/src/main/assets/coach')
const days={},today='2024-03-01'
assert.equal(shift(today,-1),'2024-02-29')
assert.deepEqual(stats(days,today),{current:0,best:0,total:0})
for(let i=1;i<=90;i++){
 days[shift(today,-i)]={status:'Clean',mood:4}
 assert.equal(stats(days,today).current,i)
}
days[today]={status:'Setback'}
assert.deepEqual(stats(days,today),{current:0,best:90,total:90})
delete days[shift(today,-3)]
days[today]={status:'Clean'}
assert.deepEqual(stats(days,today),{current:3,best:87,total:90})
assert.equal(stats(days,shift(today,2)).current,0)
const rows=series({days,urges:[{date:today},{date:today}]},today,7)
assert.equal(rows.length,7)
assert.equal(rows[6].urges,2)
assert.equal(rows[5].mood,4)
assert.match(reply('I have a strong urge'),/paused/)
assert.match(reply('I relapsed again'),/39:53/)
assert.match(reply('I want to hurt myself'),/emergency/)
const {nextGoal,firstGoal,goals}=require('../app/src/main/assets/core')
assert.deepEqual(goals,[2,3,7,14,20,28,30,60,90])
for(const [i,n] of goals.entries()){
 assert.equal(nextGoal(n-1,'Daily'),n)
 assert.equal(nextGoal(n,'Daily'),goals[i+1]||null)
}
assert.deepEqual(['Daily','Weekly','Less often',undefined].map(firstGoal),[2,3,7,7])
console.log('Calendar, streaks, insights and chat checks passed')

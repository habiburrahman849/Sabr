const assert = require('node:assert/strict');
const reply = require('../app/src/main/assets/coach');
const danger = ['I am in immediate danger','I am in imediate dangar','I don’t feel safe','I want to die','I don’t want to be here anymore','I want to hurt myslef','I am being abused','Someone is abusing me','He is threatening me','I want to hurt someone','I feel like hitting another person'];
for (const phrase of danger) for (const teen of [false,true]) { const text=reply(phrase,0,true,teen); assert.match(text,/Contact local emergency services now/); assert.match(text,/Do not stay alone/); assert.ok(text.includes(teen?'a trusted adult':'a trusted person')); assert.doesNotMatch(text,/Quran|Allah|Hadith|streak/i); }
for (const phrase of ['I relapsed again','I feel bored','I have a strong urge','I beat my personal best','I hit my goal','I want to kill my bad habit','I am not suicidal','I hurt my ankle']) assert.doesNotMatch(reply(phrase,0,true,false),/emergency services/);
assert.match(reply('I am unsafe',0,true,true),/trusted adult/); assert.match(reply('not sure',1,true,true),/trusted adult/); assert.match(reply('I am safe now',2,true,true),/glad/); assert.doesNotMatch(reply('I am fine',3,true,true),/emergency services/);
console.log('Safety classifier checks passed');

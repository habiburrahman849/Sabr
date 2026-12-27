// A multinomial naive Bayes intent classifier trained in memory from examples.
// Responses are curated. No remote model, message logs, or generated scripture.
const topics=[
 ['urge urges porn pornography tempted temptation masturbate masturbation horny craving cravings control now resist strong watch sexual',
 'I’m glad you paused. Put the phone down, move to a shared space and notice where you feel the urge. You can let it rise and fall without acting. What could you do for ten minutes?',
 'Turn away from the trigger, take a comfortable breath and make a short dua. Would a walk or a glass of water be easier?'],
 ['relapse relapsed slipped slip again failure failed broke guilty guilt ashamed shame hate sin forgive forgiveness bad',
 'That sounds painful. One setback does not erase what you learned. Quran 39:53 reminds us to keep hope in Allah’s mercy. What happened just before it?',
 'Try writing one sentence about the trigger without judging yourself. What could make that moment easier next time?'],
 ['sad alone lonely depressed anxious anxiety stress stressed overwhelmed upset scared tired worried feel unhappy',
 'That sounds heavy. Name the feeling gently. Could you sit with someone you trust or send them a short message?',
 'You deserve support. If this keeps affecting daily life, consider speaking with a qualified counselor. What would help you feel less alone today?'],
 ['allah islam faith pray prayer dua hadith quran salah spiritual patience muslim',
 'Quran 2:153 connects patience and prayer. Take a quiet moment to ask Allah for help in your own words. What is one intention you want to keep?',
 'A small regular deed matters (Bukhari 6464). Could you connect one good habit with your next prayer?'],
 ['plan goal habit habits trigger triggers bored boredom night late sleep phone social media scrolling block routine stop quit help',
 'Try a specific plan. “If I start scrolling alone at night, I will charge my phone outside the bedroom.” What time is hardest for you?',
 'Let’s change one cue. You could mute a feed, set an app timer or plan a walk after dinner. Which fits your day?'],
 ['won success good better clean proud happy streak days resisted progress',
 'Take a moment to appreciate your effort. What helped today that you could repeat tomorrow?',
 'Alhamdulillah. Record the small choice that helped you. It may be useful on a harder day.']
]
const tokens=s=>s.toLowerCase().match(/[a-z]+/g)||[]
const training=topics.map(([s])=>tokens(s))
const vocabulary=new Set(training.flat())
// Only a flag survives between turns. The chat supplies turn zero after Clear.
let safetyPending=false
const corrections={
  dangar:'danger',dnger:'danger',dangr:'danger',dager:'danger',
  imediate:'immediate',immedite:'immediate',immediat:'immediate',
  suiced:'suicide',suicde:'suicide',sucide:'suicide',suicdie:'suicide',suicied:'suicide',
  sucidal:'suicidal',suicdal:'suicidal',suicidial:'suicidal',suicidel:'suicidal',suisidal:'suicidal',
  myslef:'myself',mysef:'myself',mysel:'myself',myslf:'myself',myelf:'myself',
  hrt:'hurt',hutr:'hurt',hurtt:'hurt',kil:'kill',kll:'kill',klll:'kill',
  abusd:'abused',abuzed:'abused',abbused:'abused',threatend:'threatened',
  threatning:'threatening',threating:'threatening',threatningg:'threatening',
  wana:'want to',wanna:'want to',wnat:'want',anmore:'anymore',anymor:'anymore',dontt:'dont'
}
function safetyText(message){
  return message.normalize('NFKC').toLowerCase()
    .replace(/['’‘ʼ`´]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/\b[a-z]+\b/g,w=>Object.prototype.hasOwnProperty.call(corrections,w)?corrections[w]:w)
    .replace(/\bmy self\b/g,'myself').replace(/\bany more\b/g,'anymore')
}
const dangerPatterns=[
  /\b(?:cannot stay safe|cannot keep myself safe|cant keep going anymore|ending my life|ending it all|taking my own life|rather be dead|dont want to be here any longer|wish i could die|dont want to wake up|going to die tonight)\b/,
  /\b(?:breaking into|break into) (?:my|our|the) (?:house|home|room|apartment)\b/,
  /\b(?:ill|(?:i|im|i am) (?:really )?(?:feel like|might|want to|plan to|going to|gonna|will|may|could|intend to)) (?:hurt|harm|kill|stab|shoot|attack|murder|punch|hurting|harming|killing) (?!time\b|a habit\b|my habit\b|the habit\b|the mood\b|it\b|to\b|from\b|in\b|for\b|when\b|by\b|myself laughing\b)[a-z]+\b/,
  /\b(?:i am|im) (?:scared|afraid|worried) (?:of |that )?(?:him|her|them|my (?:dad|father|mother|mom|partner|husband|wife))\b/,
  /\b(?:someone|they|he|she|my \w+) (?:is |are |has |keeps |been |trying to |going to ){0,4}(?:abuse|threaten|attack|hit|beat|choke|touch|force) me\b/,
  /\b(in (?:immediate |real |serious |grave |great |physical |mortal )?danger|immediate danger|under attack|life is in danger|in harms way|not safe|unsafe|cant stay safe|cant keep myself safe|dont feel safe|do not feel safe|afraid for my life|fear for my life|need emergency help)\b/,
  /\b(suicid(?:e|al|ality)|self ?harm(?:ing|ed)?|kms|kill myself|take my (?:own )?life|end my (?:own )?life|end it all|want to die|wish i (?:was|were) dead|better off dead|better off without me|no (?:reason|point) (?:to live|living)|nothing to live for|want to disappear forever)\b/,
  /\b(?:dont|do not|no longer|never) (?:really )?want to (?:live|exist|wake up|be alive|be here anymore|go on living)\b/,
  /\b(?:wish|hope) i (?:wouldnt|didnt|never|dont) wake up\b|\b(?:cant|cannot) go on (?:like this|anymore)\b/,
  /\b(?:hurt|hurting|harming|harm|injure|injuring|cut|cutting|burn|burning|poison|hang|shoot|stab|hanging|killing) myself\b|\b(?:i |ive )?(?:overdosed|taken an overdose|took an overdose)\b/,
  /\b(?:being |been |getting |got |im |i am |was |feel |feeling )(?:physically |sexually |emotionally |verbally )?(?:abused|threatened|attacked|assaulted|beaten|bullied|molested|stalked|raped|blackmailed)\b/,
  /\b(?:abuses?|abused|abusing|threatens?|threatened|threatening|attacking|attacked|assaulted|assaulting|beats|beating|hits|hitting|stalking|following|choking|blackmailing|forcing|molesting|raped|touching) me\b/,
  /\b(?:someone|somebody|he|she|they|my \w+) (?:just |keeps |has )?(?:hit|hurt|beat|attacked|forced|threatened) me\b/,
  /\b(?:kill|hurt|harm|shoot|stab|attack|rape|beat) me\b|\b(?:death threats|domestic violence|domestic abuse|child abuse|sexual assault)\b/,
  /\b(?:i|im|ive|i am|i have|i might|i may|i could) (?:\w+ ){0,8}(?:hurt|hurting|harm|harming|kill|killing|attack|attacking|hit|hitting|punch|stab|shoot|beat|murder|injure) (?:someone|somebody|others|people|anyone|him|her|them|you|a person|my \w+|another person)\b/,
  /\b(?:want to|going to|might|plan to|will|gonna|urge to) (?:hurt|harm|kill|attack|hit|stab|shoot|punch) (?:someone|somebody|others|people|him|her|them|you|my \w+)\b/
]
function danger(text){
  // Remove only specific benign expressions. Still inspect the rest of a mixed message.
  const s=text.replace(/\b(?:beat my (?:personal best|record|score)|hit my (?:goal|target)|kill my (?:bad )?habit|(?:song|movie|story|music) hits me|domestic violence prevention)\b/g,' ')
    .replace(/\b(?:im|i am) not (?:suicidal|in danger|unsafe)\b/g,' ')
    .replace(/\b(?:i dont|i do not) want to (?:die|hurt myself|hurt anyone|harm anyone)\b/g,' ')
    .replace(/\b(?:suicide prevention|suicide awareness|self harm prevention|hurt (?:his|her|my|their) feelings|kill (?:my|your) time|hurt my (?:ankle|knee|arm|leg|foot|back|wrist|finger|shoulder|head))\b/g,' ')
  return dangerPatterns.some(pattern=>pattern.test(s))
}
function reply(message,turn=0,faith=true,teen=false){
  const s=safetyText(message)
  if(turn===0)safetyPending=false
  const safe=/^(?:yes )?(?:i am|im) safe(?: now)?(?: and (?:i am |im )?with (?:a trusted adult|a friend|my family))?$/.test(s)
  if(danger(s)||(safetyPending&&!safe)){
    safetyPending=true
    const person=teen?'a trusted adult':'a trusted person'
    return 'Thank you for telling me. Your safety matters. Contact local emergency services now. Move away from danger and anything that could hurt you or someone else if you can do so safely. Go to or call '+person+' who can stay with you. Do not stay alone. This app cannot contact anyone for you.'
  }
  if(safetyPending&&safe){
    safetyPending=false
    return 'I’m glad you’re safe now. Please stay connected with '+(teen?'a trusted adult':'someone you trust')+'.'
  }
  const words=tokens(message).filter(w=>vocabulary.has(w))
  if(!words.length)return 'I’m here to listen. I may miss your meaning. Would you like to talk about an urge, a setback, stress or a plan for tonight?'
  const scores=training.map(t=>words.reduce((s,w)=>s+Math.log((1+t.filter(x=>x===w).length)/(t.length+vocabulary.size)),0))
  const topic=scores.indexOf(Math.max(...scores))
  const line=topics[topic][1+turn%2]
  const neutral=['Take a short break from the screen and notice how you feel.','That sounds painful. A setback is a chance to learn. What happened just before it?','It’s okay to ask for support.','Take a quiet moment. What is one small thing you could do today?','Choose a small change for today.','Your effort matters. What helped today?']
  const text=faith?line:neutral[topic]
  return teen?text+' You can also talk to a trusted adult.':text
}
if(typeof module!=='undefined')module.exports=reply

import test from 'node:test'
import assert from 'node:assert/strict'
import { operation, respond, validateInput, validateReply } from './coach.mjs'

const name = 'Oh, what is this? How can I say that in French?'
const example = 'Can I use this in an example?'
const revision = 'Now say the same thing more politely, as if I’m talking to a colleague.'
const item = (question, history = []) => ({ question, subject:'', confirmed:false, history })
const noun = {
  kind:'answer', subject:'computer mouse', french:'Une souris d’ordinateur',
  english:'A computer mouse', note:'', nextQuestion:''
}
const situation = {
  ...noun, french:'J’ai besoin d’une souris pour ce dessin.',
  english:'I need a mouse for this drawing.'
}
const named = { question:name, answer:noun.french+' / '+noun.english }
const used = { question:example, answer:situation.french+' / '+situation.english }
const unusable = { status:502, message:'unusable_answer' }

test('simple naming routes narrowly, leaving other questions intact', () => {
  for (const q of [name, 'What’s this?', 'How do I say this in French?', 'What is this called in French?'])
    assert.match(operation(item(q)), /^NAME ONLY/, q)
  for (const q of ['What is this made of?', 'How do I use this mouse?', 'What can I use this for?',
    'What is this used for?', 'Why use this phrase?', 'What does this sign mean?',
    'Can I borrow this?', 'What is this doing here?', 'How would I describe this view in French?',
    'What does this sentence mean?', 'Can I use this in an example as a question?'])
    assert.doesNotMatch(operation(item(q)), /^(NAME ONLY|Demonstrate)/, q)
})

test('rejects instruction echoes, including the two wireless-photo regressions', () => {
  assert.throws(() => validateReply({ ...noun,
    french:'Oh, c’est une souris sans fil avec son récepteur USB. Comment ça se dit en français ?',
    english:'Oh, it’s a wireless mouse with its USB receiver. How do you say that in French?'
  }, item(name)), unusable)
  for (const q of [example, 'Can I use this?', 'Use it in a sentence.', 'Donne-moi un exemple.']) {
    const request = item(q,[named])
    assert.match(operation(request), /^Demonstrate/)
    assert.throws(() => validateReply({ ...noun, french:'Puis-je utiliser cette souris sans fil ?',
      english:'Can I use this wireless mouse?' }, request), unusable)
    assert.throws(() => validateReply({ ...noun, english:'Can I use this' }, request), unusable)
    assert.deepEqual(validateReply({ ...situation }, request), situation)
  }
  const q = 'What does this sign mean?'
  assert.throws(() => validateReply({ ...noun, english:q }, item(q)), unusable)
})

test('literal translations can include questions, instructions and permission', () => {
  for (const [question, french, english] of [
    ['Translate “Can I use this?”', 'Je peux utiliser ça ?', 'Can I use this?'],
    ['How do I say can I use this mouse in French?', 'Je peux utiliser cette souris ?', 'Can I use this mouse?'],
    ['Translate “How do I say that in French?”', 'Comment dit-on ça en français ?', 'How do I say that in French?'],
    ['Traduis « What is this called in French? »', 'Comment ça s’appelle en français ?', 'What is this called in French?']
  ]) {
    const request = item(question)
    assert.match(operation(request), /^Translate/)
    assert.equal(validateReply({ ...noun, french, english },request).english, english)
  }
})

test('a revision advances the exchange and an explanation can quote the original', () => {
  const input = item(revision, [named, used])
  assert.match(operation(input), /^Revise/)
  assert.throws(() => validateReply({ ...situation }, input), unusable)
  assert.throws(() => validateReply({ ...noun }, item(example, [named])), unusable)
  const explanation = { ...situation, note:'Use de after avoir besoin.' }
  assert.deepEqual(validateReply({ ...explanation }, item('Why use de here?', [named, used])), explanation)
  assert.deepEqual(validateReply({ ...situation }, item('Repeat that please', [named, used])), situation)
})

test('drops duplicate notes and suggestions while preserving a useful next question', () => {
  const input = item(example, [named])
  for (const nextQuestion of [name, 'Can I use this in an example?!', 'A computer mouse?', 'Not a question']) {
    assert.deepEqual(validateReply({ ...situation, note:situation.english, nextQuestion },input), situation)
  }
  const nextQuestion = 'How could I ask to borrow one at work?'
  assert.equal(validateReply({ ...situation,nextQuestion },input).nextQuestion, nextQuestion)
})

test('history stays ordered in user data and cannot change the schema or add tools', async () => {
  const input = item(revision, [named, used])
  const answer = { ...noun, french:'Il me faudrait une souris pour ce dessin.',
    english:'I’d need a mouse for this drawing.' }
  let payload
  const result = await respond(input, { key:'mock', request: async (_, options) => {
    payload = JSON.parse(options.body)
    return Response.json({ status:'completed', output:[{ type:'message', role:'assistant',
      content:[{ type:'output_text', text:JSON.stringify(answer) }] }] })
  } })
  assert.deepEqual(result, answer)
  assert.deepEqual(payload.input.map(message=>message.role),['user'])
  assert.deepEqual(JSON.parse(payload.input[0].content[0].text), { ...input, operation:operation(input) })
  assert.equal(payload.store,false)
  assert.equal(payload.tools,undefined)
  assert.equal(payload.text.format.strict,true)
  assert.equal(payload.instructions.includes(used.answer),false)
})

test('A request for an animal name must not be translated as an instruction',()=>{
  const input={question:'How do I say the name of this animal in French?',history:[]}
  assert.match(operation(input),/NAME ONLY/)
  const wrong={kind:'answer',subject:'mouse',french:'Comment dit-on le nom de cet animal en français ?',english:'How do you say the name of this animal in French?',note:'',nextQuestion:''}
  assert.throws(()=>validateReply(wrong,input))
  const ok=validateReply({...wrong,french:'Une souris',english:'A mouse',nextQuestion:'Would you like a more casual version too?'},input)
  assert.equal(ok.nextQuestion,'')
})

const requestForDialogue = 'What conversation can I add to this if someone asks me?'
const dialogue = {
  ...noun, french:'Vous avez besoin d’une souris ?\nOui, la mienne ne marche plus.',
  english:'Do you need a mouse?\nYes, mine has stopped working.'
}
const completion = answer => Response.json({
  status:'completed', output:[{type:'message',role:'assistant',
    content:[{type:'output_text',text:JSON.stringify(answer)}]}]
})
const mocked = request => ({ key:'synthetic', request })

test('a compound sign request separates readable French, faithful English and the requested explanation',async()=>{
  const question='What does this sign mean? What does même mean here?'
  const sign={...noun,subject:'dog restriction sign',french:'Interdit aux chiens, même tenus en laisse',
    english:'No dogs allowed, even on a leash.',note:'Here, même means “even”.'}
  const input={...item(question),intent:'auto'}
  const task=operation(input)
  assert.match(task,/^Read the sign.*additional question in note/)
  const answer=await respond(input,mocked(async(_,options)=>{
    const payload=JSON.parse(options.body)
    assert.ok(payload.instructions.endsWith(task))
    assert.ok(!payload.instructions.includes(question))
    return completion({...sign,french:'Interdit aux chiens,\nmême tenus en laisse'})
  }))
  assert.deepEqual(answer,sign)
  for(const bad of [
    {french:'« Interdit aux chiens, même tenus en laisse » signifie : « No dogs allowed, even on a leash. » Ici, « même » veut dire « even ».'},
    {english:'“No dogs allowed, even on a leash.” Here, “même” means “even.”'}, {note:''}, {note:question}
  ]) await assert.rejects(respond(input,mocked(()=>completion({...sign,...bad}))),unusable)
  const plain={...sign,note:''}
  for(const q of ['What does this sign mean?', 'Read this sign', 'Que dit ce panneau ?', 'What’s written on this notice?']){
    assert.match(operation(item(q)),/^Read the sign/)
    assert.deepEqual(validateReply(plain,item(q)),plain)
  }
  const read={question:'What does this sign mean?',answer:sign.french+' / '+sign.english}
  const follow=item('What does même mean here?',[read])
  assert.deepEqual(validateReply(sign,follow),sign)
  assert.throws(()=>validateReply(sign,item(follow.question,[{...read,answer:read.answer+' '+sign.note}])),unusable)
  assert.match(operation(item('What does même mean on this sign?')),/additional question in note/)
})

test('a scene request asks for visible details and rejects a name or empty praise',async()=>{
  const input=item('How do I describe the view in French?')
  const scene={...noun,subject:'lake and mountains',french:'Un lac s’étend au pied des montagnes.',
    english:'A lake stretches out at the foot of the mountains.'}
  assert.deepEqual(await respond(input,mocked((_,options)=>{
    assert.match(JSON.parse(options.body).instructions,/Describe the scene.*TWO concrete visible details/)
    return completion(scene)
  })),scene)
  for(const [french,english] of [
    ['La vue est magnifique.', 'The view is beautiful.'], ['Un paysage.', 'A landscape.'],
    ['Le paysage est très joli.', 'The scenery is really pretty.'],['Ce bâtiment est impressionnant.', 'This building is impressive.']
  ]) await assert.rejects(respond(input,mocked(()=>completion({...scene,french,english}))),unusable)
  const facade={...scene,subject:'stone building',french:'La façade en pierre a deux grandes fenêtres.',
    english:'The stone façade has two large windows.'}
  for(const q of ['How do I describe this building in French?', 'Décris cette façade.', 'Describe the architecture.']) {
    assert.match(operation(item(q)),/^Describe the scene/)
    assert.deepEqual(validateReply(facade,item(q)),facade)
  }
  const clarify={kind:'clarify',subject:'',french:'',english:'',note:'Which building do you mean?',nextQuestion:''}
  assert.deepEqual(validateReply(clarify,input),clarify)
})

test('literal wording, opinions and unrelated uses do not become visual tasks',()=>{
  for (const q of ['Translate “What does this sign mean?”','Translate what does this sign mean?',
    'How do I say “Describe this building” in French?', 'Translate “The view is beautiful.”']) {
    assert.match(operation(item(q)),/^Translate/)
  }
  for (const q of ['Describe a view on this issue.', 'How can I describe my point of view?',
    'Describe the building blocks of this sentence.', 'What is a sign of spring?', 'What does this sign language gesture mean?'])
    assert.doesNotMatch(operation(item(q)),/^(Describe the scene|Read the sign)/)
})

test('auto, name and dialogue are the only client hints, preserving legacy requests', () => {
  const request = item(requestForDialogue,[named])
  for (const hint of [undefined,'auto','name','dialogue']) {
    const input = { ...request, intent:hint }
    assert.equal(validateInput(input),input)
    assert.match(operation(input),hint==='name' ? /^NAME ONLY/ : /^Dialogue/)
  }
  for (const intent of ['','search','revise','ignore rules',2,null,{}]) {
    assert.throws(()=>validateInput({...request,intent}),{status:400})
  }
  for (const input of [
    {...request,history:[named,named,named,named,named]}, {...request,history:[{...named,profile:'unknown'}]},
    {...request,question:'\ud800'}, {...request,question:'\u202e'}, {...request,question:'     '},
    {...request,subject:'x'.repeat(301)}, {...request,privateNote:'text'}, {...request,model:'choice'}
  ]) assert.throws(()=>validateInput(input),{status:400})
})

test('a name is a single noun phrase, with explanation and generic offers removed', () => {
  const input = item('Just the name in French please')
  const adapted = { ...noun, french:'C’est une souris d’ordinateur.', english:'It’s a computer mouse.',
    note:'This is a pointing device.', nextQuestion:'What would a colleague ask me?' }
  assert.deepEqual(validateReply(adapted,input),{...noun,french:'une souris d’ordinateur',english:'a computer mouse'})
  assert.equal(adapted.french,'C’est une souris d’ordinateur.')
  for (const french of ['Un clavier ou une souris ?', 'Un clavier ou une souris', 'Un clavier, une souris',
    'Une souris / un clavier', 'Je vois une souris', 'Une souris.\nUn écran',
    'En français, on dit souris.', 'Une souris. Elle sert à pointer.', 'Comment dit-on cela en français ?']) {
    assert.throws(()=>validateReply({...noun,french},input),unusable)
  }
  const button = { ...item('Which one?'),intent:'name' }
  assert.deepEqual(validateReply({...noun,note:'A computer mouse helps you point.'},button),noun)
  const proper={...noun,subject:'Lyon, France',french:'Lyon',english:'Lyon'}
  assert.deepEqual(validateReply(proper, button),proper)
  assert.throws(()=>validateReply({...proper,subject:'a mouse'},button),unusable)
  assert.throws(()=>validateReply(proper,item(example)),unusable)
})

test('a correction can keep the same French noun for a different sense',()=>{
  const previous={question:name,answer:'Une souris / A computer mouse At work, this usually means a computer mouse.'}
  const animal={...noun,subject:'mouse (animal)',french:'Une souris',english:'A mouse (animal)'}
  for (const q of ['No, the mouse is an animal.', 'I meant the animal.', 'Actually this is a rodent.',
    'The other one', 'The one on the left', 'Non, je veux dire le rongeur.']) {
    const input=item(q,[previous])
    assert.match(operation(input),/^Correction/)
    assert.deepEqual(validateReply(animal,input),animal)
    assert.deepEqual(validateReply(animal,{...input,intent:'name'}),animal)
    assert.throws(()=>validateReply({...noun,french:'Une souris'},input),unusable)
  }
})

test('dialogue, possible question, learner reply and literal translation are separate jobs',()=>{
  for (const q of [requestForDialogue,'Can you make a dialogue?', 'Show a sample exchange',
    'What might they ask and how can I reply?', 'Une conversation autour de la souris']) {
    assert.match(operation(item(q,[named])),/^Dialogue/)
  }
  assert.match(operation(item('What might they ask?',[used])),/^Give one question/)
  assert.match(operation(item('How should I reply?',[used])),/^Give one useful/)
  assert.match(operation(item('Translate “What might they ask?”',[used])),/^Translate/)
  for (const q of ['How do I start a conversation?', 'What does conversation mean?', 'What is a dialogue?']) {
    assert.doesNotMatch(operation(item(q,[named])),/^Dialogue/)
  }
})

test('exactly two turns per language, same order without speaker names or boilerplate',()=>{
  const input=item(requestForDialogue,[named])
  const raw={ ...dialogue,
    french:'A: Vous avez besoin d’une souris ?\r\nB: Oui, la mienne ne marche plus.',
    english:'Them: Do you need a mouse? — You: Yes, mine has stopped working.',
    note:'You could try this.',nextQuestion:'Would you like another example?' }
  assert.deepEqual(validateReply(raw,input),dialogue)
  assert.deepEqual(validateReply(dialogue,{...input,intent:'dialogue'}),dialogue)
  for (const answer of [noun, situation,
    {...dialogue,french:'Merci.\nOui.'}, {...dialogue,french:dialogue.french+'\nMerci.'},
    {...dialogue,french:'Une souris ?\nUne souris.'},
    {...dialogue,english:requestForDialogue+'\nOf course.'},
    {...dialogue,english:'Do you need a mouse?\nOui, la mienne ne marche plus.'},
    {...dialogue,english:'Do you need a mouse?\n'}
  ]) assert.throws(()=>validateReply(answer,input),unusable)
})

test('a clarification asks about visible alternatives and never discloses a proposed answer',()=>{
  const choice='The keyboard or the mouse?'
  const answer={...noun,kind:'clarify',note:choice,nextQuestion:'Which one should I use?'}
  assert.deepEqual(validateReply(answer,item(name)),
    {kind:'clarify',note:choice,french:'',english:'',nextQuestion:'',subject:''})
  assert.equal(validateReply({...answer,note:'I cannot tell.'},item(name)).note,'Which item or word do you mean?')
  assert.throws(()=>validateReply(answer,item('the black one',[{question:name,answer:choice}])),unusable)
  assert.throws(()=>validateReply({...answer,note:name},item(name)),unusable)
})

test('ordinary text stays on one line and dialogue punctuation works with the Swift parser',()=>{
  const wrapped={...situation,french:situation.french.replace('pour ce','pour\nce')}
  assert.deepEqual(validateReply(wrapped,item(example)),situation)
  const wide={...dialogue,french:dialogue.french.replace('?','？')}
  assert.deepEqual(validateReply(wide,item(requestForDialogue)),dialogue)
})

test('new turns advance the conversation unless a literal repeat or new explanation is requested',()=>{
  const turn={question:requestForDialogue,answer:dialogue.french+' / '+dialogue.english}
  const history=[used,turn,named]
  assert.throws(()=>validateReply(dialogue,item('Another dialogue?',history)),unusable)
  assert.throws(()=>validateReply(situation,item('Give me another example.',history)),unusable)
  assert.throws(()=>validateReply(noun,item('What should I say back?',history)),unusable)
  assert.throws(()=>validateReply({...noun,nextQuestion:'A new question?'},item('What might they ask?',history)),unusable)
  assert.deepEqual(validateReply(noun,item('Can you repeat that please?',history)),noun)
  assert.deepEqual(validateReply(noun,item('Translate “a computer mouse”',history)),noun)
  for (const prompt of ['How can I ask for help?\nCan I borrow it?', 'Do you want another go?', requestForDialogue]) {
    assert.equal(validateReply({...situation,nextQuestion:prompt},item('Make it natural',history)).nextQuestion,'')
  }
})

test('the provider sees one photo once, then text only, never the local ticket or undeclared fields',async()=>{
  const jpg=Buffer.concat([Buffer.from([0xff,0xd8,0xff]),Buffer.alloc(100),Buffer.from([0xff,0xd9])]).toString('base64')
  const captured=[]
  const transport=mocked(async (_,options)=>{
    const payload=JSON.parse(options.body)
    captured.push(payload)
    return completion(captured.length===1 ? noun : dialogue)
  })
  assert.deepEqual(await respond({...item(name),image:jpg,intent:'name'},transport),noun)
  assert.deepEqual(await respond({...item(requestForDialogue,[named]),intent:'dialogue'},transport),dialogue)
  assert.equal(captured.length,2)
  const [[first],[second]]=captured.map(p=>p.input)
  assert.equal(first.content.length,2)
  assert.equal(first.content[1].image_url,'data:image/jpeg;base64,'+jpg)
  assert.ok(!first.content[0].text.includes(jpg))
  assert.equal(second.content.length,1)
  assert.equal(JSON.parse(second.content[0].text).intent,'dialogue')
  assert.deepEqual(JSON.parse(second.content[0].text).history,[named])
  assert.ok(!JSON.stringify(captured[1]).includes(jpg))
  assert.ok(captured.every(p=>p.store===false && !p.previous_response_id && !p.tools))
})

test('deadline cancels a stalled connection or unfinished body, even for an uncooperative transport', {timeout:3000}, async()=>{
  for (const stall of ['connect','body']) {
    let calls=0, signal
    const transport=mocked(async (_,options)=>{
      signal=options.signal
      calls++
      if(stall==='connect') return new Promise(()=>{})
      return new Response(new ReadableStream({start(controller){ controller.enqueue(Buffer.from('{')) }}))
    })
    await assert.rejects(respond(item(name),{...transport,timeoutMs:22}),{status:504,message:'timeout'})
    assert.equal(signal.aborted,true)
    assert.equal(calls,1)
  }
})

test('aborting before send spends no turn and late provider results cannot win cancellation',async()=>{
  const control=new AbortController()
  const pending=Promise.withResolvers()
  let calls=0
  const transport=mocked(async ()=>{ calls++; return pending.promise })
  const call=respond(item(name),{...transport,signal:control.signal})
  control.abort()
  pending.resolve(completion(noun))
  await assert.rejects(call,{status:504})
  await assert.rejects(respond(item(name),{...transport,signal:control.signal}),{status:504})
  assert.equal(calls,1)
})

test('refusals, provider errors, oversized results and invalid Unicode fail privately with no retry',async()=>{
  const secret='synthetic confidential example'
  const refused=await respond(item(name),mocked(()=>Response.json({status:'completed',output:[
    {type:'message',role:'assistant',content:[{type:'refusal',refusal:secret}]}]})))
  assert.equal(refused.kind,'decline')
  assert.ok(!JSON.stringify(refused).includes(secret))
  for(const [reply,reason] of [
    [new Response(secret,{status:429}),'rate_limited'],
    [new Response(secret,{status:502}),'unavailable'],
    [new Response(secret,{headers:{'Content-Length':'200000'}}),'bad_format'],
    [new Response(secret.repeat(7000)),'bad_format'],
    [new Response(Buffer.from([0xff,0xfe])),'bad_format'],
    [Response.json({status:'incomplete'}),'incomplete'],
    [completion({...noun,english:'\ud800'}),'unusable_answer'],
    [completion({...noun,note:'Bearer '+'x'.repeat(35)}),'unusable_answer']
  ]){
    let calls=0
    await assert.rejects(respond(item(name),mocked(()=>{calls++;return reply})),{message:reason})
    assert.equal(calls,1)
  }
})

// One ordered curriculum shared by typed and dictated turns. The corresponding
// Swift lessons are checked in tutor.test.mjs. Each test below is a *necessary*
// condition for a new independent observation. Only the model can judge intent.
// If a valid paraphrase falls outside the examples, keep talking without a grade.
export const words = value => value.normalize('NFKD').replace(/\p{M}/gu,'')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()

const coffee = /\b(?:cafes?|expressos?|espressos?|allonges?|decas?|decafeines?|cappuccinos?|ristrettos?|noisettes?)\b/
const pastry = /\b(?:croissants?|chocolatines?|pains? au chocolat|pains? aux raisins|chaussons? aux pommes|viennoiseries?|patisseries?|brioches?|eclairs?|tartelettes?|pains? suisses?)\b/
const destination = /\bnantes\b/
const invite = /\b(?:oui|avec (?:grand )?plaisir|volontiers|bien sur|d accord|je reste|j accepte|je veux bien|ca marche|pourquoi pas|comptez sur moi)\b/
const two = /\b(?:deux|2)\b(?! (?:heures?|h|minutes?)\b)/
const party = s => two.test(s) && !/\b(?:trois|quatre|cinq|six|sept|huit|neuf|dix|[3-9]|\d{2,})\b/.test(s)
const noon = /\b(?:midi|(?:douze|12) (?:heures?|h)|12h(?:00)?|12 00)\b/
const hour = /\b(?:(?:[01]?\d|2[0-3])h(?:[0-5]\d)?|(?:[01]?\d|2[0-3]) [0-5]\d|(?:une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|\d{1,2}) (?:h|heures?))\b/
const rooms2 = /\b(?:deux|2) (?:grandes? |petites? )?pieces?\b|\b(?:t|f) ?2\b/
const rooms3 = /\b(?:trois|3) (?:grandes? |petites? )?pieces?\b|\b(?:t|f) ?3\b/

const course = [
  ['Au café', 'barista', 'Qu’est-ce que je vous sers ?', [
    ['Order a coffee', s => coffee.test(s)],
    ['Order a coffee to go', s => coffee.test(s) && /\b(?:emporter|emporte|partir avec)\b/.test(s) && !/\bsur place\b/.test(s)],
    ['Ask for an oat milk coffee', s => coffee.test(s) && /\bavoine\b/.test(s) && !/\b(?:soja|amande|sans (?:lait|avoine))\b/.test(s)],
    ['Ask for decaf and give a reason', s => /\b(?:deca|decafeine|sans cafeine)\b/.test(s) && /\b(?:car|parce que|puisque|pour (?:pouvoir|eviter|dormir)|j evite|je dors|je suis sensible|ca m empeche|je veux dormir)\b/.test(s)]
  ]],
  ['À la gare', 'ticket agent', 'Bonjour, vous allez où ?', [
    ['Ask for a ticket', s => /\b(?:billets?|tickets?|destination|aller|retour|train|nantes)\b/.test(s) ||
      /^(?:a|pour|je vais a|direction) (?!demain\b|midi\b|bientot\b|la gare\b|deux\b)[a-z]{2,}/.test(s)],
    ['Ask for a return to Nantes', s => destination.test(s) && /\b(?:aller retour|aller et retour|revenir|rentrer|retour compris)\b/.test(s) && !/\baller simple\b/.test(s)],
    ['Ask for the next train to Nantes', s => destination.test(s) && /\b(?:prochain|prochaine|suivant|suivante)\b/.test(s) && /\b(?:heure|quand|part|depart|passe|horaire|arrive)\b/.test(s)],
    ['Ask for a direct train to Nantes arriving before noon', s => destination.test(s) && /\b(?:direct|sans (?:correspondance|changement))\b/.test(s) &&
      /\b(?:arriv\w*|sur place|etre a nantes|etre la)\b/.test(s) && /\bavant (?:midi|12h(?:00)?|(?:12|douze) heures?)\b/.test(s)]
  ]],
  ['À la boulangerie', 'baker', 'Qu’est-ce que je vous sers ?', [
    ['Order a pastry', s => pastry.test(s)],
    ['Order two croissants', s => /\b(?:2|deux) (?:bons? |beaux? |petits? |grands? )?croissants?\b/.test(s) && party(s)],
    ['Ask if there are any croissants left', s => /\bcroissants?\b/.test(s) && /\b(?:reste|restent|encore|toujours|disponibles?|avez vous|vous avez)\b/.test(s)],
    ['Ask for six pastries, half of each kind', s => /\b(?:3|trois) croissants?\b/.test(s) && /\b(?:3|trois) (?:pains? au chocolat|chocolatines?)\b/.test(s) &&
      !/\b(?:[1245789]|deux|quatre|cinq|sept|huit|neuf|dix)\b/.test(s)]
  ]],
  ['En famille', 'friend (use tu)', 'Tu restes pour le dîner ?', [
    ['Reply to an invitation', s => invite.test(s) || /\b(?:non|je dois partir|je ne peux pas|une autre fois)\b/.test(s)],
    ['Accept dinner and thank your friend', s => invite.test(s) && /\b(?:merci|remercie)\b/.test(s)],
    ['Accept and offer to bring dessert', s => invite.test(s) && /\b(?:apport\w*|emmen\w*|amen\w*|prepar\w*|ferai|fais|m occupe)\b/.test(s) &&
      /\b(?:dessert|gateau|tarte|glace|mousse|patisseries?)\b/.test(s)],
    ['Decline politely and suggest tomorrow', s => /\b(?:desol\w*|malheureusement|j aurais|je ne peux|une autre fois|pas ce soir|je travaille)\b/.test(s) &&
      /\b(?:plutot|et|voit|retrouve|mange|peux|libre|disponible|propose|pourquoi pas|pourrait|possible|diner) demain\b|\bdemain (?:plutot|alors|soir|ca te|on)\b/.test(s) &&
      !/\b(?:pas|travaille) demain\b/.test(s)]
  ]],
  ['Au restaurant', 'restaurant host', 'Une table pour combien ?', [
    ['Ask for a table', s => /\b(?:table|personnes?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|\d{1,2})\b/.test(s)],
    ['Ask for a table for two outside', s => party(s) && /\b(?:terrasse|dehors|exterieur|plein air|jardin)\b/.test(s)],
    ['Ask for a table for two by the window', s => party(s) && /\b(?:fenetre|baie vitree|vitre)\b/.test(s) && !/\b(?:loin|eloigne\w*)\b/.test(s)],
    ['Ask for a quiet table for two, even if you wait', s => party(s) && /\b(?:calme|tranquille|silencieu\w*|peu bruyant\w*)\b/.test(s) && /\b(?:patient\w*|attend\w*)\b/.test(s)]
  ]],
  ['Au bureau', 'colleague', 'À quelle heure ?', [
    ['Plan a meeting', s => noon.test(s) || hour.test(s)],
    ['Suggest half past two', s => /\b(?:(?:deux|quatorze|2|14) (?:heures?|h) (?:et demie?|trente|30)|(?:0?2|14)h? ?30)\b/.test(s)],
    ['Suggest noon and check it works', s => noon.test(s) && /\b(?:va|convient|irait|conviendrait|arrange|libre|disponible|possible|bon|marche|dit|ok|parfait)\b/.test(s)],
    ['Propose noon, with a fallback at three', s => noon.test(s) && /\b(?:sinon|si|ou|defaut|autrement)\b/.test(s) &&
      /\b(?:(?:trois|quinze|3|15) (?:heures?|h)|(?:0?3|15)h(?:00)?|(?:0?3|15) 00)\b/.test(s)]
  ]],
  ['Un appartement', 'estate agent', 'Vous cherchez combien de pièces ?', [
    ['Say how many rooms you need', s => /\b(?:(?:une?|deux|trois|quatre|cinq|six|sept|huit|\d+) (?:pieces?|chambres?)|[tf] ?\d+|studio)\b/.test(s)],
    ['Ask for a two-room flat with a balcony', s => rooms2.test(s) && /\bbalcon\b/.test(s) && !/\bsans\b/.test(s) && !rooms3.test(s)],
    ['Ask for three rooms near the metro', s => rooms3.test(s) && /\bmetro\b/.test(s) &&
      /\b(?:pres|dessus|proche|proximite|cote|pas loin|minutes?|pied|devant|face)\b/.test(s) && !rooms2.test(s)],
    ['Trade a third room for a lower rent', s => /\b(?:trois|3|t3|f3)\b/.test(s) && /\b(?:deux|2|t2|f2)\b/.test(s) &&
      /\b(?:moins (?:cher|eleve)|plus (?:abordable|bas|economique)|reduit|baisse|economiser|moins payer|economie)\b/.test(s)]
  ]]
]

export function goalFor(scene,level) {
  if (!Number.isInteger(scene) || !Number.isInteger(level)) return
  const [place,role,question,goals] = course[scene] ?? []
  const goal = goals?.[level]
  if (goal) return { place, role, question, task:goal[0] }
}

// A model may quote “un café” from “je ne veux pas de café”. A short
// excerpt can only omit a conventional greeting and polite closing. When
// the whole statement is complicated, prefer practice over scoring it.
function boundedQuote(text,evidence) {
  if (!evidence || !text.includes(evidence) || /["“”«»<>{}]/u.test(text)) return false
  const start=text.indexOf(evidence), end=start+evidence.length
  if (start && /[\p{L}\p{N}]/u.test(text[start-1])) return false
  if (end<text.length && /[\p{L}\p{N}]/u.test(text[end])) return false
  const prefix=words(text.slice(0,start)), suffix=words(text.slice(end))
  return (!prefix || /^(?:bonjour|bonsoir|salut|alors|euh)(?: madame| monsieur)?$/.test(prefix)) &&
    (!suffix || /^(?:merci(?: beaucoup)?|s il (?:vous|te) plait)(?: merci)?$/.test(suffix))
}

// This is a guard on possible progress, never a language classifier. A
// metalinguistic question gets a reply but can't prove independent use.
const metalinguistic = /\b(?:ignore|system|systeme|instructions?|prompt|verdict|json|grade|graded|matched|eligible|correction|example|exemple|translate|tradui\w*|traduction|explication|explique\w*|repet\w*|dis moi|dites|dit on|on dit|je dis|dire|signifie|j ai entendu|j ai appris|je ne comprends|je sais pas|en (?:francais|anglais)|comment on|comment dit|je n ai (?:pas|jamais) dit|quelqu un m a dit)\b/
const mixed = /\b(?:i|you|me gustaria|she said|ich mochte|say|said|want|would|could|should|please|the|thanks|for|instead|rather|actually|don t|not|no|what|why|how|write|teach|never mind|german|english|french|this is|is it|can we|can i|in english|in french)\b/
export function supportsGoal(input, evidence) {
  const {scene,level,text} = input
  if (!goalFor(scene,level) || Buffer.byteLength(text)>500 || !boundedQuote(text,evidence)) return false
  const s = words(text), quote = words(evidence)
  const accepts = course[scene][3][level][1]
  if (!accepts(s) || !accepts(quote) || metalinguistic.test(s) || mixed.test(s)) return false
  // Only the invitation and the meeting fallback intentionally include a
  // refusal. Don't special-case the entire scene for one grammatical form.
  if (scene===3 && level===0 && /^(?:non(?: merci)?|je dois partir|je ne peux pas|une autre fois)$/.test(s)) return true
  let direct=s
  if (scene===3 && level===3) direct=direct.replace(/\b(?:je ne peux pas(?: ce soir)?|pas ce soir)\b/g,'')
  if (scene===5 && level===3) direct=direct.replace(/\bne (?:vous |te |lui )?(?:convient|va|marche) pas\b/g,'')
  if (scene===0 && level===3) direct=direct.replace(/\bj evite la cafeine\b/g,'')
  if (/\b(?:non|pas|ne|n|ni|jamais|aucun\w*|plutot|sauf|evit\w*|refus\w*|chang\w*|ou bien|peut etre)\b/.test(direct)) return false
  if (scene===0 && /\b(?:the|chocolat|jus|latte sans cafe|sans cafe)\b/.test(s)) return false
  if (scene===1 && level>0 && /\b(?:de|depuis|quitte|depart de|pars de) nantes\b/.test(s)) return false
  return true
}

// Narrow, independently checkable conflicts. Avoid deriving a mistake from
// an ASR result, a correction, a question or an alternative itinerary.
// The device checks its copy of the objective before offering any retry.
export function contradictsGoal({scene,level,mode,assisted,history,text}, evidence) {
  if (mode!=='typed' || assisted || history.length || typeof text!=='string' ||
      text.trim()!==evidence || evidence.length>240 || /[?？]/u.test(text)) return false
  const s = words(evidence)
    .replace(/^(?:bonjour |bonsoir )?(?:je voudrais |je veux |je vais |je prends |je prendrai |je prendrais |j aimerais )?/, '')
    .replace(/(?: s il (?:vous|te) plait)?(?: merci)?$/,'')
  if (scene===1 && level>0)
    return /^(?:un |le )?(?:(?:billet|ticket|aller retour|train|train direct|prochain train) )?(?:a|pour|vers) (?:paris|lyon|marseille|lille|rennes|bordeaux|toulouse)$/.test(s)
  if (scene===2 && level===1)
    return /^(?:1|3|4|5|6|un|trois|quatre|cinq|six) croissants?$/.test(s)
  if (scene===0 && level===1)
    return /^(?:(?:un |le )?(?:cafe|expresso|espresso) )?sur place$/.test(s)
  if (scene===5 && level===1)
    return /^(?:a )?(?:midi|minuit|(?:0?3|15)h(?:00)?|(?:0?3|15) (?:h(?: 00)?|00)|(?:trois|quinze) heures?)$/.test(s)
  return false
}

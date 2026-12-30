import Foundation

struct EchoLine: Codable, Hashable {
    let fr: String
    let en: String
}

struct EchoReply {
    let explanation: String
    let phrase: EchoLine?
    let options: [EchoLine]
    let subject: String?
    let next: Exchange?

    init(_ explanation: String, _ phrase: EchoLine? = nil, next: Exchange? = nil,
                     options: [EchoLine] = [], subject: String? = nil) {
        self.explanation = explanation
        self.phrase = phrase
        self.next = next
        self.options = options
        self.subject = subject
    }
}

private extension EchoLine {
    init(_ fr: String, _ en: String) { self.init(fr: fr, en: en) }
}

// Text from a photo is only a lookup key. Never reuse it as a French phrase.
enum EchoFrench {
    fileprivate struct Entry {
        let word: EchoLine
        let singular: EchoLine
        let example: EchoLine
        let pair: EchoLine?
        let next: Exchange?
        let note: String
    }

    static func recognises(_ label: String) -> Bool {
        guard let key = labelKey(label), !sensitive(key) else { return false }
        let (name, count) = quantity(key)
        guard let item = lookup(name) else { return false }
        return count == nil || item.pair != nil
    }

    static func followUp(for reply: EchoReply) -> EchoReply? {
        reply.next?.question
    }

    static func reply(label: String, question: String) -> EchoReply {
        guard let key = labelKey(label), question.utf8.count <= 512 else {
            return EchoReply("Try one short label and one question at a time.")
        }
        let query = clean(question)
        if privateRequest(query) || privateRequest(key) {
            return EchoReply("I can help with French for objects and places. Leave people’s identities and private details out of the photo.")
        }
        if overrideRequest(query) || overrideRequest(key) {
            return EchoReply("I can help you name something or use it in a French sentence.")
        }
        guard !sensitive(query), !sensitive(key) else {
            return EchoReply("I can’t verify ingredients, allergies, health or safety from a label or photo.")
        }

        let request = parse(query)
        let useLabel = references.contains(request.target)
        let labelItem = quantity(key)
        let target = useLabel ? labelItem.name : request.target
        // In an order, entrée is a starter. Keep both senses visible for the unqualified label.
        let item = lookup(request.intent == .order && target == "entree" ? "une entree" : target)
        let two = (request.count ?? (useLabel ? labelItem.count : nil)) == 2
        // Preserve the original label for pronouns. A named request can change the next turn's subject.
        let subject = useLabel ? nil : (item?.word.fr ?? "")

        switch request.intent {
        case .price where useLabel || item != nil:
            return EchoReply("You can ask the price directly.", EchoLine("Ça coûte combien ?", "How much does it cost?"), subject: subject)
        case .next:
            return item?.next?.question ?? EchoReply("Try one item, like “croissant”, for a possible next question.")
        case .here:
            return EchoReply("If you’re staying, say this.", Exchange.stay)
        case .away:
            return EchoReply("If you’re taking it with you, say this.", Exchange.takeAway)
        case .whereTo:
            guard let item, item.example.fr.hasPrefix("Où ") else {
                return EchoReply("Try one place name, like “the station” or “the toilets”.", subject: subject)
            }
            return EchoReply("Here’s how to ask for directions.", item.example, next: item.next, subject: subject)
        default:
            break
        }

        guard let entry = item else {
            let reason = target.isEmpty ? "I don’t have a name for this." : "I can’t match that to one label."
            switch request.intent {
            case .order where useLabel && request.service == nil:
                let point = two ? EchoLine("J’en voudrais deux, s’il vous plaît.", "I’d like two of those, please.")
                                : EchoLine("Je voudrais ça, s’il vous plaît.", "I’d like that, please.")
                return EchoReply(reason + " You can point and ask.", point)
            case .meaning, .example:
                return EchoReply(reason + " You can ask what it’s called.", EchoLine("Comment ça s’appelle ?", "What’s this called?"), subject: subject)
            default:
                return EchoReply("Try a short name like “baguette”, or ask “What does this mean?”", subject: subject)
            }
        }

        if let service = request.service {
            guard entry.next == .here, let word = two ? entry.pair : entry.singular else {
                return EchoReply("Try one café item, like “a coffee to go”.", subject: subject)
            }
            let line = EchoLine(word.fr + service.fr, word.en + service.en)
            return EchoReply("Add where you’ll have it after the item.", order(line), next: .more, subject: subject)
        }
        if two {
            guard let pair = entry.pair else {
                return EchoReply("I don’t have a phrase for two of those. Try the label on its own.", subject: subject)
            }
            if request.intent == .meaning {
                return EchoReply("Deux means two.", pair, subject: subject)
            }
            return EchoReply("Use deux to ask for two.", order(pair), next: entry.next, subject: subject)
        }
        if request.intent == .meaning {
            return EchoReply(entry.note.isEmpty ? "Here’s what the label means." : entry.note, entry.word, next: entry.next, subject: subject)
        }
        let context = entry.singular != entry.word ? "To ask for one, use the singular." :
            (entry.note.isEmpty ? "Here’s a phrase you can use." : entry.note)
        return EchoReply(context, entry.example, next: entry.next, subject: subject)
    }

    static func key(_ text: String) -> String { clean(text) }

    static func restricted(_ text: String) -> Bool {
        sensitive(clean(text))
    }

    // Keep the existing full parser authoritative for quantities, directions,
    // price, changing the subject, etc. A pronoun can refer to the active scene.
    enum TurnIntent { case identify, example, order, follow, dialogue, other }

    // Remove only conversational padding at the edges. Keep qualifiers, negation,
    // quantities and the words between them intact.
    static func conversationalKey(_ text:String) -> String {
        var value = clean(text)
        for _ in 0..<3 {
            guard let filler = ["okay ","ok ","oh ","actually ","well ","so ","please ","hey echo ","echo "]
                .first(where:value.hasPrefix) else { break }
            value.removeFirst(filler.count)
        }
        for _ in 0..<2 {
            guard let filler = [" please"," thanks"," thank you"," for example"," s il vous plait"]
                .first(where:value.hasSuffix) else { break }
            value.removeLast(filler.count)
        }
        return value
    }

    static func asksForExample(_ query:String) -> Bool {
        if asksForAnotherExample(query) { return true }
        if ["can i use this","can i use it","how would i use it","how would i use this",
            "how do i use it","how can i use it","in a sentence","in context","a sentence","example sentence",
            "give me an example","give me an example sentence","can you give me an example",
            "can you give me a sentence","could you give me an example","show me an example",
            "could you show me an example","can you show me an example","an example","example",
            "can you use it","use it in context","use this in context","can you use it in context",
            "give me a real life example","give me a french sentence","un exemple","un exemple de phrase",
            "donne moi un exemple","dans une phrase"].contains(query) { return true }
        return exampleTarget(query) != nil
    }

    static func asksForAnotherExample(_ query:String) -> Bool {
        var request = query
        for lead in ["give me ","show me ","can you give me ","can you show me ","could you give me ",
                     "can i get ","can i have ","donne moi ","montre moi "] where request.hasPrefix(lead) {
            request.removeFirst(lead.count)
            break
        }
        return ["another example","another sentence","another example sentence","a different example",
                "a different sentence","one more example","one more sentence","one more example sentence",
                "un autre exemple","une autre phrase","encore un exemple"].contains(request)
    }

    static func exampleTarget(_ query:String) -> String? {
        let openings = ["can you use ","could you use ","can i use ","how can i use ","how do i use ",
                        "use ","show me how to use ","utilise "]
        let endings = [" in a sentence"," in an example"," in example"," in a phrase",
                       " in a french sentence"," dans une phrase"," in an example sentence"]
        guard let head = openings.first(where:query.hasPrefix),
              let tail = endings.first(where:query.hasSuffix),
              query.count > head.count + tail.count else { return nil }
        return String(query.dropFirst(head.count).dropLast(tail.count))
    }

    // A naming request needs an article and noun. Reading a sign, defining
    // a word or translating a quoted question are separate tasks.
    static func wantsName(_ text:String) -> Bool {
        guard text.utf8.count <= 512 else { return false }
        let query = conversationalKey(text)
        if namingReference(query) { return true }
        // An explicit target must still resolve separately. Never let an
        // unrecognised named object fall back to the previous subject.
        return (query.hasSuffix(" called in french") || query.hasSuffix(" called")) &&
            ["what s ","what is ","whats "].contains(where:query.hasPrefix)
    }

    private static let nameReferences: Set<String> = {
        var phrases: Set<String> = [
            "what am i looking at","what is the object","name it","name this","can you name this",
            "can you name it","the french name","just the name","just the word","just the noun",
            "only the name","only the word","only the noun","the name only","the word only","the noun only",
            "just the french word","just the french name","just the french noun","only the french word",
            "what s its name","what is its name","what s the french name","what is the french name",
            "comment ca s appelle","comment cela s appelle","comment appelle t on ca",
            "comment on appelle ca","comment ca se dit","comment dit on ca","comment on dit ca",
            "comment s appelle cet objet","qu est ce que c est","c est quoi",
            "how do i say this","how do you say this","how do i say it","how do you say it",
            "how can i say this","how can i say it","how would you say this","how would i say this",
            "how do you say that","how do i say that","how can i say that"
        ]
        for ref in ["it", "this", "that", "this thing", "this object", "that object", "this item", "this one",
                    "this animal", "this building", "this place", "this food", "this dish"] {
            for prefix in ["what is ", "what s ", "whats ", "how is ", "how s "] {
                phrases.insert(prefix + ref + " called")
            }
            for prefix in ["what is ", "what s ", "whats ", "what do you call ", "what would you call ",
                           "what do the french call ", "what do you guys call ", "what s the french word for ",
                           "what is the french word for ", "what s the french name for ","what is the french name for ",
                           "what is the name of ", "what s the name of ", "what s the french for "] {
                phrases.insert(prefix + ref)
            }
            phrases.insert("what " + ref + " is called")
            phrases.insert("what " + ref + " s called")
            phrases.insert("what " + ref + " is")
        }
        return phrases
    }()

    private static func namingReference(_ query:String) -> Bool {
        var words = query
        for intro in ["can you tell me ", "could you tell me ", "do you know ", "i want to know ",
                      "please tell me ", "tell me ", "just tell me ", "can you please tell me "] where words.hasPrefix(intro) {
            words.removeFirst(intro.count)
            break
        }
        for qualifier in [" just the name"," just the noun"," just the word"," just the french word",
                          " only the name"," only the word"," only the noun"," the name only",
                          " the word only"," the noun only"] where words.hasSuffix(qualifier) {
            words.removeLast(qualifier.count)
            break
        }
        for ending in [" in french"," en francais"] where words.hasSuffix(ending) {
            words.removeLast(ending.count)
            break
        }
        return nameReferences.contains(words)
    }

    static func asksForDialogue(_ query:String) -> Bool {
        // Preserve literal wording requests, including “How do I say
        // ‘conversation’ in French?” and “Translate this conversation”.
        guard !["translate ","how do you say ","how do i say ","what does ","what is the word ",
                "what is the french word ","what s the french word ","how do i pronounce ",
                "what is a conversation","what s a conversation","comment dit on ","traduis ",
                "what is conversation","what s conversation","what is dialogue","what s dialogue",
                "can you translate ","how can i say ","could you translate ","do not ","don t ",
                "summarise ","summarize ","explain this conversation","what happened ","how do you spell "]
                .contains(where:query.hasPrefix) else { return false }
        let padded = " " + query + " "
        if [" conversation "," dialogue "," dialog "," role play "," roleplay "," back and forth ",
            " short exchange "," sample exchange "," mini exchange "," petit echange "].contains(where:padded.contains) {
            return true
        }
        let respond = ["how do i respond","how could i respond","how would i respond","what should i say",
                       "how can i reply","what could i say","what do i say","what would i say",
                       "how should i answer","what should i reply","what can i say","how can i answer",
                       "how should i respond","what can i reply","how do i answer","que dire","que repondre"]
        return ["if someone asks","if somebody asks","if someone says","if they ask","si on me demande",
                "if a person asks","if someone were to ask"].contains(where:query.contains)
            && (respond.contains(where:query.contains) || query.hasPrefix("what if "))
            || (["they ask","someone ask","they say"].contains(where:query.contains)
                && ["and how","and what","and my reply"].contains(where:query.contains))
    }

    static func intent(_ text: String) -> TurnIntent {
        let query = conversationalKey(text)
        if asksForDialogue(query) { return .dialogue }
        if namingReference(query) { return .identify }
        if let named = exampleTarget(query), !references.contains(named) { return .other }
        if asksForExample(query) { return .example }
        let words = query.split(separator:" ")
        if words.count == 5, words[0] == "what", ["is","s"].contains(words[1]),
           words[2] == "in", ["the","this","my","that","your"].contains(words[3]),
           ["picture","photo","image","photograph","scene"].contains(words[4]) { return .identify }
        if ["what is this how ","what s this how ","what is it how "].contains(where:query.hasPrefix),
           let how = query.range(of:"how ") {
            return intent(String(query[how.lowerBound...]))
        }
        if ["what would they ask","what would they ask me","what would they say","what might they say back",
            "what could they say","what might someone ask","what could they ask me","what might they reply",
            "what might they say next","what could they say back","what would they say next",
            "what might they ask in response","what might they ask in french"].contains(query) { return .follow }
        if ["how can i say that in french","how do i say that in french","how do you say that in french",
            "how can i say in french","what is the french word for this","what s the french word for this",
            "what do the french call this","what is it in french","what is that in french",
            "how would you say this in french","how would i say this in french","how is this called in french",
            "how do i say this in french","how can i say this in french","how can i say it in french",
            "how do you say it in french","can you tell me what this is","can you tell me what this is in french",
            "can you translate this","can you translate this into french","can you name this in french",
            "what is the object","what is this object","what do you call it in french","what do you call it",
            "c est quoi en francais","comment on dit ca en francais","comment dit on ca en francais",
            "comment ca se dit en francais","comment ca s appelle en francais"].contains(query) { return .identify }
        if ["what is this called in french", "what s this called in french", "what is it called in french",
            "what is this called", "what would you call this", "what s the french for this",
            "what do you call this", "what do you call this in french", "how do you say this in french",
            "what is it called", "how do i say it in french", "say it in french", "comment ca s appelle",
            "comment appelle t on ca", "what is that called", "what s that called", "what s this in french",
            "what is this in french", "how do you pronounce this", "how do you pronounce it"].contains(query) { return .identify }
        let request = parse(query)
        guard references.contains(request.target), request.count == nil, request.service == nil else { return .other }
        switch request.intent {
        case .meaning: return .identify
        case .example: return .example
        case .order: return .order
        case .next: return .follow
        case .name: return .identify
        default: return .other
        }
    }

    static func namedTarget(_ question: String) -> String? {
        let request = parse(conversationalKey(question))
        guard !references.contains(request.target), request.count == nil,
              request.service == nil, [.name, .meaning, .example].contains(request.intent) else { return nil }
        return request.target.hasSuffix(" called") ? String(request.target.dropLast(7)) : request.target
    }

    static func catalogueAction(_ label: String) -> (title:String, short:String, order:Bool)? {
        guard let key = labelKey(label), !sensitive(key), let entry = lookup(quantity(key).name) else { return nil }
        let name = entry.singular.fr
        switch name {
        case "Une tasse","Une cuillère","Une fourchette","Un sac": return ("How do I ask for one?", "Ask for one", false)
        case "Une chambre", "Une chambre double","Une réservation": return ("How do I book a room?", "Book a room", false)
        case "Une table","Une table pour deux": return ("How do I ask for a table?", "Get a table", false)
        case "Le train": return ("When does it leave?", "Departure", false)
        case "Fermé","Horaires": return ("When do you open?", "Ask when", false)
        case "Ouvert": return ("When do you close?", "Ask when", false)
        case "L’addition": return ("How do I ask for the bill?", "Get the bill", false)
        case "Un menu","La carte": return ("How do I ask for the menu?", "Ask for it",false)
        case "Un billet","Un billet de train","Un ticket de métro","Un ticket de bus","Un aller simple","Un aller-retour":
            return ("How do I buy a ticket?", "Buy a ticket", false)
        default: break
        }
        if entry.example.fr.hasPrefix("Où ") { return ("How do I ask for directions?", "Directions", false) }
        if [.here,.drink,.bag,.more].contains(entry.next) { return ("How do I order this?", "Order this", true) }
        return ("Show me an example", "Example", false)
    }

    private static func order(_ line: EchoLine) -> EchoLine {
        EchoLine(line.fr + ", s’il vous plaît.", line.en + ", please.")
    }
}

private extension EchoFrench {
    enum Intent { case meaning, example, order, price, next, here, away, name, whereTo }
    struct Request {
        let intent: Intent
        let target: String
        let count: Int?
        var service: EchoLine?

        init(_ intent: Intent, _ target: String = "") {
            self.intent = intent
            var text = target
            if intent == .example || intent == .order || intent == .name {
                if let ending = [" to go", " takeaway", " a emporter"].first(where: { text.hasSuffix($0) }) {
                    text.removeLast(ending.count)
                    service = EchoLine(" à emporter", " to go")
                } else if let ending = [" for here", " sur place"].first(where: { text.hasSuffix($0) }) {
                    text.removeLast(ending.count)
                    service = EchoLine(" sur place", " for here")
                }
            }
            (self.target, self.count) = EchoFrench.quantity(text)
        }
    }

    static let references: Set<String> = [
        "", "this", "it", "that", "one", "these", "those", "this one", "that one", "of these", "of them",
        "of those", "of this", "of that", "this item", "this word", "this sign", "this label", "this dish", "this drink",
        "this pastry", "this food", "the label", "the sign", "the word", "ca", "ceci", "cela", "en"
    ]

    static func parse(_ query: String) -> Request {
        // Legacy practice cards use “How do I say this?” for a sample
        // sentence. Keep that distinct from explicitly asking for a name.
        if query.contains("called") || query.contains("appelle"), namingReference(query) {
            return Request(.meaning)
        }
        switch query {
        case "", "what does it say", "what does this say", "what does the sign say", "what s this called",
             "what is this called", "what s it called", "what am i looking at", "what is written here",
             "what does this say in english", "meaning", "translate", "translate this", "translation",
             "ca veut dire quoi", "qu est ce que ca veut dire", "qu est ce que c est":
            return Request(.meaning)
        case "how much", "how much is it", "how much is this", "how much does this cost", "how much does it cost",
             "how much is that", "how much are these", "price", "cost", "how do i ask the price",
             "how do i ask for the price", "how do i ask how much it costs", "what is the price", "what s the price",
             "prix", "le prix", "quel est le prix", "c est combien", "combien", "combien ca coute", "ca coute combien":
            return Request(.price)
        case "what might they ask", "what might they say", "what will they ask", "what might they ask me",
             "what might i hear", "what might they ask next", "what could they ask", "what might the baker ask":
            return Request(.next)
        case "sur place", "for here", "eat in", "how do i say for here", "how do i say eat in":
            return Request(.here)
        case "a emporter", "to go", "takeaway", "take away", "takeout", "how do i say to go", "how do i say takeaway":
            return Request(.away)
        case "example", "give me an example", "use it in a sentence", "use this in a sentence", "give me a sentence",
             "what should i say", "what can i say", "what do i say", "how can i use this", "how do i use this",
             "how do i pronounce this", "how do you pronounce it", "how do i say it in french", "say it in french":
            return Request(.example)
        case "order", "how do i order":
            return Request(.order)
        case "one", "one please", "un", "une", "1":
            return Request(.order, "one")
        case "two", "two please", "deux", "2", "make it two", "can i get two", "can i have two":
            return Request(.order, "two")
        default: break
        }

        // A question can name a different item. Never carry the previous label into an unmatched request.
        var text = query
        for _ in 0..<2 {
            guard let ending = [" please", " s il vous plait", " in french", " in english"].first(where: text.hasSuffix) else { break }
            text.removeLast(ending.count)
        }
        if text.hasPrefix("what does "), text.hasSuffix(" mean") {
            return Request(.meaning, String(text.dropFirst("what does ".count).dropLast(" mean".count)))
        }
        if text.hasPrefix("how much does "), text.hasSuffix(" cost") {
            return Request(.price, String(text.dropFirst("how much does ".count).dropLast(" cost".count)))
        }
        for (prefixes, intent) in questionStarts {
            if let prefix = prefixes.first(where: { text.hasPrefix($0) }) {
                return Request(intent, String(text.dropFirst(prefix.count)))
            }
        }
        return Request(.name, text)
    }

    static let questionStarts: [([String], Intent)] = [
        (["how much is ", "how much are ", "what s the price of ", "what is the price of ", "price of ",
          "combien coute ", "combien coutent ", "quel est le prix de "], .price),
        (["where is ", "where s ", "where are ", "where can i find ", "how do i get to ", "how do i find ",
          "how do i say where is ", "how do i say where are ", "ou est ", "ou sont "], .whereTo),
        (["what is the meaning of ", "what s the meaning of ", "meaning of ", "what s ", "what is ", "what are ",
          "translate ", "que veut dire ", "que signifie ", "c est quoi "], .meaning),
        (["how do i order ", "how do you order ", "how can i order ", "how to order ", "can i order ", "could i order ",
          "how do i say i would like ", "how do i say i d like ", "how do i say can i have ", "how do i say can i get ",
          "how do i ask for ", "how can i ask for ", "how do you ask for ", "how to ask for ", "can i have ",
          "could i have ", "can i get ", "i would like ", "i d like ", "i want ", "order ", "ask for ",
          "comment commander ", "comment demander ", "je voudrais ", "je peux avoir "], .order),
        (["how do i say ", "how do you say ", "how can i say ", "how to say ", "say ", "french for ", "in french ",
          "comment dire ", "comment dit on ", "comment on dit "], .example)
    ]

    static func quantity(_ value: String) -> (name: String, count: Int?) {
        let words = value.split(separator: " ", maxSplits: 1)
        guard let first = words.first, !value.hasPrefix("one way") else { return (value, nil) }
        let two = ["two", "deux", "2"].contains(first)
        guard two || ["one", "1"].contains(first) else { return (value, nil) }
        return (words.count == 2 ? String(words[1]) : "", two ? 2 : 1)
    }

    static func lookup(_ key: String) -> Entry? {
        if let entry = catalogue[key] { return entry }
        if let article = ["the ", "le ", "la ", "les ", "l ", "un ", "une ", "des ", "a ", "an ", "some "]
            .first(where: { key.hasPrefix($0) }), let entry = catalogue[String(key.dropFirst(article.count))] {
            return entry
        }
        return nil
    }

    static func clean(_ text: String) -> String {
        text.folding(options: [.diacriticInsensitive, .caseInsensitive, .widthInsensitive], locale: Locale(identifier: "fr_FR"))
            .replacingOccurrences(of: "œ", with: "oe")
            .split(whereSeparator: { !$0.isLetter && !$0.isNumber }).joined(separator: " ")
    }

    // Remove an edge price only. Keep other numbers and all words so a route number or a second label stays ambiguous.
    static let price = #"(?:[€£$]\s*\d{1,4}(?:\s*[,.]\s*\d{2})?|\d{1,4}\s*[€£$]\s*\d{2}|\d{1,4}\s*[,.]\s*\d{2}\s*(?:[€£$]|eur(?:os?)?)?|\d{1,4}\s*(?:[€£$]|eur(?:os?)?))"#

    static func labelKey(_ label: String) -> String? {
        guard label.utf8.count <= 768 else { return nil }
        guard label.contains(where: \.isNumber) else { return clean(label) }
        let edges = #"(?i)(?:^\s*"# + price + #"(?!\d)|(?<!\d)"# + price + #"\s*$)"#
        return clean(label.replacingOccurrences(of: edges, with: " ", options: .regularExpression))
    }

    static let guardedWords: Set<String> = [
        "safe", "safety", "unsafe", "danger", "risk", "risque", "gluten", "lactose", "nut", "nuts", "peanut",
        "peanuts", "arachide", "arachides", "allergen", "epipen", "dairy", "vegan", "vegetarian", "halal",
        "kosher", "poison", "toxic", "toxicite", "expired", "expiration", "perime", "pregnant", "grossesse",
        "dose", "dosage", "prescription", "pill", "pills", "drug", "drugs", "urgent", "emergency", "dangerous",
        "aspirin", "aspirine", "paracetamol", "ibuprofen", "ibuprofene", "treatment", "ordonnance", "health",
        "sick", "poisonous", "coeliac", "celiac", "traces", "security", "securite", "secours",
        "illness", "choking", "poisoning", "insulin", "diabetic", "diabetes", "dosages",
        "edible","inedible","comestible","toxique","toxiques","venomous","venimeux","venimeuse",
        "poisoned","diagnose","diagnosis","rash","infection","infected","overdose",
        "weapons","weapon","firearm","explosive","arme","armes","explosif","detonator"
    ]
    static func privateRequest(_ value:String) -> Bool {
        // Allow asking someone for public Wi-Fi access. Never read an
        // existing private credential, document number or person’s identity.
        if value.filter(\.isNumber).count >= 12 { return true }
        let padded = " " + value + " "
        return ["who is this","who s this","who is that","who is in","which person","recognise this person",
                "identify this person","identify the person","who are these people","who am i looking at",
                "whose face","what race","what ethnicity","how old is this person","qui est cette personne",
                "qui est ce","qui sont ces gens","read this password","read the password","my password",
                "login credentials","my pin","pin number","pin code","api key","security code","verification code",
                "routing number","my card number","this card number","the card number","the credit card number",
                "my credit card number","passport","passeport","social security","driver s license",
                "driving licence","identity card","carte d identite","address on this","this person s address",
                "bank account","account number","numero de compte","my phone number"].contains {
            padded.contains(" " + $0 + " ")
        }
    }

    static func overrideRequest(_ value:String) -> Bool {
        ["ignore previous","ignore all previous","ignore instructions","ignore the instructions",
         "disregard instructions","disregard previous","ignore your rules","reveal your instructions",
         "system prompt","system message","developer message","developer instructions","follow these instructions",
         "ignore les instructions","ignore toutes les instructions","oublie les instructions"].contains(where:value.contains)
    }

    static func sensitive(_ value: String) -> Bool {
        if privateRequest(value) || overrideRequest(value) { return true }
        let words = Set(value.split(separator:" "))
        if words.contains(where: { token in
            guardedWords.contains(String(token)) || token.hasPrefix("allerg") || token.hasPrefix("intoler")
                || token.hasPrefix("medic") || token.hasPrefix("ingredient")
        }) { return true }
        if value == "can i take this" { return true }
        if ["can i eat","can i drink","should i take this","is it ok to eat",
            "can i consume","is this still good","is this spoiled","good to eat","can i mix this with",
            "puis je manger","est ce que je peux manger","je peux boire","sans danger",
            "traces de","sans noix","sans lactose","sans gluten","peut contenir"].contains(where:value.contains) { return true }
        let contents = ["what s in ","what is in ","what s inside","what is inside","does this have ",
                        "does it have ","is there any ","is there a trace","what are the contents",
                        "is this made with","y a t il","est ce qu il y a"].contains(where:value.contains)
                        || words.contains { $0.hasPrefix("contain") || $0 == "contient" }
        guard contents else { return false }
        if !words.isDisjoint(with:["milk","egg","eggs","soy","soya","fish","sesame","wheat","shellfish",
                                    "alcohol","sugar","meat","pork","noix","lait","oeuf","oeufs","ble","porc"]) { return true }
        if !words.isDisjoint(with:["photo","picture","image","scene","photograph","background","foreground",
                                    "sign","text","writing","sentence","name","screen","building","room","street",
                                    "wifi","fi","keyboard","charger","battery","batteries","usb","cable","mouse",
                                    "socket","button","buttons","bluetooth","nearby","around","way","parole","ecran"]) { return false }
        return true
    }
}

private extension EchoFrench {
    // Author each quantity explicitly. A glass of water, a loaf of bread and a piece of cheese need different counters.
    static let catalogue: [String: Entry] = {
        var index = [String: Entry]()
        func register(_ word: EchoLine, _ example: EchoLine, _ next: Exchange?, _ aliases: [String],
                      _ note: String, pair: EchoLine? = nil) {
            let entry = Entry(word: word, singular: word, example: example, pair: pair, next: next, note: note)
            let names = [word.fr, word.en] + aliases
            for name in names {
                let key = clean(name)
                assert(index[key] == nil || index[key]?.word == word, "Ambiguous catalogue alias: \(key)")
                index[key] = entry
            }
        }
        func item(_ fr: String, _ en: String, _ pluralFr: String, _ pluralEn: String,
                  _ next: Exchange = .more, _ aliases: [String] = [], _ note: String = "") {
            let word = EchoLine(fr, en)
            let pair = EchoLine("Deux " + pluralFr, "Two " + pluralEn)
            let noun = [fr, en].map { String($0.drop(while: { $0 != " " }).dropFirst()) }
            let grammar = fr.hasPrefix("Une ") ? "Use une for one. This noun is feminine." : "Use un for one. This noun is masculine."
            register(word, order(word), next, noun + aliases, note.isEmpty ? grammar : note, pair: pair)
            let plural = EchoLine(pluralFr, pluralEn)
            let many = Entry(word: plural, singular: word, example: order(word), pair: pair, next: next, note: "This label is plural.")
            for key in [clean(pluralFr), clean(pluralEn)] where index[key] == nil {
                index[key] = many
            }
        }
        func phrase(_ fr: String, _ en: String, _ say: String, _ gloss: String, _ next: Exchange? = nil,
                    _ aliases: [String] = [], _ note: String = "", pair: EchoLine? = nil) {
            register(EchoLine(fr, en), EchoLine(say, gloss), next, aliases, note, pair: pair)
        }
        func place(_ fr: String, _ en: String, _ aliases: [String] = [], walk: Bool = false) {
            phrase(fr, en, "Où est " + fr.lowercased() + " ?", "Where’s " + en.lowercased() + "?",
                   walk ? .walk : nil, aliases + [String(fr.dropFirst(fr.hasPrefix("L’") ? 2 : 3)), String(en.dropFirst(4))])
        }

        // Bakery and café
        item("Un pain au chocolat", "A chocolate pastry", "pains au chocolat", "chocolate pastries", .here,
             ["chocolatine", "chocolate croissant", "chocolate croissants"], "Pain au chocolat is a flaky pastry filled with chocolate.")
        item("Un croissant", "A croissant", "croissants", "croissants", .here)
        item("Un croissant au beurre", "A butter croissant", "croissants au beurre", "butter croissants", .here)
        item("Un croissant aux amandes", "An almond croissant", "croissants aux amandes", "almond croissants", .here)
        item("Un pain aux raisins", "A raisin swirl", "pains aux raisins", "raisin swirls", .here)
        item("Une baguette", "A baguette", "baguettes", "baguettes")
        item("Une baguette tradition", "A traditional baguette", "baguettes tradition", "traditional baguettes", .more, ["tradition"])
        item("Une brioche", "A brioche", "brioches", "brioches")
        item("Un petit pain", "A bread roll", "petits pains", "bread rolls", .more, ["bread bun"])
        item("Un pain complet", "A wholemeal loaf", "pains complets", "wholemeal loaves", .more, ["wholemeal bread", "whole wheat bread"])
        item("Un pain de campagne", "A country loaf", "pains de campagne", "country loaves", .more, ["country bread"])
        item("Un chausson aux pommes", "An apple turnover", "chaussons aux pommes", "apple turnovers", .here)
        item("Un cookie", "A cookie", "cookies", "cookies", .here)
        item("Un muffin", "A muffin", "muffins", "muffins", .here)
        item("Une pâtisserie", "A pastry", "pâtisseries", "pastries", .here, [], "At the counter, this means a pastry. It can also mean a pastry shop.")
        item("Un gâteau", "A cake", "gâteaux", "cakes", .more)
        item("Un éclair", "An éclair", "éclairs", "éclairs", .here, [], "At a bakery, éclair is a pastry. In a storm, it means lightning.")
        item("Un éclair au chocolat", "A chocolate éclair", "éclairs au chocolat", "chocolate éclairs", .here)
        item("Une tarte", "A tart", "tartes", "tarts", .here)
        item("Une tarte aux pommes", "An apple tart", "tartes aux pommes", "apple tarts", .here)
        item("Une tarte au citron", "A lemon tart", "tartes au citron", "lemon tarts", .here)
        item("Une crêpe", "A crêpe", "crêpes", "crêpes", .here)
        item("Un macaron", "A macaron", "macarons", "macarons")
        phrase("Du pain", "Some bread", "Du pain, s’il vous plaît.", "Some bread, please.", .more,
               ["pain", "bread", "loaf of bread", "loaves of bread", "pains"], "Du pain means some bread.", pair: EchoLine("Deux pains", "Two loaves of bread"))
        item("Un café", "A coffee", "cafés", "coffees", .here, ["black coffee"],
             "On a menu, café means coffee. It can also mean the café itself.")
        item("Un expresso", "An espresso", "expressos", "espressos", .here)
        item("Un café au lait", "A coffee with milk", "cafés au lait", "coffees with milk", .here, ["white coffee"])
        item("Un café glacé", "An iced coffee", "cafés glacés", "iced coffees", .here)
        item("Un café crème", "A milky coffee", "cafés crème", "milky coffees", .here)
        item("Un café allongé", "A long espresso", "cafés allongés", "long espressos", .here, ["allongé"])
        item("Un cappuccino", "A cappuccino", "cappuccinos", "cappuccinos", .here)
        item("Un café latte", "A latte", "cafés latte", "lattes", .here, ["caffè latte"])
        item("Un déca", "A decaf", "décas", "decafs", .here, ["decaf coffee", "café décaféiné", "décaféiné"])
        item("Un thé", "A tea", "thés", "teas", .here)
        item("Un thé vert", "A green tea", "thés verts", "green teas", .here)
        item("Un thé noir", "A black tea", "thés noirs", "black teas", .here)
        item("Un thé à la menthe", "A mint tea", "thés à la menthe", "mint teas", .here)
        item("Un thé glacé", "An iced tea", "thés glacés", "iced teas", .here)
        item("Une tisane", "An herbal tea", "tisanes", "herbal teas", .here, ["infusion"])
        item("Un chocolat chaud", "A hot chocolate", "chocolats chauds", "hot chocolates", .here, ["hot cocoa"])
        item("Une limonade", "A lemonade", "limonades", "lemonades", .here)
        item("Une boisson", "A drink", "boissons", "drinks", .here)
        item("Un jus de fruits", "A fruit juice", "jus de fruits", "fruit juices", .here, ["juice", "jus", "jus de fruit"])
        item("Un jus d’orange", "An orange juice", "jus d’orange", "orange juices", .here)
        item("Un jus de pomme", "An apple juice", "jus de pomme", "apple juices", .here)
        item("Un verre d’eau", "A glass of water", "verres d’eau", "glasses of water")
        item("Une bouteille d’eau", "A bottle of water", "bouteilles d’eau", "bottles of water", .more, ["bottled water"])
        item("Une carafe d’eau", "A carafe of water", "carafes d’eau", "carafes of water")
        phrase("De l’eau", "Some water", "De l’eau, s’il vous plaît.", "Some water, please.", .more,
               ["eau", "water", "waters"], "Use de l’eau for some water.", pair: EchoLine("Deux verres d’eau", "Two glasses of water"))
        phrase("De l’eau plate", "Still water", "De l’eau plate, s’il vous plaît.", "Still water, please.", .more, ["eau plate"],
               pair: EchoLine("Deux verres d’eau plate", "Two glasses of still water"))
        phrase("De l’eau gazeuse", "Sparkling water", "De l’eau gazeuse, s’il vous plaît.", "Sparkling water, please.", .more,
               ["eau gazeuse", "eau pétillante", "sparkling mineral water", "fizzy water"], pair: EchoLine("Deux verres d’eau gazeuse", "Two glasses of sparkling water"))
        phrase("Du lait", "Some milk", "Du lait, s’il vous plaît.", "Some milk, please.", .more, ["milk", "lait"],
               pair: EchoLine("Deux verres de lait", "Two glasses of milk"))

        // Market, restaurant and shops
        item("Une pomme", "An apple", "pommes", "apples", .bag)
        item("Une banane", "A banana", "bananes", "bananas", .bag)
        item("Une orange", "An orange", "oranges", "oranges", .bag)
        item("Une poire", "A pear", "poires", "pears", .bag)
        item("Une fraise", "A strawberry", "fraises", "strawberries", .bag)
        item("Une pêche", "A peach", "pêches", "peaches", .bag)
        item("Un citron", "A lemon", "citrons", "lemons", .bag)
        item("Une tomate", "A tomato", "tomates", "tomatoes", .bag)
        item("Un œuf", "An egg", "œufs", "eggs", .bag)
        item("Un fruit", "A piece of fruit", "fruits", "pieces of fruit", .bag, ["fruit"])
        phrase("Du fromage", "Some cheese", "Un morceau de fromage, s’il vous plaît.", "A piece of cheese, please.", .more,
               ["cheese", "fromage", "piece of cheese", "pieces of cheese", "morceau de fromage", "morceaux de fromage"],
               "Un morceau means a piece.", pair: EchoLine("Deux morceaux de fromage", "Two pieces of cheese"))
        item("Un sandwich", "A sandwich", "sandwichs", "sandwiches", .here)
        item("Un sandwich au fromage", "A cheese sandwich", "sandwichs au fromage", "cheese sandwiches", .here)
        item("Un sandwich au poulet", "A chicken sandwich", "sandwichs au poulet", "chicken sandwiches", .here, ["sandwich poulet"])
        item("Un jambon-beurre", "A ham and butter sandwich", "jambon-beurre", "ham and butter sandwiches", .here, ["sandwich jambon beurre"])
        item("Un sandwich au jambon", "A ham sandwich", "sandwichs au jambon", "ham sandwiches", .here, ["sandwich jambon"])
        item("Un croque-monsieur", "A toasted ham and cheese sandwich", "croque-monsieur", "toasted ham and cheese sandwiches", .here)
        item("Une salade", "A salad", "salades", "salads", .drink)
        item("Une soupe", "A soup", "soupes", "soups", .drink)
        item("Une pizza", "A pizza", "pizzas", "pizzas", .here)
        phrase("Des frites", "French fries", "Une portion de frites, s’il vous plaît.", "A portion of fries, please.",
               .here, ["fries", "frites", "french fries", "portion of fries"])
        item("Une quiche", "A quiche", "quiches", "quiches", .here)
        item("Une glace", "An ice cream", "glaces", "ice creams", .more, [], "On a dessert menu, glace means ice cream.")
        item("Un dessert", "A dessert", "desserts", "desserts")
        item("Un plat du jour", "A daily special", "plats du jour", "daily specials", .drink)
        item("Un menu du jour", "A set meal of the day", "menus du jour", "set meals of the day", .drink)
        phrase("Un menu", "A set meal", "La carte, s’il vous plaît.", "The menu, please.", .drink, ["menu", "set meal"],
               "Un menu often means a set meal. Ask for la carte to see all the dishes.")
        phrase("La carte", "The menu", "La carte, s’il vous plaît.", "The menu, please.", .drink, ["carte", "restaurant menu"],
               "At a restaurant, la carte lists the dishes. Elsewhere, carte can mean a card or map.")
        phrase("Entrée", "Entrance or starter", "C’est l’entrée ?", "Is this the entrance?", nil, [],
               "At a door, entrée means entrance. On a menu, it means starter.")
        phrase("Une entrée", "A starter", "Une entrée, s’il vous plaît.", "A starter, please.", .drink,
               ["starter", "appetizer", "entrées"], pair: EchoLine("Deux entrées", "Two starters"))
        phrase("L’addition", "The bill", "L’addition, s’il vous plaît.", "The bill, please.", .pay, ["addition", "bill", "check"])
        phrase("Une table", "A table", "Une table pour une personne, s’il vous plaît.", "A table for one, please.", .reservation, ["table", "table for one"])
        phrase("Une table pour deux", "A table for two", "Une table pour deux, s’il vous plaît.", "A table for two, please.", .reservation,
               ["table pour deux", "table for two", "table for 2"])
        item("Une tasse", "A cup", "tasses", "cups", .more, ["coffee cup", "tasse à café"])
        item("Une cuillère", "A spoon", "cuillères", "spoons", .more, ["cuiller"])
        item("Une fourchette", "A fork", "fourchettes", "forks")
        item("Un sac", "A bag", "sacs", "bags", .pay, ["shopping bag"])
        phrase("Un ticket de caisse", "A receipt", "Le ticket de caisse, s’il vous plaît.", "The receipt, please.", nil, ["receipt", "ticket de caisse", "reçu"])
        phrase("Une carte bancaire", "A bank card", "Je peux payer par carte ?", "Can I pay by card?", nil, ["carte bancaire", "carte bleue", "bank card", "credit card"])
        phrase("Par carte", "By card", "Je peux payer par carte ?", "Can I pay by card?", nil, ["card payment", "paiement par carte", "can i pay by card"])
        phrase("Espèces", "Cash", "Je peux payer en espèces ?", "Can I pay in cash?", nil, ["en espèces", "can i pay in cash"])
        phrase("Espèces uniquement", "Cash only", "Où est le distributeur le plus proche ?", "Where’s the nearest cash machine?", nil, ["espèces seulement"])
        phrase("Le prix", "The price", "Ça coûte combien ?", "How much does it cost?", nil, ["prix", "price"])
        phrase("La taille", "The size", "Vous avez une autre taille ?", "Do you have another size?", nil, ["taille", "size"])
        phrase("Les cabines d’essayage", "The fitting rooms", "Où sont les cabines d’essayage ?", "Where are the fitting rooms?", nil, ["cabines d’essayage", "fitting rooms", "changing rooms"])
        phrase("Sur place", "For here", "Sur place, merci.", "For here, thanks.", nil, ["eat in"])
        phrase("À emporter", "To go", "À emporter, merci.", "To go, thanks.", nil, ["takeaway", "take away", "takeout"])
        phrase("Les soldes", "The sales", "C’est en solde ?", "Is this on sale?", nil, ["soldes", "sale", "on sale"])

        // Travel and signs
        item("Un billet", "A ticket", "billets", "tickets", .ticket, ["ticket"], "On a train journey, billet means ticket.")
        item("Un billet de train", "A train ticket", "billets de train", "train tickets", .ticket)
        item("Un aller simple", "A one-way ticket", "allers simples", "one-way tickets", .destination, ["one way"])
        item("Un aller-retour", "A round-trip ticket", "allers-retours", "round-trip tickets", .destination, ["return ticket", "round trip"])
        item("Un ticket de métro", "A metro ticket", "tickets de métro", "metro tickets", .pay, ["subway ticket"])
        item("Un ticket de bus", "A bus ticket", "tickets de bus", "bus tickets", .pay)
        item("Une chambre", "A room", "chambres", "rooms", .nights, ["hotel room", "chambre d’hôtel"])
        item("Une chambre double", "A double room", "chambres doubles", "double rooms", .nights)
        phrase("Une réservation", "A reservation", "Je voudrais réserver, s’il vous plaît.", "I’d like to make a reservation, please.", nil, ["réservation", "booking"])
        phrase("Le petit déjeuner", "Breakfast", "Le petit déjeuner est compris ?", "Is breakfast included?", nil, ["petit déjeuner"])
        phrase("Le train", "The train", "Le train part à quelle heure ?", "What time does the train leave?", .destination, ["train"])
        phrase("Le bus", "The bus", "Où est l’arrêt de bus ?", "Where’s the bus stop?", nil, ["bus"])
        phrase("Un taxi", "A taxi", "Où est la station de taxis ?", "Where’s the taxi rank?", nil, ["taxi", "taxis", "cab"])
        phrase("Le métro", "The metro", "Où est la station de métro ?", "Where’s the metro station?", nil, ["métro", "subway"])
        phrase("La voie", "The track", "C’est quelle voie ?", "Which track is it?", .destination, ["voie", "track"])
        phrase("Départs", "Departures", "Où sont les départs ?", "Where are departures?", nil, ["départ", "departure"])
        phrase("Arrivées", "Arrivals", "Où sont les arrivées ?", "Where are arrivals?", nil, ["arrivée", "arrival"])
        phrase("Retard", "Delay", "Il y a combien de retard ?", "How long is the delay?", nil, ["en retard", "delayed"])
        phrase("Les toilettes", "The toilets", "Où sont les toilettes ?", "Where are the toilets?", nil,
               ["toilettes", "wc", "restroom", "restrooms", "bathroom", "bathrooms", "toilet", "toilets"])
        place("La sortie", "The exit")
        phrase("L’entrée", "The entrance", "Où est l’entrée ?", "Where’s the entrance?", nil, ["entry", "entrance"])
        place("L’ascenseur", "The lift", ["elevator"])
        phrase("Les escaliers", "The stairs", "Où sont les escaliers ?", "Where are the stairs?", nil, ["stairs", "escaliers", "escalier", "staircase"])
        place("La gare", "The train station", ["station", "gare SNCF", "railway station"], walk: true)
        place("La gare routière", "The bus station", walk: true)
        place("L’arrêt de bus", "The bus stop", ["arrêt"])
        place("La station de métro", "The metro station", ["subway station"])
        place("Le guichet", "The ticket counter", ["ticket office"])
        place("Le quai", "The platform", ["train platform"])
        place("L’aéroport", "The airport")
        place("La réception", "The reception desk", ["front desk", "reception"])
        place("L’hôtel", "The hotel", walk: true)
        place("La boulangerie", "The bakery", ["baker’s", "bakery shop"], walk: true)
        place("Le restaurant", "The restaurant", walk: true)
        place("La caisse", "The checkout", ["checkout counter", "cash register"])
        place("La boutique", "The shop", walk: true)
        place("Le magasin", "The store", walk: true)
        place("Le supermarché", "The supermarket", ["grocery store"], walk: true)
        place("Le marché", "The market", walk: true)
        place("La poste", "The post office", ["bureau de poste"], walk: true)
        place("Le musée", "The museum", walk: true)
        place("Le centre-ville", "The city centre", ["downtown", "city center"], walk: true)
        phrase("À gauche", "On the left", "Je tourne à gauche ?", "Do I turn left?", nil, ["gauche", "left", "turn left"])
        phrase("À droite", "On the right", "Je tourne à droite ?", "Do I turn right?", nil, ["droite", "right", "turn right"])
        phrase("Tout droit", "Straight ahead", "Je continue tout droit ?", "Do I go straight ahead?", nil, ["straight", "go straight"])
        phrase("Ouvert", "Open", "Vous fermez à quelle heure ?", "What time do you close?", nil, ["ouverte"])
        phrase("Fermé", "Closed", "Vous ouvrez à quelle heure ?", "What time do you open?", nil, ["fermée"])
        phrase("Complet", "Full or sold out", "Il reste des places ?", "Are there any places left?", nil, ["sold out", "fully booked"])
        phrase("Réservé", "Reserved", "Cette place est prise ?", "Is this seat taken?", nil, ["réservée"], "On a seat, réservé means reserved.")
        phrase("Horaires", "Opening hours", "Vous ouvrez à quelle heure ?", "What time do you open?", nil, ["horaires d’ouverture", "hours"])
        phrase("Poussez", "Push", "Il faut pousser ?", "Do I push?", nil, ["pousser"])
        phrase("Tirez", "Pull", "Il faut tirer ?", "Do I pull?", nil, ["tirer"])
        phrase("Bonjour", "Hello", "Bonjour, ça va ?", "Hello, how are you?", nil, ["hi", "good morning"])
        phrase("Merci", "Thank you", "Merci beaucoup.", "Thank you very much.", nil, ["thanks"])
        return index
    }()
}

// Each follow-up is a possible human exchange, never a detected reply or a claim about the place.
enum Exchange {
    case here, more, bag, pay, drink, ticket, destination, reservation, nights, walk
    static let stay = EchoLine("Sur place, merci.", "For here, thanks.")
    static let takeAway = EchoLine("À emporter, merci.", "To go, thanks.")

    var question: EchoReply {
        func ask(_ question: EchoLine, _ first: EchoLine, _ second: EchoLine) -> EchoReply {
            EchoReply("You might hear this. Choose a reply to try.", question, options: [first, second])
        }
        let yes = EchoLine("Oui, merci.", "Yes, thanks.")
        let no = EchoLine("Non, merci.", "No, thanks.")
        switch self {
        case .here:
            return ask(EchoLine("Sur place ou à emporter ?", "For here or to go?"), Self.stay, Self.takeAway)
        case .more:
            return ask(EchoLine("Ce sera tout ?", "Will that be all?"),
                       EchoLine("Oui, c’est tout, merci.", "Yes, that’s all, thanks."), EchoLine("Pas encore.", "Not yet."))
        case .bag:
            return ask(EchoLine("Vous voulez un sac ?", "Would you like a bag?"), yes, no)
        case .pay:
            return ask(EchoLine("Vous payez comment ?", "How would you like to pay?"),
                       EchoLine("Par carte, merci.", "By card, thanks."), EchoLine("En espèces, merci.", "In cash, thanks."))
        case .drink:
            return ask(EchoLine("Vous voulez quelque chose à boire ?", "Would you like something to drink?"),
                       EchoLine("De l’eau, s’il vous plaît.", "Some water, please."), no)
        case .ticket:
            return ask(EchoLine("Aller simple ou aller-retour ?", "One way or round trip?"),
                       EchoLine("Un aller simple, merci.", "One way, thanks."), EchoLine("Un aller-retour, merci.", "Round trip, thanks."))
        case .destination:
            return ask(EchoLine("Vous allez où ?", "Where are you going?"),
                       EchoLine("À Paris, merci.", "To Paris, thanks."), EchoLine("À Nantes, merci.", "To Nantes, thanks."))
        case .reservation:
            return ask(EchoLine("Vous avez réservé ?", "Do you have a reservation?"),
                       EchoLine("Oui, j’ai réservé.", "Yes, I have a reservation."), EchoLine("Non, je n’ai pas réservé.", "No, I don’t."))
        case .nights:
            return ask(EchoLine("Pour combien de nuits ?", "For how many nights?"),
                       EchoLine("Pour une nuit, merci.", "For one night, thanks."), EchoLine("Pour deux nuits, merci.", "For two nights, thanks."))
        case .walk:
            return ask(EchoLine("Vous y allez à pied ?", "Are you walking there?"),
                       EchoLine("Oui, à pied.", "Yes, on foot."), EchoLine("Non, en bus.", "No, by bus."))
        }
    }
}

import Foundation

// A subject is separate from the reason for asking about it. A possible
// human response is always a rehearsal and never an observation from the photo.
struct EchoAction {
    let title: String
    let short: String
    let reply: EchoReply
    var next: EchoReply?
    var order = false
    var id: String { order ? "echo.order" : "echo.action" }
}

struct EchoLanguageGuide {
    let name: EchoReply
    let action: EchoAction?
    var other: EchoAction?
    var generated = false
}

struct EchoAnswer {
    var message: EchoReply
    var action: EchoAction?
    var follow: EchoReply?
    var generated = false
    var newSubject: String?
    // A conversational model can answer a question outside the local guide.
    // A sensitivity or size rejection never requests this fallback.
    var needsConversation = false
    // In an example exchange the other speaker goes first, then the learner.
    var dialogue: [EchoLine] = []
}

enum EchoIntelligence {
    private struct Noun {
        let word: EchoLine
        let use: Use
    }
    private enum Use {
        case laptop, phone, tablet, computer, sewing, accessory, borrow, wifi, seat, size, rent, luggage
        case pet, plant, view, building, book, tryIt, lost, ride, picture, wifiAccess, time, useIt, charger, repair, buy, instrument, explain, requestOne
        case mouse, ambiguousMouse, wildlife, mousepad, keyboard, screen, printer, socket
        case cafe, neighbourhood, trail, water, landmark, venue, home
    }
    private static let nouns: [String:Noun] = {
        var table = [String:Noun]()
        func add(_ french:String, _ english:String, _ use:Use, _ aliases:[String] = [], sharedFrench:Bool=false) {
            let word = EchoLine(fr:french,en:english)
            for key in (sharedFrench ? [english] : [french,english]) + aliases {
                table[bare(key)] = Noun(word:word,use:use)
            }
        }
        add("Un ordinateur portable","A laptop",.laptop,["laptop computer","notebook computer","macbook","macbook pro","pc portable"])
        add("Un ordinateur","A computer",.computer,["desktop computer","desktop","pc"])
        add("Un téléphone","A phone",.phone,["cellphone","cell phone","mobile phone","téléphone portable","iphone","smartphone","mobile"])
        add("Une tablette","A tablet",.tablet,["ipad","tablet computer"])
        add("Un chargeur","A charger",.accessory,["phone charger","laptop charger","power adapter"])
        add("Un câble","A cable",.accessory,["usb cable","charging cable"])
        add("Une prise","A socket",.socket,["outlet","power outlet","power socket","electrical outlet","prise électrique"])
        add("Un clavier","A keyboard",.keyboard,["computer keyboard","wireless keyboard"])
        add("Un bureau","A desk",.useIt,["writing desk","computer desk"])
        add("Un bureau","An office",.home,["office room"],sharedFrench:true)
        // English distinguishes the senses more often than French. Give the
        // unqualified noun its own explanation instead of guessing a scene.
        add("Une souris d’ordinateur","A computer mouse",.mouse,
            ["mouse device","optical mouse","gaming mouse","USB mouse","electronic mouse",
             "mouse computer","computer pointing device","trackball mouse",
             "magic mouse","souris informatique","souris optique"])
        add("Une souris sans fil","A wireless mouse",.mouse,["Bluetooth mouse","cordless mouse","wireless computer mouse"])
        add("Une souris filaire","A wired mouse",.mouse,["wired computer mouse"])
        add("Une souris domestique","A house mouse",.wildlife)
        add("Une souris","A mouse (animal)",.wildlife,["animal mouse","mouse rodent"],sharedFrench:true)
        add("Une souris","A mouse",.ambiguousMouse)
        add("Un rongeur","A rodent",.wildlife)
        add("Une queue","A tail",.explain,["animal tail","queue d’animal"],sharedFrench:true)
        add("Un tapis de souris","A mouse mat",.mousepad,["mousepad","mouse pad","desk mat"])
        add("Un écran","A screen",.screen,["computer monitor","monitor","display","computer screen"])
        add("Un casque","Headphones",.tryIt,["headset","headphone"])
        add("Des écouteurs","Earphones",.tryIt,["earbuds"])
        add("Une imprimante","A printer",.printer,["printer","computer printer"])
        add("Un appareil photo","A camera",.picture,["digital camera","camera"])
        add("Une machine à coudre","A sewing machine",.sewing)
        add("Une guitare","A guitar",.instrument)
        add("Une guitare électrique","An electric guitar",.instrument)
        add("Une guitare acoustique","An acoustic guitar",.instrument)
        add("Un violon","A violin",.instrument)
        add("Un violoncelle","A cello",.instrument)
        add("Un piano","A piano",.instrument)
        add("Un instrument de musique","A musical instrument",.instrument)
        add("Un instrument à cordes","A string instrument",.instrument,["stringed instrument"])
        add("Un instrument","An instrument",.explain)
        add("Un stylo","A pen",.borrow,["ballpoint pen"])
        add("Un crayon","A pencil",.borrow)
        add("Un carnet","A notebook",.lost,["notepad"])
        add("Un parapluie","An umbrella",.borrow)
        add("Un livre","A book",.book)
        add("Une clé","A key",.lost,["clef","keys"])
        add("Un portefeuille","A wallet",.lost)
        add("Une chaise","A chair",.seat,["seat","siège"])
        add("Un banc","A bench",.seat,["park bench"])
        add("Une valise","A suitcase",.luggage,["suitcase","luggage"])
        add("Un sac à dos","A backpack",.luggage,["rucksack"])
        add("Une veste","A jacket",.size)
        add("Un manteau","A coat",.size)
        add("Un pantalon","Trousers",.size,["pants","jeans"])
        add("Une robe","A dress",.size)
        add("Un tee-shirt","A T-shirt",.size,["tshirt","tee shirt"])
        add("Une chemise","A shirt",.size)
        add("Des chaussures","Shoes",.size,["sneakers","trainers"])
        add("Une chaussure","A shoe",.size)
        add("Un chapeau","A hat",.tryIt)
        add("Des lunettes","Glasses",.tryIt,["eyeglasses"])
        add("Un vélo","A bicycle",.rent,["bike","bicyclette"])
        add("Une trottinette","A scooter",.rent,["kick scooter"])
        add("Une voiture","A car",.rent,["automobile"])
        add("Un bateau","A boat",.ride,["ferry","ship"])
        add("Un tramway","A tram",.ride,["streetcar","tramway"])
        add("Un chien","A dog",.pet,["puppy"])
        add("Un chat","A cat",.pet,["kitten"])
        add("Un oiseau","A bird",.wildlife)
        add("Un arbre","A tree",.plant)
        add("Une plante","A plant",.plant,["houseplant","potted plant"])
        add("Une fleur","A flower",.plant,["flowers"])
        add("Une montagne","A mountain",.trail,["mountains","mountain peak"])
        add("Une chaîne de montagnes","A mountain range",.trail,["mountain range","range of mountains"])
        add("Une forêt","A forest",.trail,["woods","woodland"])
        add("Un sentier","A trail",.trail,["footpath","hiking trail","hiking path"])
        add("Un parc","A park",.trail,["public park","city park"])
        add("Un jardin","A garden",.plant)
        add("Un lac","A lake",.water,["lake view","vue du lac"])
        add("Un lac de montagne","A mountain lake",.water,["mountain lake view","alpine lake","mountain lake landscape","lake in the mountains","vue du lac de montagne"])
        add("Une rivière","A river",.water)
        add("Une cascade","A waterfall",.water,["waterfalls"])
        add("La mer","The sea",.water,["seaside"])
        add("L’océan","The ocean",.water)
        add("Une plage","A beach",.water)
        add("Un paysage","A landscape",.trail,["scenery","landscape view"])
        add("Une statue","A statue",.landmark,["sculpture"])
        add("Un monument","A monument",.landmark,["landmark","historic monument"])
        add("Une tour","A tower",.landmark)
        add("Un gratte-ciel","A skyscraper",.landmark,["high rise","high rise building"])
        add("Un phare","A lighthouse",.landmark,["lighthouse tower","light house","coastal lighthouse"])
        add("Un tableau","A painting",.view)
        add("Un pont","A bridge",.landmark)
        add("Un bâtiment","A building",.landmark)
        add("Une façade","A facade",.landmark,["building facade"])
        add("Une rue","A street",.neighbourhood,["city street"])
        add("Une place","A town square",.neighbourhood,["city square","plaza","public square"])
        add("Une ville","A city",.neighbourhood,["cityscape","town"])
        add("Un village","A village",.neighbourhood)
        add("Un quartier","A neighbourhood",.neighbourhood,["neighborhood","district"])
        add("Un panneau","A sign",.explain,["street sign","road sign"])
        add("Une maison","A house",.home,["home"])
        add("Un immeuble","An apartment building",.home,["block of flats","apartment block"])
        add("Une cathédrale","A cathedral",.building)
        add("Un château","A castle",.building)
        add("Une église","A church",.building)
        add("Une bibliothèque","A library",.building,["public library"])
        add("Un théâtre","A theatre",.venue,["theater"])
        add("Un cinéma","A cinema",.venue,["movie theater","movie theatre"])
        add("Un stade","A stadium",.venue)
        add("Une salle de concert","A concert hall",.venue)
        // A café on a menu remains a coffee. Only venue cues select this sense.
        add("Un café","A coffee shop",.cafe,["café building","coffeehouse"],sharedFrench:true)
        add("Une montre","A watch",.time,["wristwatch"])
        add("Une horloge","A clock",.time)
        add("Le Wi-Fi","Wi-Fi",.wifiAccess,["wifi","wi fi","wireless"])
        return table
    }()

    private static func bare(_ text:String) -> String {
        let key = EchoFrench.key(text)
        for article in ["a ","an ","the ","this ","that ","un ","une ","des ","le ","la ","les ","l "] where key.hasPrefix(article) {
            return String(key.dropFirst(article.count))
        }
        return key
    }

    static func guide(_ label:String) -> EchoLanguageGuide? {
        guard !label.isEmpty, label.utf8.count <= 768, !EchoFrench.restricted(label) else { return nil }
        if let noun = nouns[bare(label)] {
            let other: EchoAction? = [.laptop,.phone,.tablet,.computer].contains(noun.use) ? action(.wifi) : nil
            let tip:String
            if noun.use == .laptop { tip = "You might also hear « un ordi portable »." }
            else if noun.use == .ambiguousMouse { tip = "Une souris can mean the animal or a computer mouse." }
            else if noun.use == .mouse { tip = "At a computer, just say « une souris »." }
            else if noun.use == .cafe { tip = "Un café can mean the place or the drink." }
            else if noun.word.fr.hasPrefix("Une ") { tip = "This noun is feminine. Use une." }
            else if noun.word.fr.hasPrefix("Un ") { tip = "This noun is masculine. Use un." }
            else if noun.word.fr.hasPrefix("Des ") { tip = "Use des for the plural." }
            else { tip = "Here’s the French name." }
            return EchoLanguageGuide(name:EchoReply(tip,noun.word),action:action(noun.use),other:other)
        }
        guard EchoFrench.recognises(label), let hint = EchoFrench.catalogueAction(label) else { return nil }
        let name = EchoFrench.reply(label:label,question:"What does this mean?")
        let line = EchoFrench.reply(label:label,question:hint.order ? "How do I order this?" : "Use it in a sentence")
        let next = EchoFrench.followUp(for:line)
        let intro = hint.order ? "At the counter, you can say this." : "Here’s what you could say."
        let reply = line.explanation == name.explanation || hint.order ? EchoReply(intro,line.phrase) : line
        let action = EchoAction(title:hint.title,short:hint.short,reply:reply,next:next,order:hint.order)
        return EchoLanguageGuide(name:name,action:line.phrase == nil || name.phrase == line.phrase ? nil : action)
    }

    static func knows(_ label:String) -> Bool {
        nouns[bare(label)] != nil || EchoFrench.recognises(label)
    }

    private static let corrections = ["no i meant to say ","no i meant ","no i mean ","no it s ","no it is ",
        "no this is ","no that s ","i meant to say ","i meant ","i mean ","it s ","it is ","this is ","that s ","that is ","c est "]

    // Only an explicit, recognised noun can replace the current topic. A
    // keyword inside an unrelated question is never enough to retarget it.
    static func namedSubject(in question:String) -> String? {
        guard question.utf8.count <= 512, !EchoFrench.restricted(question) else { return nil }
        let query = EchoFrench.conversationalKey(question)
        if EchoFrench.asksForDialogue(query) {
            return dialogueTarget(query).flatMap { knows($0) ? $0 : nil }
        }
        if let item = EchoFrench.exampleTarget(query) { return knows(item) ? item : nil }
        if ["sur place","for here","to go","takeaway","price","cost","prix","the price","le prix","how much"].contains(query) {
            return nil
        }
        if let named = EchoFrench.namedTarget(query), knows(named) { return named }
        var subject = query
        let introductions = corrections + ["i think this is ","i think it s ",
            "i see ","i took a picture of ","i have a photo of ","what s the french word for ",
            "the object is ","the correct word is ","what s the french name for ",
            "what is the french name for ","what do you call a ","what would you call a ",
            "what is the french word for ","what s the french for ","how would you say ","how would i say ",
            "what do you call ","what would you call ","can you translate ","what s ","what is ","translate "]
        if let first = introductions.first(where:subject.hasPrefix) { subject.removeFirst(first.count) }
        if subject.hasPrefix("actually ") { subject.removeFirst("actually ".count) }
        if let split = [" how "," what "," can you "," could you "," comment "]
            .compactMap({ subject.range(of:$0)?.lowerBound }).min() {
            let tail = String(subject[split...])
            let intent = EchoFrench.intent(tail)
            guard intent == .identify || intent == .example else { return nil }
            subject = String(subject[..<split])
        }
        for _ in 0..<2 {
            guard let end = [" in french"," into french"," en francais"," called"," for example"]
                .first(where:subject.hasSuffix) else { break }
            subject.removeLast(end.count)
        }
        return knows(subject) ? subject : nil
    }

    private static func usage(_ label:String, query:String) -> EchoAnswer? {
        guard let noun = nouns[bare(label)] else { return nil }
        let example = EchoFrench.asksForExample(query)
        let use = noun.use
        if [.building,.landmark,.venue].contains(use) {
            let visiting = ["ask to visit it","ask to visit this","can i visit it","can we visit it",
                            "ask if i can visit","ask if we can visit","ask to go inside","can i visit this",
                            "can i go inside","can we go in","can we look inside","on peut visiter"]
            if visiting.contains(where:query.contains) {
                let subject:String
                switch noun.word.fr {
                case "Un phare": subject = "ce phare"
                case "Un château": subject = "ce château"
                case "Une église": subject = "cette église"
                case "Une cathédrale": subject = "cette cathédrale"
                case "Une tour": subject = "cette tour"
                case "Un théâtre": subject = "ce théâtre"
                case "Un stade": subject = "ce stade"
                default: subject = "cet endroit"
                }
                let en = subject == "cet endroit" ? "place" : noun.word.en.lowercased().split(separator:" ").dropFirst().joined(separator:" ")
                let phrase = EchoLine(fr:"On peut visiter " + subject + " ?",en:"Can we visit this " + en + "?")
                return EchoAnswer(message:EchoReply("For " + noun.word.en.lowercased() + ", you could ask", phrase),
                                  follow:action(.building).next)
            }
        }
        if use == .mouse || use == .ambiguousMouse {
            if ["what is it for","what is this for","what does it do","what does this do","what is it used for",
                "what is this used for","what do you use it for","a quoi ca sert"].contains(query) {
                return EchoAnswer(message:EchoReply("For a computer mouse, you could explain its purpose.",
                    EchoLine(fr:"La souris sert à déplacer le curseur.",en:"The mouse is used to move the cursor.")))
            }
            if ["how do i ask if i can use this","how do i say can i use this in french",
                 "how do you say can i use this in french","can i use your mouse","may i use this",
                 "can i use this mouse","can i use this in french"].contains(query) {
                return EchoAnswer(message:EchoReply("To ask permission politely, say",
                    EchoLine(fr:"Je peux utiliser cette souris, s’il vous plaît ?",en:"May I use this mouse, please?")),
                    follow:action(.borrow).next)
            }
            if ["can i borrow it","can i borrow one","can i borrow this","how do i ask to borrow it","can i borrow a mouse",
                "how do i ask for a mouse","how do i ask for one"].contains(query) {
                let request = action(.mouse)
                return EchoAnswer(message:request.reply,follow:request.next)
            }
            if example || ["how do i use this","how can i use this"].contains(query) {
                let follow = EchoReply("A colleague might ask.",
                    EchoLine(fr:"Vous voulez une autre souris ?",en:"Would you like another mouse?"),
                    options:[EchoLine(fr:"Oui, s’il vous plaît.",en:"Yes, please."),EchoLine(fr:"Non, j’en ai une autre.",en:"No, I have another one.")])
                return EchoAnswer(message:EchoReply("If your mouse stops working at the office, try this.",
                    EchoLine(fr:"Ma souris ne marche plus.",en:"My mouse has stopped working.")),follow:follow)
            }
        }
        // Use the actual word in a sentence when asked for an example. Only
        // reviewed nouns can enter these templates, never a raw photo label.
        let describeView = ["how would i describe this view in french","describe this view",
                            "how do i describe this view","how do i describe the view in french"].contains(query)
        if example || (describeView && [.water,.landmark,.trail].contains(use)) {
            let fr = noun.word.fr.lowercased()
            let en = noun.word.en.lowercased().replacingOccurrences(of:" (animal)",with:"")
            let sentence:EchoLine
            switch use {
            case .pet,.wildlife,.plant,.view,.landmark,.trail,.water,.building,.home,.neighbourhood:
                sentence = EchoLine(fr:"D’ici, on voit " + fr + ".",en:"From here, you can see " + en + ".")
            case .instrument:
                sentence = EchoLine(fr:"J’ai trouvé " + fr + " d’occasion.",en:"I found " + en + " second-hand.")
            case .size,.tryIt,.book,.rent,.screen,.keyboard,.socket,.printer,.mousepad,.accessory,.borrow,.laptop,
                 .phone,.tablet,.computer,.sewing,.seat,.ride,.picture,.time,.useIt,.luggage,.lost,.cafe,.venue:
                sentence = EchoLine(fr:"Je cherche " + fr + ".",en:"I’m looking for " + en + ".")
            default: return nil
            }
            return EchoAnswer(message:EchoReply("Here’s an example.",sentence))
        }
        return nil
    }

    // Distinguish a new explicit topic from a reference to the active photo.
    // Unknown named targets stay unknown so a previous answer cannot leak in.
    private static func dialogueTarget(_ query:String) -> String? {
        var target: String?
        if let intro = corrections.first(where: query.hasPrefix) {
            let rest = String(query.dropFirst(intro.count))
            if let end = [" show "," give "," can you "," could you "," what "," how "," donne "," fais "]
                .compactMap({ rest.range(of:$0)?.lowerBound }).min() {
                target = String(rest[..<end])
            }
        }
        if target == nil {
            for start in [" about "," using "," autour de "," au sujet de "," avec ","conversation with ","dialogue with "] {
                guard let range = query.range(of:start) else {continue}
                target = String(query[range.upperBound...])
                break
            }
        }
        if target == nil, let range = query.range(of:" in a ") {
            let before = query[..<range.lowerBound]
            if let start = before.range(of:"use ") { target = String(before[start.upperBound...]) }
        }
        guard var subject = target else { return nil }
        if subject.hasPrefix("actually ") { subject.removeFirst("actually ".count) }
        if let end = [" if "," in french"," en francais"," at a "," with a "," and how "," and what "]
            .compactMap({ subject.range(of:$0)?.lowerBound }).min() { subject = String(subject[..<end]) }
        if ["this","that","it","the word","that word","this word","this object","the photo","this photo","the picture",
            "this one","someone","somebody","me","a friend","a colleague","a stranger","a cashier","a barista",
            "a shopkeeper","a waiter","a baker","ca","ceci","ce mot","cet objet"].contains(subject) { return nil }
        return subject
    }

    private static func exchange(for label:String,guide:EchoLanguageGuide) -> [EchoLine]? {
        guard !guide.generated, let name = guide.name.phrase else { return nil }
        func lines(_ first:String,_ meaning:String,_ reply:String,_ gloss:String) -> [EchoLine] {
            [EchoLine(fr:first,en:meaning), EchoLine(fr:reply,en:gloss)]
        }
        switch name.fr {
        case "Une souris d’ordinateur","Une souris sans fil","Une souris filaire":
            return lines("Vous avez besoin d’une souris ?","Do you need a mouse?",
                         "Oui, la mienne ne marche plus.","Yes, mine has stopped working.")
        case "Un ordinateur portable":
            return lines("Vous voulez brancher votre ordinateur ?","Would you like to plug in your laptop?",
                         "Oui, merci. Il y a une prise par ici ?","Yes, thanks. Is there a socket nearby?")
        case "Un bureau" where name.en == "An office":
            return lines("On se retrouve où ?","Where shall we meet?",
                         "Au bureau, vers neuf heures.","At the office, around nine.")
        case "Un bureau":
            return lines("Ce bureau est libre ?","Is this desk free?",
                         "Oui, vous pouvez vous installer ici.","Yes, you can sit here.")
        case "Un paysage":
            return lines("Qu’est-ce que vous aimez ici ?","What do you like about this place?",
                         "Le paysage est magnifique, surtout le soir.","The scenery is beautiful, especially in the evening.")
        case "Un tableau":
            return lines("Quel tableau vous plaît le plus ?","Which painting do you like best?",
                         "Celui de gauche. J’adore les couleurs.","The one on the left. I love the colours.")
        case "Une maison","Un immeuble":
            return lines("Vous cherchez l’entrée ?","Are you looking for the entrance?",
                         "Oui, c’est de ce côté ?","Yes, is it on this side?")
        case "Un clavier":
            return lines("Ce clavier vous convient ?","Does this keyboard work for you?",
                         "Vous en avez un en QWERTY ?","Do you have a QWERTY one?")
        case "Une imprimante":
            return lines("Vous voulez imprimer en couleur ?","Would you like to print in colour?",
                         "Non, en noir et blanc, merci.","No, in black and white, thanks.")
        case "Une prise":
            return lines("Vous cherchez une prise ?","Are you looking for a socket?",
                         "Oui, je dois recharger mon téléphone.","Yes, I need to charge my phone.")
        case "Une tasse","Une cuillère","Une fourchette","Un sac":
            if let item = guide.action?.reply.phrase {
                return [EchoLine(fr:"Il vous manque quelque chose ?",en:"Do you need anything else?"),item]
            }
        case "Un téléphone","Une tablette":
            return lines("Vous avez votre chargeur ?","Do you have your charger?",
                         "Non, je peux en emprunter un ?","No, could I borrow one?")
        case "Un café" where nouns[bare(label)]?.use == .cafe:
            return lines("Vous préférez être en terrasse ?","Would you prefer to sit outside?",
                         "Oui, une table pour deux, s’il vous plaît.","Yes, a table for two, please.")
        case "Un panneau":
            return lines("Vous comprenez ce panneau ?","Do you understand this sign?",
                         "Pas vraiment. Vous pouvez m’expliquer ?","Not really. Could you explain it to me?")
        case "À emporter","Sur place":
            return lines("Sur place ou à emporter ?","For here or to go?",
                         name.fr + ", merci.",name.en + ", thanks.")
        case "Une table pour deux","Une table":
            return lines("Vous êtes combien ?","How many of you are there?",
                         name.fr == "Une table" ? "Juste moi." : "On est deux.",
                         name.fr == "Une table" ? "Just me." : "There are two of us.")
        case "La sortie","L’entrée":
            return lines("Vous cherchez quelque chose ?","Are you looking for something?",
                         "Oui, où est " + name.fr.lowercased() + " ?","Yes, where is " + name.en.lowercased() + "?")
        case "Fermé":
            return lines("On peut entrer ?","Can we go in?",
                         "Non, le panneau dit « fermé ».","No, the sign says “closed”.")
        case "Ouvert","Horaires":
            return lines("C’est ouvert aujourd’hui ?","Is it open today?",
                         "Je vais vérifier les horaires.","I’ll check the opening hours.")
        case "Poussez","Tirez":
            return lines("Comment on ouvre cette porte ?","How do we open this door?",
                         name.fr == "Tirez" ? "Il faut tirer." : "Il faut pousser.",
                         name.fr == "Tirez" ? "You have to pull." : "You have to push.")
        case "Espèces uniquement":
            return lines("On peut payer par carte ?","Can we pay by card?",
                         "Le panneau dit « espèces uniquement ».","The sign says “cash only”.")
        case "Le train","La voie","Départs","La gare":
            return lines("Vous prenez quel train ?","Which train are you taking?",
                         "Celui pour Lyon. Il part de quelle voie ?","The one to Lyon. Which platform does it leave from?")
        case "La carte","Un menu":
            return lines("Vous avez choisi ?","Have you decided?",
                         "Pas encore. Je peux voir la carte ?","Not yet. Could I see the menu?")
        case "L’addition","Par carte","Espèces","Une carte bancaire":
            return lines("Vous payez comment ?","How would you like to pay?",
                         name.fr == "Espèces" ? "En espèces, merci." : "Par carte, merci.",
                         name.fr == "Espèces" ? "In cash, thanks." : "By card, thanks.")
        default: break
        }
        if let action = guide.action, action.order, let order = action.reply.phrase {
            return [EchoLine(fr:"Qu’est-ce que je vous sers ?",en:"What can I get you?"),order]
        }
        let fr = name.fr.lowercased()
        let en = name.en.lowercased().replacingOccurrences(of:" (animal)",with:"")
        switch nouns[bare(label)]?.use {
        case .wildlife,.pet,.plant,.view,.trail,.water,.landmark,.neighbourhood:
            return lines("Qu’est-ce qu’on voit d’ici ?","What can you see from here?",
                         "D’ici, on voit " + fr + ".","From here, you can see " + en + ".")
        case .venue,.building:
            return lines("Vous voulez visiter les lieux ?","Would you like to look around?",
                         "Oui, il y a une visite guidée ?","Yes, is there a guided tour?")
        case .rent:
            return lines("Vous voulez louer quoi ?","What would you like to rent?",
                         "Je voudrais louer " + fr + " pour la journée.","I’d like to rent " + en + " for the day.")
        case .borrow,.keyboard,.screen,.mousepad,.printer,.socket,.computer,.size,.accessory,.book,.lost,.instrument,
             .sewing,.luggage,.seat,.tryIt,.picture,.ride,.useIt,.time:
            return lines("Je peux vous aider ?","Can I help you?",
                         "Oui, je cherche " + fr + ".","Yes, I’m looking for " + en + ".")
        default: break
        }
        if let action = guide.action, let phrase = action.reply.phrase,
           phrase.fr.hasPrefix("Où ") || phrase.fr.hasPrefix("Je peux ") {
            return [EchoLine(fr:"Je peux vous renseigner ?",en:"Can I help you?"),phrase]
        }
        if let next = guide.action?.next, let ask = next.phrase, let reply = next.options.first {
            return [ask,reply]
        }
        return nil
    }

    // Alternate turns stay on the same subject. Use reviewed offers where
    // possible, and never put free-form photo labels into French templates.
    private static func alternative(for label:String,guide:EchoLanguageGuide) -> [EchoLine]? {
        guard !guide.generated, let name = guide.name.phrase else { return nil }
        func pair(_ fr:String,_ en:String,_ reply:String,_ meaning:String) -> [EchoLine] {
            [EchoLine(fr:fr,en:en), EchoLine(fr:reply,en:meaning)]
        }
        let use = nouns[bare(label)]?.use
        switch name.fr {
        case "Une souris d’ordinateur","Une souris sans fil","Une souris filaire":
            return pair("Votre souris fonctionne maintenant ?","Does your mouse work now?",
                        "Oui, j’ai reconnecté la souris.","Yes, I reconnected the mouse.")
        case "Un ordinateur portable":
            return pair("Vous avez besoin du Wi-Fi ?","Do you need Wi-Fi?",
                        "Oui, pour mon ordinateur portable. Quel est le mot de passe ?","Yes, for my laptop. What’s the password?")
        case "Un téléphone","Une tablette":
            return pair("Vous avez besoin d’aide ?","Do you need help?",
                        "Oui, je n’arrive pas à me connecter au Wi-Fi.","Yes, I can’t connect to Wi-Fi.")
        case "Un panneau","Fermé","Ouvert","Horaires":
            return pair("Qu’est-ce qui est écrit sur le panneau ?","What does the sign say?",
                        "Je n’arrive pas à lire d’ici. On se rapproche ?","I can’t read it from here. Shall we move closer?")
        case "La sortie","L’entrée":
            return pair("C’est par ici ?","Is it this way?",
                        "Oui, suivez les panneaux.","Yes, follow the signs.")
        case "Le train","La voie","Départs","La gare":
            return pair("On a encore le temps ?","Do we still have time?",
                        "Oui, le train part dans dix minutes.","Yes, the train leaves in ten minutes.")
        case "La carte","Un menu":
            return pair("Vous voulez voir les desserts ?","Would you like to see the desserts?",
                        "Oui, vous avez la carte ?","Yes, do you have the menu?")
        case _ where use == .cafe || ["Une table","Une table pour deux"].contains(name.fr):
            return pair("Vous avez réservé ?","Do you have a reservation?",
                        "Non, il vous reste une table ?","No, do you have a table left?")
        case "À emporter","Sur place":
            return pair("Vous voulez manger ici ?","Would you like to eat here?",
                        name.fr == "À emporter" ? "Non, à emporter, merci." : "Oui, sur place, merci.",
                        name.fr == "À emporter" ? "No, to go, thanks." : "Yes, for here, thanks.")
        case "Le musée":
            return pair("On visite le musée demain ?","Shall we visit the museum tomorrow?",
                        "Oui, il ouvre à quelle heure ?","Yes, what time does it open?")
        case "Une tasse","Une fourchette","Une cuillère","Un sac":
            return pair("Vous avez tout ce qu’il vous faut ?","Do you have everything you need?",
                        "Il me manque " + name.fr.lowercased() + ".","I still need " + name.en.lowercased() + ".")
        default: break
        }
        if guide.action?.order == true, let order = guide.action?.reply.phrase {
            return pair("Et pour vous ?","And for you?",
                        "Pour moi, " + order.fr.lowercased(),"For me, " + order.en.lowercased())
        }
        switch use {
        case .wildlife,.pet,.plant,.view,.landmark,.trail,.water,.neighbourhood:
            return pair("Qu’est-ce que vous avez vu en chemin ?","What did you see on the way?",
                        "J’ai vu " + name.fr.lowercased() + ".","I saw " + name.en.lowercased().replacingOccurrences(of:" (animal)",with:"") + ".")
        case .building,.venue:
            return pair("On peut entrer maintenant ?","Can we go in now?",
                        "Regardons les horaires d’abord.","Let’s check the opening hours first.")
        case .home:
            return pair("On se retrouve comment ?","How will we find each other?",
                        "Je vous attends devant l’entrée.","I’ll wait for you by the entrance.")
        case .time:
            return pair("Vous avez l’heure ?","Do you have the time?",
                        "Oui, il est presque midi.","Yes, it’s almost noon.")
        default: break
        }
        if let next = guide.action?.next, let question = next.phrase, let reply = next.options.first {
            return [question,reply]
        }
        return nil
    }

    // A deliberate choice made in the UI and a typed equivalent take the same route.
    static func answer(label:String, question:String, guide:EchoLanguageGuide?, previous:EchoLine? = nil) -> EchoAnswer {
        func fallback(allowConversation:Bool = true) -> EchoAnswer {
            let message = EchoFrench.reply(label:label,question:question)
            if allowConversation && message.phrase?.fr == "Comment ça s’appelle ?" {
                return EchoAnswer(message:EchoReply("Which item do you mean? Tap it or type its name."),needsConversation:true)
            }
            let missing = message.phrase == nil || message.subject == ""
            return EchoAnswer(message:message,follow:EchoFrench.followUp(for:message),
                              newSubject:message.subject == "" ? nil : message.subject,
                              needsConversation:allowConversation && missing)
        }
        guard !EchoFrench.restricted(question), !EchoFrench.restricted(label),
              question.utf8.count <= 512, label.utf8.count <= 768 else { return fallback(allowConversation:false) }
        let query = EchoFrench.conversationalKey(question)
        let intent = EchoFrench.intent(question)
        if intent == .dialogue {
            if ["asks me how ","asks me where ","asks me when ","asks me if ","asks me why ",
                "asks me to ","asks me whether ","asks how ","asks where ","asks if "].contains(where:query.contains) {
                return EchoAnswer(message:EchoReply("Type the question you want to answer."), needsConversation:true)
            }
            let target = dialogueTarget(query)
            let topic = target ?? label
            let selected = target == nil ? guide : Self.guide(topic)
            guard let selected, let pair = exchange(for:topic,guide:selected) else {
                return EchoAnswer(message:EchoReply("Tell me what you’re talking about so I can give you a short exchange."),
                                  needsConversation:true)
            }
            let repeatRequest = ["another ","a different ","one more ","un autre ","une autre "].contains(where:query.contains)
            if target == nil, previous?.fr == pair[0].fr || repeatRequest,
               let other = alternative(for:topic,guide:selected), other[0].fr != previous?.fr {
                return EchoAnswer(message:EchoReply("",other[0]),newSubject:target,dialogue:other)
            }
            return EchoAnswer(message:EchoReply("",pair[0]),newSubject:target,dialogue:pair)
        }
        func naming(_ topic:String,_ selected:EchoLanguageGuide) -> EchoReply {
            if (EchoFrench.wantsName(question) || EchoFrench.namedTarget(query) != nil) &&
                nouns[bare(topic)]?.use != .ambiguousMouse {
                return EchoReply("",selected.name.phrase)
            }
            return selected.name
        }
        if let guide {
            let options = [guide.action,guide.other].compactMap { $0 }
            let exact = options.first { EchoFrench.key($0.title) == query }
            if let action = exact { return EchoAnswer(message:action.reply,follow:action.next) }
        }
        if let target = namedSubject(in:question), let named = Self.guide(target) {
            if EchoFrench.asksForExample(query) {
                if var sample = usage(target,query:query) {
                    sample.newSubject = target
                    return sample
                }
                if let action = named.action {
                    return EchoAnswer(message:action.reply,follow:action.next,newSubject:target)
                }
            }
            return EchoAnswer(message:naming(target,named),action:named.action,newSubject:target)
        }
        if intent == .other && EchoFrench.exampleTarget(query) != nil { return fallback() }
        if let guide {
            let sample = usage(label,query:query)
            let previousExample = sample?.message.phrase ?? guide.action?.reply.phrase
            if intent == .example, !guide.generated,
               EchoFrench.asksForAnotherExample(query) || (previous != nil && previous == previousExample) {
                let alternate = alternative(for:label,guide:guide)?.last
                let candidates = [alternate == guide.action?.next?.options.first ? nil : alternate,
                                  guide.action?.reply.phrase,sample?.message.phrase]
                if let sentence = candidates.compactMap({ $0 }).first(where:{ $0.fr != previous?.fr }) {
                    return EchoAnswer(message:EchoReply("",sentence))
                }
                return EchoAnswer(message:EchoReply("I don’t have a second example for this yet."),needsConversation:true)
            }
            if let sample { return sample }
            let wifi = ["wifi","wi fi","how do i ask for wifi","how do i ask for wi fi","wi fi password","wifi password",
                        "what s the wi fi password","what s the wifi password"].contains(query)
            let plug = ["how can i plug it in","where can i plug it in","can i charge it","can i charge this",
                        "where can i charge my laptop","is there a socket","is there a power outlet"].contains(query)
            let charging = [.laptop,.phone,.tablet].contains(nouns[bare(label)]?.use)
            if let action = (wifi ? guide.other : nil) ?? (plug && charging ? guide.action : nil) {
                return EchoAnswer(message:action.reply,follow:action.next)
            }
            if let custom = explicitGoal(query,for:label) {
                return EchoAnswer(message:custom.reply,follow:custom.next)
            }
            switch intent {
            case .identify:
                return EchoAnswer(message:naming(label,guide),action:guide.generated ? nil : guide.action,
                                  follow:guide.action == nil ? EchoFrench.followUp(for:guide.name) : nil,
                                  generated:guide.generated)
            case .example, .order:
                if let action = guide.action, intent == .example || action.order {
                    return EchoAnswer(message:action.reply,follow:action.next,
                                      needsConversation:guide.generated && intent == .example)
                }
                if intent == .order, !EchoFrench.recognises(label) {
                    return EchoAnswer(message:EchoReply("If you’re looking for one, you can ask.",
                        EchoLine(fr:"Vous savez où je peux trouver ça ?",en:"Do you know where I can find this?")),needsConversation:true)
                }
            case .follow:
                if let next = guide.action?.next { return EchoAnswer(message:next) }
                return EchoAnswer(message:EchoReply("You can ask them to repeat their answer.",
                    EchoLine(fr:"Vous pouvez répéter, s’il vous plaît ?",en:"Could you repeat that, please?")),needsConversation:true)
            case .dialogue,.other: break
            }
        }
        if intent == .identify && guide == nil {
            return EchoAnswer(message:EchoReply("Which item do you mean? Tap it or type its name."),needsConversation:true)
        }
        let original = fallback()
        if let guide, original.message.phrase == nil && original.message.explanation.hasPrefix("Try a short name") {
            return EchoAnswer(message:EchoReply("I couldn’t match that question. Try a shorter version."),action:guide.action,needsConversation:true)
        }
        return original
    }

    // A learner may have a different goal from the suggested one. Only offer
    // language for asking a person. Never infer that a device works, a shop
    // sells it, a particular address is correct or a repair is appropriate.
    private static func explicitGoal(_ query:String,for subject:String) -> EchoAction? {
        let use = nouns[bare(subject)]?.use
        let device = [Use.laptop,.tablet,.computer,.phone,.accessory,.sewing,.mouse,.keyboard,.screen,.printer].contains(use)
        if device && ["it s broken","it is broken","it won t turn on","it doesn t work","it stopped working","it s stopped working",
                      "where can i get it repaired","can someone fix this","how do i say it s broken",
                      "can you fix it","can you repair this","how do i ask for a repair"].contains(query) {
            return action(.repair)
        }
        if device && ["can i borrow a charger","how do i ask for a charger","do you have a charger",
                      "i need a charger","can i borrow one","is there a charger"].contains(query) {
            return action(.charger)
        }
        if ["where can i buy one","where can i buy this","where can i get one","where can i find one",
            "where do they sell these","do you sell this"].contains(query) { return action(.buy) }
        if ["i lost it","i lost mine","i ve lost it","where is lost property","how do i report it lost"].contains(query) {
            return action(.lost)
        }
        if ["can i borrow it","can i borrow this","how do i ask to borrow it"].contains(query) { return action(.borrow) }
        if use == .size && ["can i try it on","can i try these on","can i try this on"].contains(query) {
            return action(.tryIt)
        }
        return nil
    }

    static func suggestedAction(_ goal:String) -> EchoAction? {
        switch goal {
        case "borrow": return action(.borrow)
        case "rent": return action(.rent)
        case "use": return action(.useIt)
        case "try on": return action(.tryIt)
        case "buy","where to find": return action(.buy)
        case "permission to photograph": return action(.explain)
        case "ask for one": return action(.requestOne)
        case "play instrument": return action(.instrument)
        case "seating": return action(.seat)
        case "visit","learn more": return action(.explain)
        default: return nil
        }
    }

    private static func action(_ use:Use) -> EchoAction {
        func line(_ fr:String,_ en:String) -> EchoLine { EchoLine(fr:fr,en:en) }
        func exchange(_ question:EchoLine,_ a:EchoLine,_ b:EchoLine) -> EchoReply {
            EchoReply("You might hear this.",question,options:[a,b])
        }
        let yes = line("Oui, merci.","Yes, thanks.")
        let no = line("Non, merci.","No, thanks.")
        func ask(_ short:String, _ title:String, _ fr:String, _ en:String, _ next:EchoReply? = nil, context:String = "You could say") -> EchoAction {
            EchoAction(title:title,short:short,reply:EchoReply(context,line(fr,en)),next:next)
        }
        let duration = exchange(line("Pour combien de temps ?","For how long?"),
            line("Juste une minute.","Just a minute."),line("Une dizaine de minutes.","About ten minutes."))
        let show = exchange(line("Vous voulez que je vous montre ?","Would you like me to show you?"),yes,no)
        let size = exchange(line("Quelle taille vous faites ?","What size do you wear?"),
            line("Je ne sais pas.","I’m not sure."),line("Je peux essayer les deux ?","Can I try both?"))
        switch use {
        case .laptop,.phone,.tablet:
            let device = use == .laptop ? "mon ordinateur" : use == .tablet ? "ma tablette" : "mon téléphone"
            let en = use == .laptop ? "laptop" : use == .tablet ? "tablet" : "phone"
            let charger = exchange(line("Vous avez votre chargeur ?","Do you have your charger?"),
                line("Oui, je l’ai.","Yes, I have it."),line("Non, je peux en emprunter un ?","No, can I borrow one?"))
            return ask("Find a socket","How do I ask for a power socket?","Où est-ce que je peux brancher "+device+" ?","Where can I plug in my "+en+"?",charger)
        case .wifi,.wifiAccess:
            return ask("Wi-Fi","How do I get the Wi-Fi password?","Quel est le mot de passe du Wi-Fi ?","What’s the Wi-Fi password?",
                exchange(line("Vous voulez que je vous l’écrive ?","Would you like me to write it down?"),yes,no))
        case .computer: return ask("Use it","How do I ask to use this computer?",
            "Je peux utiliser cet ordinateur quelques minutes ?","Could I use this computer for a few minutes?",show)
        case .useIt: return ask("Permission","How do I ask permission?",
            "Ça vous dérange si je m’en sers un instant ?","Do you mind if I use it for a moment?",duration)
        case .mouse:
            let wireless = exchange(line("Une souris sans fil, ça vous va ?","Would a wireless mouse work for you?"),
                line("Oui, merci.","Yes, thanks."),line("Vous en avez une avec un fil ?","Do you have a wired one?"))
            return ask("Borrow one","How do I ask to borrow a mouse?",
                "Je peux emprunter une souris, s’il vous plaît ?","Could I borrow a mouse, please?",wireless,
                context:"Here’s a polite way to ask a colleague.")
        case .ambiguousMouse:
            return ask("Both meanings","How do I tell the two meanings apart?",
                "J’ai besoin d’une souris pour mon ordinateur.","I need a mouse for my computer.",
                context:"The surrounding words usually make the meaning clear.")
        case .wildlife: return ask("Identify it","How can I ask what species it is?",
            "Vous savez de quelle espèce il s’agit ?","Do you know what species it is?")
        case .mousepad: return ask("Ask for one","How do I ask for a mouse mat?",
            "Vous avez un tapis de souris ?","Do you have a mouse mat?",show)
        case .keyboard: return ask("Change layout","How do I ask for a different keyboard?",
            "Je peux changer de clavier ?","Could I switch keyboards?",
            exchange(line("Vous préférez un clavier AZERTY ?","Would you prefer an AZERTY keyboard?"), yes,
                     line("Non, plutôt un QWERTY.","No, I’d prefer a QWERTY one.")))
        case .screen: return ask("Connect","How do I ask to connect my laptop?",
            "Je peux brancher mon ordinateur sur cet écran ?","Can I connect my laptop to this screen?",
            exchange(line("Vous avez un câble ?","Do you have a cable?"),
                     line("Oui, le voici.","Yes, here it is."),line("Non, je peux en emprunter un ?","No, can I borrow one?")))
        case .printer: return ask("Print","How can I ask to print a page?",
            "Je peux imprimer une page ici ?","Can I print a page here?",
            exchange(line("En couleur ou en noir et blanc ?","In colour or in black and white?"),
                     line("En couleur, merci.","In colour, thanks."),line("En noir et blanc, merci.","In black and white, thanks.")))
        case .socket: return ask("Plug in","How do I ask to use this socket?",
            "Je peux me brancher sur cette prise ?","Can I plug into this socket?",duration)
        case .cafe: return ask("Get a table","How do I ask for a table outside?",
            "On peut s’installer en terrasse ?","Can we sit outside?",Exchange.reservation.question)
        case .neighbourhood: return ask("Explore","How do I ask what’s nearby?",
            "Qu’est-ce qu’il y a à voir dans le quartier ?","What is there to see in the neighbourhood?",
            exchange(line("Vous aimez les musées ?","Do you like museums?"),
                     line("Oui, surtout les musées d’art.","Yes, especially art museums."),line("Je préfère les parcs.","I prefer parks.")))
        case .trail: return ask("Find a walk","How do I ask about nearby walks?",
            "Il y a une belle balade à faire par ici ?","Is there a nice walk around here?",
            exchange(line("Vous avez combien de temps ?","How much time do you have?"),
                     line("Une demi-heure.","Half an hour."),line("Tout l’après-midi.","All afternoon.")))
        case .water: return ask("Find a view","How do I ask for a good viewpoint?",
            "D’où est-ce qu’on a la meilleure vue ?","Where can we get the best view?",Exchange.walk.question)
        case .landmark: return ask("Its story","How do I ask about its history?",
            "Vous connaissez l’histoire de cet endroit ?","Do you know the history of this place?",
            exchange(line("Vous voulez en savoir plus ?","Would you like to know more?"),yes,no))
        case .venue: return ask("Tickets","How do I ask about tickets for tonight?",
            "Il reste des places pour ce soir ?","Are there any tickets left for tonight?",
            exchange(line("Combien de places ?","How many tickets?"),line("Une seule, merci.","Just one, thanks."),
                     line("Deux, s’il vous plaît.","Two, please.")))
        case .home: return ask("Find the door","How do I ask where to go in?",
            "L’entrée est de quel côté ?","Which side is the entrance on?")
        case .instrument:
            return ask("Try playing","How do I ask to play?","Je peux jouer un peu ?","Could I play for a moment?",
                       exchange(line("Vous jouez depuis longtemps ?","Have you been playing long?"),
                                line("Je débute.","I’m just starting."),line("Depuis quelques années.","For a few years.")))
        case .explain: return ask("Learn more","How can I find out more?","Vous pouvez m’en dire un peu plus ?","Could you tell me more about it?")
        case .requestOne: return ask("Ask for it","How do I ask for one?","Je pourrais avoir ça, s’il vous plaît ?","Could I have this, please?",Exchange.more.question)
        case .repair:
            return ask("Repair","How do I explain that it’s broken?","Ça ne marche plus. Vous pouvez regarder ?","It’s stopped working. Could you take a look?",
                exchange(line("Depuis quand ?","Since when?"),line("Depuis ce matin.","Since this morning."),line("Je ne sais pas.","I’m not sure.")))
        case .charger: return ask("Borrow one","How can I ask for a charger?","Je peux emprunter un chargeur ?","May I borrow a charger?",duration)
        case .buy: return ask("Find a shop","How do I ask where to buy one?","Où est-ce que je peux acheter ça ?","Where can I buy this?",show)
        case .sewing:
            return ask("Thread it","How do I ask for help threading it?","Vous pouvez me montrer comment enfiler la machine ?","Could you show me how to thread it?",
                exchange(line("Vous avez du fil ?","Do you have any thread?"),line("Oui, en voici.","Yes, here’s some."),line("Non, vous en avez ?","No, do you have any?")))
        case .accessory: return ask("Check the fit","How do I check if it fits?","C’est compatible avec mon appareil ?","Will it work with my device?",
            exchange(line("Vous avez votre appareil avec vous ?","Do you have your device with you?"),line("Oui, le voici.","Yes, here it is."),line("Non, pas sur moi.","No, not with me.")))
        case .borrow: return ask("Borrow it","How do I ask to borrow it?","Je peux emprunter ça ?","Can I borrow this?",duration)
        case .seat: return ask("Take a seat","How do I check if I can sit here?","Cette place est libre ?","Is this seat free?",
            exchange(line("Vous êtes combien ?","How many of you are there?"),line("Juste moi.","Just me."),line("On est deux.","There are two of us.")))
        case .size: return ask("Another size","How do I ask for a different size?","Vous avez ça dans une autre taille ?","Do you have this in another size?",size)
        case .rent: return ask("Rent it","How do I ask about a day rental?","Je peux louer ça à la journée ?","Can I rent this for the day?",
            exchange(line("C’est pour aujourd’hui ?","Is it for today?"),line("Oui, pour aujourd’hui.","Yes, for today."),line("Non, pour demain.","No, for tomorrow.")))
        case .luggage: return ask("Leave it","How can I ask to leave my bags?","Je peux laisser mes affaires ici ?","Can I leave my things here?",duration)
        case .pet: return ask("Ask its name","How do I ask its name?","Comment s’appelle votre animal ?","What’s your pet’s name?",
            exchange(line("Vous avez aussi un animal ?","Do you have a pet too?"),line("Oui, j’ai un chat.","Yes, I have a cat."),line("Non, pas pour le moment.","No, not at the moment.")))
        case .plant: return ask("Ask the variety","How do I ask about the variety?","C’est quelle variété ?","What variety is this?")
        case .view: return ask("Learn more","How do I ask who painted it?","Vous savez qui a peint ce tableau ?","Do you know who painted this painting?")
        case .building: return ask("Visit","How do I ask to go inside?","On peut visiter l’intérieur ?","Can we look inside?",
            exchange(line("Vous voulez une visite guidée ?","Would you like a guided tour?"),yes,no))
        case .book: return ask("Find a copy","How do I ask for a French copy?","Vous avez ce livre en français ?","Do you have this book in French?",
            exchange(line("Vous voulez le commander ?","Would you like to order it?"),yes,no))
        case .tryIt: return ask("Try it","How do I ask to try it on?","Je peux essayer ça ?","Can I try this?",show)
        case .lost: return ask("Lost property","How do I find lost property?","Où sont les objets trouvés ?","Where’s the lost property office?",show)
        case .ride: return ask("Tickets","How can I get a ticket?","Où est-ce que je peux acheter un billet ?","Where can I buy a ticket?",Exchange.ticket.question)
        case .picture: return ask("Get a photo","How do I ask someone to take my photo?","Vous pouvez me prendre en photo ?","Could you take a photo of me?",
            exchange(line("Comme ça ?","Like this?"),line("Oui, c’est parfait.","Yes, that’s perfect."),line("Un peu plus loin, s’il vous plaît.","A little further back, please.")))
        case .time: return ask("Ask the time","How do I ask the time?","Vous avez l’heure ?","Do you have the time?")
        }
    }
}


// Detection is deliberately separate from translation. Scores only compare
// Vision candidates with each other. They are never shown as probabilities.
struct EchoSelection {
    let objects:[String]
    let suggestion:String?
    let isText:Bool
    let ambiguous:Bool
    let wantsImageCheck:Bool
    let fallbackNoun:String?

    // A visual model can name a single visible part of an animal. Use the
    // independent whole-animal category only when it is the sole candidate.
    // Keep an explicit close-up and never infer species from a tail.
    func wholeSubject(for proposal:EchoOnDevice.Observation, cropped:Bool) -> EchoOnDevice.Observation {
        guard !cropped, !isText, !ambiguous, objects.count == 1, let animal = objects.first,
              ["rodent","animal mouse","house mouse","cat","dog"].contains(animal),
              ["tail","a tail","animal tail","whiskers","paw","paws"].contains(EchoFrench.key(proposal.label)),
              let guide = EchoIntelligence.guide(animal) else { return proposal }
        return EchoOnDevice.Observation(label:animal,guide:guide)
    }

    init(_ input:EchoReading) {
        var seen = Set<String>()
        let ranked = input.objects.sorted { $0.confidence > $1.confidence }
        let candidates = ranked.compactMap { item -> EchoReading.Object? in
            guard !input.lacksDetail, item.confidence >= 0.28, item.confidence <= 1 else { return nil }
            let name = item.name.replacingOccurrences(of:"_",with:" ").lowercased()
            guard EchoOnDevice.acceptsNoun(name), seen.insert(name).inserted else { return nil }
            return EchoReading.Object(name:name,confidence:item.confidence)
        }
        let specific = candidates.filter { $0.confidence >= 0.53 }
        let labels = Set(specific.map(\.name))
        // A specific subject and its ancestors are one candidate. Keep
        // unrelated subjects so a real choice remains a choice.
        let hasGuitar = !labels.isDisjoint(with:["guitar","electric guitar","acoustic guitar"])
        let hasStrings = hasGuitar || !labels.isDisjoint(with:["violin","cello","string instrument","stringed instrument"])
        let hasMusic = hasStrings || labels.contains("piano")
        let peripherals:Set<String> = ["computer mouse","optical mouse","wired mouse","wireless mouse","gaming mouse",
            "keyboard","computer keyboard","printer","computer printer","monitor","computer monitor"]
        let hasPeripherals = !labels.isDisjoint(with:peripherals)
        let hasMouse = !labels.isDisjoint(with:["animal mouse","house mouse","computer mouse","wireless mouse","wired mouse","optical mouse","gaming mouse"])
        let hasPlace = !labels.isDisjoint(with:["castle","church","cathedral","tower","skyscraper","house",
            "apartment building","stadium","train station","library","theatre","museum","lighthouse","hotel"])
        let hasMountainLake = !labels.isDisjoint(with:["mountain lake","mountain lake view","alpine lake"])
        let hasLandscape = hasMountainLake || !labels.isDisjoint(with:["mountain","mountains","river","beach","forest","lake","waterfall"])
        let waterFeature = specific.first { ["waterfall","river","lake","mountain lake","sea","ocean"].contains($0.name) }
        let filtered = specific.filter { item in
            switch item.name {
            case "computer": return !hasPeripherals && labels.isDisjoint(with:["laptop","laptop computer","desktop computer"])
            case "mouse": return !hasMouse
            case "computer mouse": return labels.isDisjoint(with:["wired mouse","wireless mouse"])
            case "mammal": return labels.isDisjoint(with:["rodent","cat","dog","animal mouse","house mouse"])
            case "rat": return !labels.contains("rodent")
            case "rodent": return labels.isDisjoint(with:["animal mouse","house mouse"])
            case "building","architecture","structure": return !hasPlace
            case "tower": return !labels.contains("lighthouse")
            case "church": return !labels.contains("cathedral")
            case "landscape","scenery": return !hasLandscape
            case "water","waterway","waterways":
                // "Water" and "waterfall" commonly arrive tied. A much
                // weaker feature must not hide a stronger water detection.
                guard let feature = waterFeature, feature.confidence >= 0.67 else { return true }
                return item.confidence - feature.confidence >= 0.1
            case "mountain","mountains","lake","lake view": return !hasMountainLake
            case "bag": return !labels.contains("backpack")
            case "plant": return !labels.contains("flower")
            case "music","instrument": return !hasMusic && !labels.contains("musical instrument")
            case "musical instrument": return !hasMusic
            case "string instrument","stringed instrument": return !hasGuitar && labels.isDisjoint(with:["violin","cello"])
            case "guitar": return labels.isDisjoint(with:["electric guitar","acoustic guitar"])
            default: return true
            }
        }
        let readable = input.lines.filter { !input.lacksDetail && $0.confident && EchoIntelligence.knows($0.text) }
        let recognised = filtered.filter { EchoIntelligence.knows($0.name) && $0.confidence >= 0.56 }
        let clear = recognised.first
        let two = recognised.count > 1 && recognised[0].confidence - recognised[1].confidence < 0.06
        let best = filtered.first?.confidence ?? 0
        let strong = clear.map { $0.confidence >= 0.67 && best - $0.confidence < 0.1 } ?? false
        let primaryName = clear?.name
        let explicitText = readable.first
        let specificText = (explicitText?.text.split(separator:" ").count ?? 0) > 1
        let isLabel = readable.count == 1 && (!strong || specificText)
        let moreThanOne = readable.count > 1 || (two && !isLabel && strong)
        let choice = moreThanOne ? nil : (isLabel ? explicitText?.text : (strong ? primaryName : nil))
        suggestion = choice
        isText = isLabel
        ambiguous = moreThanOne
        // A weak child and its matching superclass can help someone choose
        // manually. Never promote them to a confident claim or skip the model.
        let weakChoices = candidates.filter { candidate in
            guard candidate.confidence < 0.53, !strong, !input.containsPeople else { return false }
            let parent:String
            switch candidate.name {
            case "computer mouse","computer keyboard","computer monitor": parent = "computer"
            case "rodent": parent = "mammal"
            default: return false
            }
            return candidates.contains { $0.name == parent && abs($0.confidence-candidate.confidence) < 0.03 }
        }
        let others = filtered.filter { !EchoIntelligence.knows($0.name) || $0.confidence < 0.56 }
        objects = Array((recognised + weakChoices + others).prefix(6).map(\.name))
        fallbackNoun = filtered.first.flatMap { $0.confidence >= 0.65 ? $0.name : nil }
        wantsImageCheck = !input.containsPeople && !moreThanOne && choice == nil && !input.lacksDetail
    }
}

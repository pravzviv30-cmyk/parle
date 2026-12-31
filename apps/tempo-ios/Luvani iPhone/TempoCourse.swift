import Foundation

// A new goal always answers the same recorded tutor question. Words, examples,
// saved lines and Speech playback follow that goal for the whole turn.
struct SceneGoal: Sendable {
    let task, reply, meaning, focus, tip: String
    let variants: [String]
    init(_ task: String, _ reply: String, _ meaning: String, _ focus: String, _ tip: String, _ variants: [String] = []) {
        self.task = task
        self.reply = reply
        self.meaning = meaning
        self.focus = focus
        self.tip = tip
        self.variants = variants
    }
}

enum FrenchCourse {
    static let goals: [[SceneGoal]] = [
        [
            .init("Order a coffee to go", "Un café à emporter, s’il vous plaît.", "A coffee to go, please.", "À emporter", "Use à emporter for takeaway and sur place if you’re staying.", ["Je voudrais un café à emporter.", "Un café à emporter, merci."]),
            .init("Ask for an oat milk coffee", "Je voudrais un café au lait d’avoine, s’il vous plaît.", "I’d like a coffee with oat milk, please.", "Je voudrais", "Je voudrais makes a polite request. Lait d’avoine means oat milk.", ["Un café au lait d’avoine, s’il vous plaît."]),
            .init("Ask for decaf and give a reason", "Auriez-vous du déca ? J’évite la caféine le soir.", "Do you have decaf? I avoid caffeine in the evening.", "Auriez-vous… ?", "The conditional makes this a softer way to ask what’s available.", ["Vous avez du déca ? J’évite la caféine le soir."])
        ],
        [
            .init("Ask for a return to Nantes", "Un aller-retour pour Nantes, s’il vous plaît.", "A return to Nantes, please.", "Un aller-retour", "Ask for an aller simple if you only need a one-way ticket.", ["Je voudrais un aller-retour pour Nantes.", "Un aller-retour pour Nantes, merci."]),
            .init("Ask for the next train to Nantes", "Je vais à Nantes. À quelle heure part le prochain train ?", "I’m going to Nantes. When does the next train leave?", "Le prochain train", "Prochain comes before train here. Next week is la semaine prochaine.", ["À quelle heure part le prochain train pour Nantes ?"]),
            .init("Ask for a direct train to Nantes arriving before noon", "Je vais à Nantes. Y a-t-il un train direct qui arrive avant midi ?", "I’m going to Nantes. Is there a direct train that arrives before noon?", "Qui arrive", "Use qui to add a requirement about the train.", ["Y a-t-il un train direct pour Nantes qui arrive avant midi ?"])
        ],
        [
            .init("Order two croissants", "Deux croissants, s’il vous plaît.", "Two croissants, please.", "Deux croissants", "The final s in croissants is silent. The number tells you how many.", ["Deux croissants, merci.", "Je voudrais deux croissants."]),
            .init("Ask if there are any croissants left", "Est-ce qu’il vous reste des croissants ?", "Do you have any croissants left?", "Il vous reste", "Il reste asks about what remains. You can swap croissants for baguettes.", ["Il vous reste des croissants ?", "Vous avez encore des croissants ?"]),
            .init("Ask for six pastries, half of each kind", "Je voudrais six viennoiseries, dont trois croissants et trois pains au chocolat.", "I’d like six pastries, including three croissants and three chocolate pastries.", "Dont trois", "Dont can introduce part of a larger total.", ["Trois croissants et trois pains au chocolat, s’il vous plaît.", "Six viennoiseries, trois croissants et trois pains au chocolat."])
        ],
        [
            .init("Accept dinner and thank your friend", "Oui, avec plaisir, merci !", "Yes, I’d love to, thank you!", "Avec plaisir", "Add merci when accepting an invitation.", ["Merci, avec plaisir !", "Oui, merci beaucoup !"]),
            .init("Accept and offer to bring dessert", "Avec plaisir ! J’apporte le dessert ?", "I’d love to! Shall I bring dessert?", "J’apporte… ?", "A rising voice turns this offer into a question.", ["Oui, je peux apporter le dessert ?", "Oui, j’apporte le dessert."]),
            .init("Decline politely and suggest tomorrow", "J’aurais bien aimé, mais je travaille ce soir. On se voit demain ?", "I’d have loved to, but I’m working tonight. Shall we meet tomorrow?", "J’aurais bien aimé", "This softens a refusal by showing you wanted to say yes.", ["Désolé, je ne peux pas ce soir. On se voit demain ?"])
        ],
        [
            .init("Ask for a table for two outside", "Pour deux, en terrasse, s’il vous plaît.", "For two, outside, please.", "En terrasse", "En terrasse means in the outdoor seating area.", ["Une table pour deux en terrasse, s’il vous plaît.", "Pour deux en terrasse, merci."]),
            .init("Ask for a table for two by the window", "Pour deux. On pourrait s’installer près de la fenêtre ?", "For two. Could we sit by the window?", "Près de", "Use près de to describe a location near something.", ["Une table pour deux près de la fenêtre, s’il vous plaît."]),
            .init("Ask for a quiet table for two, even if you wait", "Pour deux. On préfère attendre un peu si ça nous permet d’avoir une table au calme.", "For two. We’d rather wait a little if it means getting a quiet table.", "Au calme", "Use au calme to ask for a peaceful spot.", ["Pour deux, au calme, même s’il faut attendre."])
        ],
        [
            .init("Suggest half past two", "À deux heures et demie.", "At half past two.", "Et demie", "Add et demie to the hour to say half past.", ["À quatorze heures trente.", "Deux heures et demie."]),
            .init("Suggest noon and check it works", "À midi, ça vous convient ?", "At noon, does that work for you?", "Ça vous convient ?", "Use vous with a new colleague. With a friend, try ça te va ?", ["Midi, ça vous va ?", "À midi, ça vous va ?"]),
            .init("Propose noon, with a fallback at three", "Si midi ne vous convient pas, on pourrait se voir à quinze heures.", "If noon doesn’t work for you, we could meet at three.", "Si… on pourrait", "Use si with a present-tense condition, then offer an alternative.", ["À midi, ou à quinze heures si vous préférez."])
        ],
        [
            .init("Ask for a two-room flat with a balcony", "Un deux-pièces avec balcon.", "A two-room flat with a balcony.", "Un deux-pièces", "In a listing, two main rooms usually means one bedroom and one living room.", ["Deux pièces avec un balcon.", "Un deux-pièces avec un balcon."]),
            .init("Ask for three rooms near the metro", "Je cherche un trois-pièces près du métro.", "I’m looking for a three-room flat near the metro.", "Près du métro", "De and le join to form du.", ["Un trois-pièces près du métro.", "Trois pièces près du métro."]),
            .init("Trade a third room for a lower rent", "Idéalement trois pièces, mais deux suffiraient si le loyer était moins élevé.", "Ideally three rooms, but two would do if the rent were lower.", "Deux suffiraient", "Pair the conditional suffiraient with si and the imperfect était.", ["Trois pièces, ou deux si le loyer est moins cher."])
        ]
    ]
    static func goal(_ scene:Int, _ level:Int) -> SceneGoal? {
        guard goals.indices.contains(scene), (1...goals[scene].count).contains(level) else { return nil }
        return goals[scene][level-1]
    }

    // Positive ids below 1000 are the bundled recordings. Each new voice
    // sample carries its exact scene and tier, including after a retake.
    static func clip(_ scene:Int,_ level:Int) -> Int { 1000 + scene * 10 + level }
    static func sample(_ clip:Int) -> SceneGoal? {
        guard (1001...1063).contains(clip) else { return nil }
        return goal((clip-1000)/10,clip%10)
    }
    static func lesson(_ scene:Int, level:Int) -> Lesson {
        let base = lessons[scene]
        guard let goal=goal(scene,level) else { return base }
        return Lesson(base.title,goal.task,base.question,base.translation,goal.reply,goal.meaning,
                      base.icon,base.promptClip,clip(scene,level))
    }
}

extension Tempo {
    var studyPlan: AdaptivePlan { learning ?? AdaptivePlan() }
    var nextReplyOverride: Int? {
        guard history, shareWithOpenAI, inApp, didEnter else { return nil }
        return learning?.nextPace
    }
    var replyLevel: Int { nextReplyOverride ?? studyPlan.level(.conversation) }
    func suggestedLesson(_ i:Int) -> Lesson {
        FrenchCourse.lesson(i,level:replyLevel)
    }
    var currentLesson: Lesson {
        FrenchCourse.lesson(speech.playScene ?? scene,level:speech.fromPlay ? 0 : speech.taskLevel)
    }
    // The listening set can revisit any bookmarked situation while using
    // its own audio level. A bookmark itself always plays the original clip.
    var savedScenes: Set<Int> {
        saves.union(savedVariations.compactMap { clip in
            FrenchCourse.sample(clip) == nil ? nil : (clip - 1000) / 10
        })
    }
    var recommendedTask: Lesson { suggestedLesson(nextLesson) }

    func canAcceptPlacement(_ proposal: AdaptivePlan) -> Bool {
        !inApp || proposal.placed
    }

    func acceptPlacement(_ proposal: AdaptivePlan) {
        guard canAcceptPlacement(proposal) else { return }
        selectPlan(proposal)
    }

    func selectPlan(_ plan:AdaptivePlan) {
        learning = plan
        drill = Listening()
        drill.again(day:today,saved:savedScenes)
        persist()
    }
    func observeWord(_ question: PlacementQuestion, choice:Int?) {
        guard history else { return }
        var updated=studyPlan
        guard let choice else {
            if updated.noteExposure(item:question.id,day:dayKey) {learning=updated;persist()}
            return
        }
        if updated.record(id:UUID(),day:dayKey,track:question.track,item:question.id,
                          difficulty:question.band,outcome:choice == question.correctIndex ? .correct : .miss) {
            learning=updated
            persist()
        }
    }
    func observeReply(_ attempt:Attempt, text:String) {
        guard history, shareWithOpenAI, !speech.fromPlay, !speech.local else {return}
        let goal=FrenchCourse.goal(attempt.scene,speech.taskLevel)
        var updated=studyPlan
        let alternatives=goal.map{ [$0.reply] + $0.variants } ?? []
        let helped=speech.assisted || speech.translated || speech.displayedModel
        let selfComposed = !speech.repeatTurn && !speech.unreliableDictation && !speech.mixed &&
            ["Typed","Dictated","Typed with a hint","Dictated with a hint"].contains(attempt.kind)
        // A first-run learner can request a different pace before signup.
        // The onboarding exchange never counts towards measured progress.
        guard inApp && didEnter else {
            if !inApp && !didEnter && selfComposed {
                updated.invitePace(after:attempt.id,day:dayKey,tier:speech.taskLevel)
                learning=updated
            }
            return
        }
        // Exact local matching is available when there was no online
        // assessment. An explicit abstention must always stay neutral.
        let abstained = speech.tutorNote != nil && speech.goalEvidence == .unknown
        let owned = selfComposed && !helped && !abstained
        let assessedText=speech.tutorNote == nil ? text : TutorInput.clean(text)
        let observed=updated.recordReply(id:attempt.id,day:dayKey,scene:attempt.scene,text:assessedText,
                   source:attempt.kind,assisted:helped,fromPlay:false,eligible:owned,
                   accepted:alternatives,difficulty:speech.taskLevel,assessment:speech.goalEvidence)
        let fresh=observed || updated.noteExposure(item:attempt.scene,day:dayKey,track:.conversation,id:attempt.id)
        // A personally requested pace expires on completing its next task, not
        // on opening a scene or reviewing an older prompt at another level.
        if !speech.repeatTurn { updated.completePace(speech.taskLevel) }
        // "Too hard" is useful after asking for a hint. It never becomes
        // evidence of success or failure. Copied examples never prompt.
        if fresh && selfComposed {
            updated.invitePace(after:attempt.id,day:dayKey,tier:speech.taskLevel)
            if helped && attempt.kind.hasSuffix(" with a hint") { updated.noteSupportedReply(attempt.id) }
        }
        if fresh || updated.nextPace != learning?.nextPace {
            learning=updated
        }
    }

    var activeTutorAttempt:Attempt? {
        guard history, inApp, didEnter, shareWithOpenAI, !speech.fromPlay, !speech.local,
              !speech.repeatTurn, let id=speech.attemptID, let attempt=attempts.first,
              attempt.id==id, !attempt.isListening, attempt.scene==scene,
              attempt.taskLevel==speech.taskLevel else {return nil}
        return attempt
    }

    var tutorReaction:TutorReaction {
        guard let attempt=activeTutorAttempt else {return .acknowledged}
        if speech.goalEvidence == .retry {return .tryAgain}
        return studyPlan.reaction(for:attempt,history:attempts)
    }

    /// Return is tied to a real earlier tutor scene. No elapsed-time or
    /// hidden-profile assumptions, and no penalty for missing a day.
    var returningToPractice:Bool {
        guard history, inApp, didEnter, shareWithOpenAI, let learning else { return false }
        return learning.hasEarlierReply(on:dayKey) { id, item in
            attempts.contains { $0.id == id && !$0.isListening && $0.scene == item }
        }
    }
    func removeActivity(_ attempt:Attempt) {
        attempts.removeAll{$0.id==attempt.id}
        learning?.remove(id:attempt.id)
        for id in attempt.relatedChecks ?? [] {learning?.remove(id:id)}
    }
    func bookmarked(_ lesson:Lesson, scene:Int) -> Bool {
        lesson.answerClip >= 1000 ? savedVariations.contains(lesson.answerClip) : saves.contains(scene)
    }
    func savePhrase(_ lesson:Lesson, scene:Int, saved:Bool) {
        if lesson.answerClip>=1000 {
            if saved {savedVariations.insert(lesson.answerClip)} else {savedVariations.remove(lesson.answerClip)}
        } else {
            if saved {saves.insert(scene)} else {saves.remove(scene)}
        }
        persist()
    }
}

enum TutorReaction:Equatable {
    case ordinary, acknowledged, revisit, unaided, nextGoal, variety, tryAgain
    var mood: String {
        switch self {
        case .ordinary: return "proud"
        case .acknowledged: return "nod"
        case .revisit, .unaided: return "revisit"
        case .nextGoal, .variety: return "milestone"
        case .tryAgain: return "care"
        }
    }
    var acknowledgement: String? {
        switch self {
        case .revisit: return "You came back to this goal and got it."
        case .unaided: return "This time, without a hint"
        case .nextGoal: return "Ready for a longer reply"
        case .variety: return "Three different scenes"
        case .ordinary, .acknowledged, .tryAgain: return nil
        }
    }
}

extension AdaptivePlan {
    func reaction(for current:Attempt,history:[Attempt]) -> TutorReaction {
        guard current.kind == "Typed" || current.kind == "Dictated" else { return .acknowledged }
        switch tutorEvidence(for:current.id) {
        case .retry: return .tryAgain
        case .unknown: return .acknowledged
        case .matched: break
        }
        // Use the most recent comparable exchange only. A match retires
        // any earlier struggle on that same goal and input method.
        var otherScenes=Set<Int>()
        var compared=false
        for prior in history where prior.date < current.date && !prior.isListening {
            let evidence=tutorEvidence(for:prior.id)
            if !compared && prior.scene == current.scene && prior.taskLevel == current.taskLevel {
                if prior.kind == current.kind + " with a hint", wasSupported(prior.id) { return .unaided }
                if prior.kind == current.kind, evidence != .unknown {
                    compared=true
                    if evidence == .retry { return .revisit }
                }
            }
            if evidence == .matched { otherScenes.insert(prior.scene) }
        }
        if movesUp(with:current.id) { return .nextGoal }
        if !otherScenes.contains(current.scene), otherScenes.count == 2 { return .variety }
        return .ordinary
    }
}

extension Tempo {
    var listeningFocus:String {
        ["Pick out short replies", "Listen for a detail", "Follow a complete request", "Notice the conditions"][studyPlan.level(.listening)]
    }
    func completeListening(_ sound:Listening) {
        guard history else {return}
        let tier=sound.tier ?? 0
        var stamp=Attempt(date:Date(),scene:sound.current,kind:sound.supported ? "Listening with text":"Listening",
                          taskLevel:tier)
        var linked:[UUID]=[]
        var updated=studyPlan
        for scene in sound.order {
            let id=UUID()
            guard let hit=sound.firstChecks[scene] else {
                if updated.noteExposure(item:scene,day:dayKey,track:.listening,id:id) {linked.append(id)}
                continue
            }
            if updated.record(id:id,day:dayKey,track:.listening,item:scene,difficulty:tier,outcome:hit ? .correct : .miss) {
                linked.append(id)
            }
        }
        stamp.relatedChecks=linked
        if !linked.isEmpty {learning=updated}
        attempts.insert(stamp,at:0)
    }
}

import Foundation

/// A short recognition check chooses the first set of exercises. It cannot
/// certify speaking, listening or a CEFR level. No network or transcript.
enum PlanTrack: String, Codable, Sendable {
    case vocabulary, listening, conversation
}

enum PlanOutcome: Sendable {
    case correct, miss, helped, skipped, retry, unknown, play
}

/// Only the validated response for the original scene can carry evidence.
/// Help, play, edited speech and retries are checked again at the point of use.
enum TutorEvidence: Sendable {
    case unknown, matched, retry
}

enum ReplyPace: Int, CaseIterable, Sendable {
    case easy = 1, right = 0, hard = -1
    var title: String {
        switch self {
        case .easy: return "Too easy"
        case .right: return "About right"
        case .hard: return "Too hard"
        }
    }
    var identifier: String {
        switch self {
        case .easy: return "pace.easy"
        case .right: return "pace.right"
        case .hard: return "pace.hard"
        }
    }
}

struct PlacementQuestion: Identifiable, Sendable, Equatable {
    let id: Int
    let band: Int
    let prompt: String
    let instruction: String
    let options: [String]
    let translation: String
    let correctIndex: Int
    var track: PlanTrack { .vocabulary }
}

struct PlacementRound: Sendable {
    static let limit = 6
    private var draw: PlacementDraw
    private var seen: [Int] = []
    private var hits: [Int] = []
    private var unsure = 0
    private(set) var question: PlacementQuestion?
    private(set) var result: AdaptivePlan?
    var count: Int { seen.count }

    init(seed: UInt64? = nil) {
        var draw = PlacementDraw(state: seed ?? UInt64.random(in: .min ... .max))
        question = PlacementBank.pick(band: 1, recent: [], draw: &draw)
        self.draw = draw
    }

    /// A nil choice is "I'm not sure". Taps for a previous card are inert.
    @discardableResult
    mutating func answer(id: Int, choice: Int?) -> Bool {
        guard let q = question, q.id == id else { return false }
        if let choice, !q.options.indices.contains(choice) { return false }
        let success = choice == q.correctIndex
        if success { hits.append(q.band) }
        if choice == nil { unsure += 1 }
        seen.append(q.id)
        var next = max(0, min(3, q.band + (success ? 1 : -1)))
        if count == 5 && hits.count >= 3 {
            // Probe the highest tier backed by two different examples.
            // This gives a learner on the boundary one more try with
            // material they know instead of another leap in difficulty.
            next = (1...3).reversed().first { tier in
                hits.filter { $0 >= tier }.count >= 2
            } ?? 1
        }
        if count >= Self.limit || (count == 3 && hits.isEmpty) ||
            (count >= 4 && hits.allSatisfy { $0 == 0 }) || (count == 5 && hits.count == 5) {
            // Four distinct matches to start above the basics. The last
            // two tiers also need three examples at or above that tier.
            let estimate = (1...3).reversed().first { tier in
                hits.count >= (tier == 3 ? 5 : 4) &&
                    hits.filter { $0 >= tier }.count >= (tier == 1 ? 2 : 3)
            } ?? 0
            let uncertain = unsure >= 2 || hits.count <= 3
            result = unsure == count ? AdaptivePlan() :
                AdaptivePlan(starting: estimate, cards: seen, uncertain: uncertain)
            question = nil
        } else {
            question = PlacementBank.pick(band: next, recent: seen, draw: &draw)
        }
        return true
    }
}

/// Stable integer item identifiers are content keys, independent of the
/// answer slot. Both cold-start and practice decks use the same editor data.
private struct PlacementDraw {
    var state: UInt64
    mutating func slot(_ count: Int) -> Int {
        state = state &* 6364136223846793005 &+ 1442695040888963407
        return Int((state >> 24) % UInt64(count))
    }
}

struct AdaptivePlan: Codable, Sendable {
    private struct Check: Codable, Sendable {
        let id: UUID
        let day: Int
        let track: PlanTrack
        let item: Int
        let difficulty: Int
        let correct: Bool
        var beforeChoice: Bool?
        var quiet: Bool?

        var valid: Bool {
            guard (0...3).contains(difficulty), AdaptivePlan.validDay(day) else { return false }
            switch track {
            case .vocabulary: return PlacementBank.difficulty(item) == difficulty
            case .listening, .conversation: return (0...6).contains(item)
            }
        }
    }

    private struct Exposure: Codable, Sendable {
        let id: UUID
        let track: PlanTrack
        let item: Int

        var valid: Bool {
            switch track {
            case .vocabulary: return PlacementBank.difficulty(item) != nil
            case .listening, .conversation: return (0...6).contains(item)
            }
        }
    }

    private struct Ledger: Codable, Sendable {
        let version: Int
        let starting: Int
        let cards: [Int]
        let uncertain: Bool
        var checks: [Check] = []
        var replyChoice: Int?
        var exposureDay: Int?
        var exposures: [Exposure]?
        var calibration: Calibration?
        // IDs link a manually authored, supported reply to its source in
        // practice history. They cannot count as evidence on any track.
        var supportedReplies: [UUID]?
    }

    // One optional prompt on the first eligible exchange, then at most one
    // every five distinct new tasks and never twice on one day. No ratings,
    // free text or recorded voice are kept. Next is a one-task preference.
    private struct Calibration: Codable, Sendable {
        let origin: UUID
        let day: Int
        let tier: Int
        var since: [UUID] = []
        var next: Int?
        var valid: Bool {
            AdaptivePlan.validDay(day) && (0...3).contains(tier) && since.count <= 5 &&
            Set(since).count == since.count && !since.contains(origin) &&
            (next.map { (0...3).contains($0) && abs($0-tier) <= 1 } ?? true)
        }
    }

    private var ledger: Ledger
    // Ephemeral only. Avoid replaying the welcome on every tab switch.
    private var greetedDay: Int?
    // One day can include the entire vocabulary bank. Leave sufficient
    // space to retain all of today's cards and the votes for the current
    // recommendation. Transcript and listening checks have seven scenes.
    private static func window(_ track: PlanTrack) -> Int { track == .vocabulary ? 84 : 36 }
    var placed: Bool { !ledger.cards.isEmpty }
    var startingBand: Int { ledger.starting }
    var evidenceCount: Int { ledger.checks.count }
    var conversationPreference: Int? { ledger.replyChoice }
    var band: Int { level(.vocabulary) }
    var title: String {
        ["First words", "Everyday French", "Longer phrases", "Nuance and idioms"][band]
    }
    var focus: String {
        ["Pick out key words in short requests.",
         "Follow everyday questions and replies.",
         "Spot the details that change a plan.",
         "Read between the lines in natural French."][band]
    }
    var summary: String {
        if band != startingBand { return "Your next set reflects the phrases you’ve practised." }
        if !placed { return "Let’s start with a short reply. You can change your goal in Your plan." }
        if ledger.uncertain { return "Your written answers give us a first idea. Try this reply goal and see how it feels." }
        return "We chose this reply goal based on your answers to \(ledger.cards.count) written phrases."
    }

    init() {
        ledger = Ledger(version: 1, starting: 0, cards: [], uncertain: false)
    }

    fileprivate init(starting: Int, cards: [Int], uncertain: Bool) {
        ledger = Ledger(version: 1, starting: starting, cards: cards, uncertain: uncertain)
    }

    /// A damaged plan falls back locally without invalidating the parent profile.
    init(from decoder: Decoder) throws {
        self.init()
        guard let data = try? decoder.singleValueContainer().decode(Ledger.self),
              data.version == 1, (0...3).contains(data.starting),
              data.cards.isEmpty ? data.starting == 0 : (3...PlacementRound.limit).contains(data.cards.count),
              Set(data.cards).count == data.cards.count,
              data.cards.allSatisfy({ PlacementBank.difficulty($0) != nil }),
              (0...3).contains(data.replyChoice ?? 0),
              data.exposureDay.map(Self.validDay) ?? true,
              (data.exposureDay == nil) == (data.exposures == nil),
              (data.exposures?.count ?? 0) <= PlacementBank.count + 14,
              data.checks.count <= Self.window(.vocabulary) + Self.window(.listening) + Self.window(.conversation),
              Set(data.checks.map(\.id)).count == data.checks.count,
              data.checks.allSatisfy(\.valid) else { return }
        if let seen = data.exposures {
            let ids = Set(seen.map(\.id))
            guard seen.allSatisfy(\.valid), ids.count == seen.count,
                  ids.isDisjoint(with: data.checks.map(\.id)) else { return }
            for (track, group) in Dictionary(grouping: seen, by: \.track) {
                let items = Set(group.map(\.item))
                guard items.count == group.count,
                      !data.checks.contains(where: { $0.track == track && $0.day == data.exposureDay && items.contains($0.item) }) else { return }
            }
        }
        for (track, group) in Dictionary(grouping: data.checks, by: \.track) {
            guard group.count <= Self.window(track),
                  !group.contains(where: { $0.beforeChoice == true && (track != .conversation || data.replyChoice == nil) }),
                  Set(group.map { $0.day * 1000 + $0.item }).count == group.count else { return }
        }
        ledger = data
        if ledger.calibration?.valid == false { ledger.calibration = nil }
        if let ids=ledger.supportedReplies, ids.count>14 || Set(ids).count != ids.count {
            ledger.supportedReplies=nil
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(ledger)
    }

    private struct Progress {
        var tier: Int
        var position = -1
        var change: String?
        var supportingChecks: [UUID] = []
    }

    // A uniform beta(1,1) prior and a short window of distinct intentions
    // give a closed-form P(match rate > 1/2). No model-reported confidence
    // or guessed pronunciation enters this calculation. The thresholds below
    // retain the established 3/4 and 2/3 policy with minimum observations.
    static func majorityMass(matches: Int, trials: Int) -> Double {
        guard (0...4).contains(trials), (0...trials).contains(matches) else { return 0.5 }
        let n = trials + 1
        var choose = 1, sum = 1
        if matches > 0 {
            for k in 1...matches {
                choose = choose * (n - k + 1) / k
                sum += choose
            }
        }
        return Double(sum) / Double(1 << n)
    }

    /// Derive adjustments from retained evidence. Deleting a session cannot
    /// leave its promotion or its recovery message behind. Different skills
    /// never lend votes to one another, and checks at easier tiers cannot
    /// promote a learner past material they have actually tried.
    private func progress(_ track: PlanTrack, through end: Int? = nil) -> Progress {
        let initial: Int
        switch track {
        case .vocabulary: initial = startingBand
        case .conversation: initial = conversationPreference ?? startingBand
        case .listening: initial = 0
        }
        var state = Progress(tier: initial)
        var recent: [Check] = []
        var path = [Int: [UUID]]()
        for (index, check) in ledger.checks.enumerated() where check.track == track {
            if let end, index > end { break }
            guard check.beforeChoice != true else { continue }
            guard check.correct ? check.difficulty >= state.tier : check.difficulty <= state.tier else { continue }
            recent.removeAll { $0.item == check.item }
            recent.append(check)
            if recent.count > 4 { recent.removeFirst() }
            let up = state.tier < 3 && check.correct && recent.count >= 3 &&
                Self.majorityMass(matches: recent.filter(\.correct).count, trials: recent.count) >= 13.0 / 16
            let last = recent.suffix(3)
            let down = state.tier > 0 && !check.correct && last.count >= 2 &&
                Self.majorityMass(matches: last.filter { !$0.correct }.count, trials: last.count) >= 11.0 / 16
            guard up || down else { continue }
            let next = state.tier + (up ? 1 : -1)
            if end != nil {
                // Keep the witnesses for the shortest attested route from
                // the starting choice, plus the final step in either
                // direction. Closed loops need not be retained forever.
                let votes = recent.filter { $0.correct == up }.suffix(up ? 3 : 2)
                state.supportingChecks = (path[state.tier] ?? []) + votes.map(\.id)
                if abs(next - initial) > abs(state.tier - initial) { path[next] = state.supportingChecks }
            }
            state.tier = next
            state.position = index
            switch track {
            case .vocabulary:
                state.change = up ? "Three phrases matched. Try a harder set." : "The next set uses simpler phrases."
            case .listening:
                state.change = up ? "Try listening with less help." : "Try listening with the text nearby."
            case .conversation:
                state.change = up ? "Try a more detailed reply next time." : "Start the next conversation with a shorter reply."
            }
            recent.removeAll()
        }
        if end != nil { state.supportingChecks += recent.map(\.id) }
        return state
    }

    // Compact only the oldest segment. At most three outward steps, one
    // inward step and four open observations can be needed, so 18 always
    // leaves room. Every retained signal can still be retracted by ID.
    private mutating func compact(_ track: PlanTrack) {
        let relevant = ledger.checks.indices.filter { ledger.checks[$0].track == track }
        guard relevant.count >= Self.window(track) else { return }
        let oldest = relevant.prefix(18)
        guard let end = oldest.last else { return }
        let keep = progress(track, through: end).supportingChecks
        let expired = Set(oldest.map { ledger.checks[$0].id }).subtracting(keep)
        ledger.checks.removeAll { expired.contains($0.id) }
    }

    @discardableResult
    mutating func setConversationLevel(_ level: Int) -> Bool {
        guard (0...3).contains(level) else { return false }
        ledger.calibration?.next = nil
        ledger.replyChoice = level
        for i in ledger.checks.indices where ledger.checks[i].track == .conversation {
            ledger.checks[i].beforeChoice = true
        }
        return true
    }

    func level(_ track: PlanTrack) -> Int { progress(track).tier }

    var nextPace: Int? { ledger.calibration?.next }

    mutating func completePace(_ tier: Int) {
        if tier == nextPace { ledger.calibration?.next = nil }
    }

    mutating func invitePace(after id: UUID, day: String, tier: Int) {
        guard let date = Self.dayNumber(day), (0...3).contains(tier) else { return }
        if var prior = ledger.calibration {
            guard date >= prior.day, prior.origin != id, !prior.since.contains(id) else { return }
            if prior.since.count < 5 { prior.since.append(id) }
            if date == prior.day || prior.since.count < 5 {
                ledger.calibration = prior
                return
            }
        }
        ledger.calibration = Calibration(origin:id,day:date,tier:tier)
    }

    func offersPace(for id: UUID) -> Bool {
        ledger.calibration?.origin == id && ledger.calibration?.since.isEmpty == true
    }

    /// The choice remains provisional until the learner confirms it. It
    /// cannot mutate the demonstrated track or a currently displayed task.
    @discardableResult
    mutating func choosePace(_ value: ReplyPace?, for id: UUID) -> Bool {
        guard offersPace(for:id), let source = ledger.calibration else { return false }
        guard let value else {
            ledger.calibration?.next = nil
            return true
        }
        let proposed = source.tier + value.rawValue
        guard (0...3).contains(proposed), proposed != level(.conversation),
              nextPace == nil else { return false }
        ledger.calibration?.next = proposed
        return true
    }

    mutating func clearCalibration() {
        ledger.calibration = nil
        greetedDay = nil
        ledger.supportedReplies = nil
        // Withdrawal retires callbacks without deleting the learner's
        // chosen level or their separate local history.
        for i in ledger.checks.indices where ledger.checks[i].track == .conversation {
            ledger.checks[i].quiet = true
        }
    }

    mutating func noteSupportedReply(_ id:UUID) {
        guard ledger.exposures?.contains(where:{$0.id == id && $0.track == .conversation}) == true,
              !wasSupported(id) else {return}
        ledger.supportedReplies=Array(((ledger.supportedReplies ?? []) + [id]).suffix(14))
    }

    func wasSupported(_ id:UUID) -> Bool {
        ledger.supportedReplies?.contains(id) == true
    }

    func hasEarlierReply(on day:String,retaining retained:(UUID,Int) -> Bool) -> Bool {
        guard let date=Self.dayNumber(day) else {return false}
        return ledger.checks.contains { check in
            check.track == .conversation && check.correct && check.beforeChoice != true &&
            check.quiet != true && check.day < date &&
            retained(check.id,check.item)
        }
    }

    mutating func claimGreeting(_ day:String) -> Bool {
        guard let date=Self.dayNumber(day), date != greetedDay else {return false}
        greetedDay=date
        return true
    }

    func tutorEvidence(for id: UUID) -> TutorEvidence {
        guard let check = ledger.checks.last(where: {
            $0.id == id && $0.track == .conversation && $0.beforeChoice != true && $0.quiet != true
        }) else { return .unknown }
        return check.correct ? .matched : .retry
    }

    func movesUp(with id: UUID) -> Bool {
        let move = progress(.conversation).position
        guard ledger.checks.indices.contains(move) else { return false }
        return ledger.checks[move].id == id && ledger.checks[move].correct
    }
    var change: String? {
        [PlanTrack.vocabulary, .listening, .conversation].map { progress($0) }
            .max(by: { $0.position < $1.position })?.change
    }

    func checkedToday(_ item: Int, day: String, track: PlanTrack = .vocabulary) -> Bool {
        guard let date = Self.dayNumber(day) else { return false }
        return wasRevealed(item, date: date, track: track) ||
            ledger.checks.contains { $0.day == date && $0.track == track && $0.item == item }
    }

    /// Unsure, helped and edited answers are neutral. A same-day retry after
    /// seeing a translation, a model or a transcript is no longer the first
    /// unaided attempt. Keep the item key only, separate from scored checks.
    @discardableResult
    mutating func noteExposure(item: Int, day: String, track: PlanTrack = .vocabulary,
                               id: UUID = UUID()) -> Bool {
        let marker = Exposure(id: id, track: track, item: item)
        guard marker.valid, let date = Self.dayNumber(day),
              !checkedToday(item, day: day, track: track),
              !ledger.checks.contains(where: { $0.id == id }),
              ledger.exposures?.contains(where: { $0.id == id }) != true else { return false }
        if ledger.exposureDay != date { ledger.exposureDay = date; ledger.exposures = [] }
        ledger.exposures?.append(marker)
        return true
    }

    private func wasRevealed(_ item: Int, date: Int, track: PlanTrack) -> Bool {
        ledger.exposureDay == date && ledger.exposures?.contains(where: { $0.item == item && $0.track == track }) == true
    }

    func nextQuestion(seed: UInt64, excluding: Set<Int> = [], day: String? = nil) -> PlacementQuestion {
        var draw = PlacementDraw(state: seed)
        let checks = ledger.checks.filter { $0.track == .vocabulary }
        let exposures = (ledger.exposures ?? []).filter { $0.track == .vocabulary }.map(\.item)
        let seen = ledger.cards + checks.map(\.item) + exposures
        var today = Set<Int>()
        if let day, let date = Self.dayNumber(day) {
            today = Set(checks.filter { $0.day == date }.map(\.item))
            if date == ledger.exposureDay { today.formUnion(exposures) }
        }
        return PlacementBank.pick(band: band, recent: seen, draw: &draw, excluding: excluding, reviewed: today)
    }

    private static func dayNumber(_ day: String) -> Int? {
        guard day.utf8.count == 10, let date = Int(day.replacingOccurrences(of: "-", with: "")),
              Self.validDay(date), day == String(format: "%04d-%02d-%02d", date/10000, date/100%100, date%100)
        else { return nil }
        return date
    }

    /// Day keys are local YYYY-MM-DD. Persist only a checked numeric day,
    /// never an arbitrary caller string or a private transcript.
    private static func validDay(_ value: Int) -> Bool {
        guard (10000101...99991231).contains(value) else { return false }
        let y = value / 10000, m = value / 100 % 100, d = value % 100
        let leap = y % 400 == 0 || (y % 4 == 0 && y % 100 != 0)
        let lengths = [0,31,leap ? 29 : 28,31,30,31,30,31,31,30,31,30,31]
        return (1...12).contains(m) && (1...lengths[m]).contains(d)
    }

    @discardableResult
    mutating func record(id: UUID, day: String, track: PlanTrack, item: Int,
                         difficulty: Int, outcome: PlanOutcome) -> Bool {
        guard outcome == .correct || outcome == .miss, let date = Self.dayNumber(day),
              !wasRevealed(item, date: date, track: track),
              ledger.exposures?.contains(where: { $0.id == id }) != true,
              !ledger.checks.contains(where: {
                  $0.id == id || ($0.day == date && $0.track == track && $0.item == item)
              }) else { return false }
        let check = Check(id: id, day: date, track: track, item: item,
                          difficulty: difficulty, correct: outcome == .correct)
        guard check.valid else { return false }
        if ledger.exposureDay != date { ledger.exposureDay = nil; ledger.exposures = nil }
        compact(track)
        ledger.checks.append(check)
        return true
    }

    /// Authored exact replies work offline. In the connected path, a
    /// matching assessment can recognise a paraphrase. Unknown free text
    /// stays neutral. A dictation mismatch could be a transcription error.
    @discardableResult
    mutating func recordReply(id: UUID, day: String, scene: Int, text: String, source: String,
                              assisted: Bool, fromPlay: Bool, eligible: Bool,
                              accepted: [String] = [], difficulty: Int = 0,
                              assessment: TutorEvidence = .unknown) -> Bool {
        guard eligible, !fromPlay, !assisted, source == "Typed" || source == "Dictated",
              (0...6).contains(scene), (0...3).contains(difficulty), text.utf16.count <= 600 else { return false }
        let fallback = [
            ["Un café, s’il vous plaît.", "Un café, merci.", "Je voudrais un café."],
            ["À Nantes, s’il vous plaît.", "À Nantes, merci.", "Je vais à Nantes."],
            ["Un croissant, merci.", "Un croissant, s’il vous plaît.", "Je voudrais un croissant."],
            ["Oui, avec plaisir !", "Avec plaisir !", "Oui, volontiers."],
            ["Pour deux, merci.", "Pour deux, s’il vous plaît.", "Pour deux."],
            ["À midi.", "À midi, merci.", "À midi, s’il vous plaît."],
            ["Deux pièces.", "Deux pièces, merci.", "Deux pièces, s’il vous plaît."]
        ]
        guard !accepted.isEmpty || difficulty == 0 else { return false }
        let candidates = accepted.isEmpty ? fallback[scene] : accepted
        let input = Self.words(text)
        guard !input.isEmpty else { return false }
        let exact = candidates.contains(where: { Self.words($0) == input })
        let outcome: PlanOutcome
        switch assessment {
        case .matched: outcome = .correct
        case .unknown:
            guard exact else { return false }
            outcome = .correct
        case .retry:
            guard source == "Typed", !exact else { return false }
            outcome = .miss
        }
        return record(id: id, day: day, track: .conversation, item: scene,
                      difficulty: difficulty, outcome: outcome)
    }

    private static func words(_ text: String) -> [String] {
        let french = Locale(identifier: "fr_FR")
        let normalized = text.folding(options: [.caseInsensitive, .diacriticInsensitive], locale: french)
        return normalized.components(separatedBy: CharacterSet.alphanumerics.inverted).filter { !$0.isEmpty }
    }

    @discardableResult
    mutating func remove(id: UUID) -> Bool {
        let supported = wasSupported(id)
        if supported { ledger.supportedReplies?.removeAll { $0 == id } }
        if ledger.calibration?.origin == id { ledger.calibration = nil }
        else { ledger.calibration?.since.removeAll { $0 == id } }
        if let i = ledger.exposures?.firstIndex(where: { $0.id == id }) {
            ledger.exposures?.remove(at: i)
            if ledger.exposures?.isEmpty == true { ledger.exposures = nil; ledger.exposureDay = nil }
            return true
        }
        guard let offset = ledger.checks.firstIndex(where: { $0.id == id }) else { return supported }
        ledger.checks.remove(at: offset)
        return true
    }

    mutating func resetProgress() {
        clearCalibration()
        ledger.checks.removeAll()
        ledger.exposureDay = nil
        ledger.exposures = nil
    }
}

private enum PlacementBank {
    private struct Phrase {
        let id: Int
        let prompt: String
        let meaning: String
        let alternatives: [String]
        var band: Int { id / 100 - 1 }

        init(_ id: Int, _ prompt: String, _ meaning: String, _ a: String, _ b: String) {
            self.id = id
            self.prompt = prompt
            self.meaning = meaning
            alternatives = [a, b]
        }
    }

    static var count: Int { items.count }

    static func difficulty(_ item: Int) -> Int? { items.first { $0.id == item }?.band }

    static func pick(band: Int, recent: [Int], draw: inout PlacementDraw,
                     excluding: Set<Int> = [], reviewed: Set<Int> = []) -> PlacementQuestion {
        let level = items.filter { $0.band == band }
        let eligible = level.filter { !excluding.contains($0.id) }
        let fresh = eligible.filter { !reviewed.contains($0.id) }
        // Current exercise exclusions outrank the day boundary. Review is
        // available only once every remaining item has been seen today.
        let pool = !fresh.isEmpty ? fresh : eligible.isEmpty ? level : eligible
        let seen = Set(recent)
        let unseen = pool.filter { !seen.contains($0.id) }
        let phrase: Phrase
        if unseen.isEmpty {
            // Once the bank has been seen, rotate among the oldest cards.
            // An unscored review does not reorder evidence, so a fixed
            // "oldest only" rule would keep serving the same item.
            let oldest = pool.sorted { left, right in
                (recent.lastIndex(of: left.id) ?? -1) < (recent.lastIndex(of: right.id) ?? -1)
            }
            phrase = oldest[draw.slot(min(oldest.count, 4))]
        } else {
            phrase = unseen[draw.slot(unseen.count)]
        }
        var options = phrase.alternatives
        if draw.slot(2) == 1 { options.reverse() }
        let index = draw.slot(3)
        options.insert(phrase.meaning, at: index)
        return PlacementQuestion(id: phrase.id, band: band, prompt: phrase.prompt,
                                instruction: band < 3 ? "What does this mean?" : "What’s the closest meaning?",
                                options: options, translation: phrase.meaning, correctIndex: index)
    }

    // Use stable IDs across releases. New senses get new IDs. Grouping the
    // options around one intent avoids rewarding a single matching noun.
    private static let items: [Phrase] = [
        Phrase(100, "Un thé, merci.", "Tea, please.", "Coffee, please.", "Milk, please."),
        Phrase(101, "Bonsoir !", "Good evening!", "Good night!", "Good morning!"),
        Phrase(102, "À demain !", "See you tomorrow!", "See you tonight!", "See you next week!"),
        Phrase(103, "J’ai faim.", "I’m hungry.", "I’m thirsty.", "I’m tired."),
        Phrase(104, "Deux billets.", "Two tickets.", "Three tickets.", "One ticket."),
        Phrase(105, "C’est à gauche.", "It’s on the left.", "It’s on the right.", "It’s straight ahead."),
        Phrase(106, "Il fait chaud.", "It’s hot.", "It’s cold.", "It’s raining."),
        Phrase(107, "La porte est ouverte.", "The door is open.", "The door is closed.", "The door is locked."),
        Phrase(108, "Voici ma sœur.", "This is my sister.", "This is my mother.", "This is my daughter."),
        Phrase(109, "Un peu d’eau.", "A little water.", "Some bread.", "A little milk."),
        Phrase(110, "C’est trop cher.", "It’s too expensive.", "It’s too late.", "It’s too small."),
        Phrase(111, "Je suis ici.", "I’m here.", "I’m there.", "I’m leaving."),
        Phrase(112, "Ma valise est rouge.", "My suitcase is red.", "My suitcase is green.", "My suitcase is black."),
        Phrase(113, "Où est le pain ?", "Where’s the bread?", "Where’s the cheese?", "Where’s the butter?"),
        Phrase(114, "À pied.", "On foot.", "By train.", "By car."),
        Phrase(115, "Il est huit heures.", "It’s eight o’clock.", "It’s six o’clock.", "It’s ten o’clock."),

        Phrase(200, "On se voit ce soir ?", "Shall we meet tonight?", "Shall we meet tomorrow?", "Shall we meet this morning?"),
        Phrase(201, "Vous avez une table dehors ?", "Do you have a table outside?", "Do you have a table inside?", "Do you have a table upstairs?"),
        Phrase(202, "Le train a du retard.", "The train is running late.", "The train is on time.", "The train has left."),
        Phrase(203, "Je cherche mes clés.", "I’m looking for my keys.", "I’ve found my keys.", "I’m lending you my keys."),
        Phrase(204, "Le magasin ferme à midi.", "The shop closes at noon.", "The shop opens at noon.", "The shop closes at midnight."),
        Phrase(205, "Il reste une place.", "One seat is left.", "No seats are left.", "A row of seats is left."),
        Phrase(206, "Je prends le suivant.", "I’ll take the next one.", "I’ll take the last one.", "I’ll take both of them."),
        Phrase(207, "Tu veux encore du riz ?", "Would you like more rice?", "Have you finished your rice?", "Did you buy the rice?"),
        Phrase(208, "Je reviens dans cinq minutes.", "I’ll be back in five minutes.", "I’ll stay for five minutes.", "I got back five minutes ago."),
        Phrase(209, "Vous payez ensemble ?", "Are you paying together?", "Are you paying separately?", "Are you paying by card?"),
        Phrase(210, "Je n’ai pas de monnaie.", "I don’t have any change.", "I don’t have a ticket.", "I don’t have time."),
        Phrase(211, "Tu peux parler moins vite ?", "Could you speak more slowly?", "Could you speak more loudly?", "Could you speak a little faster?"),
        Phrase(212, "J’attends le bus devant la gare.", "I’m waiting for the bus in front of the station.", "I’m waiting for the bus behind the station.", "I’m waiting for the bus inside the station."),
        Phrase(213, "Il faut descendre ici.", "We need to get off here.", "We need to get on here.", "We need to wait here."),
        Phrase(214, "Vous avez une taille au-dessus ?", "Do you have one size larger?", "Do you have one size smaller?", "Do you have the same size?"),
        Phrase(215, "On déjeune chez moi ?", "Shall we have lunch at my place?", "Shall we have lunch at yours?", "Shall we have dinner at my place?"),

        Phrase(300, "J’ai failli rater mon train.", "I almost missed my train.", "I missed my train again.", "I often miss my train."),
        Phrase(301, "Je viens de lui écrire.", "I’ve just written to them.", "I’m about to write to them.", "They’ve just written to me."),
        Phrase(302, "Il n’y a plus de tables libres.", "There are no free tables left.", "A few tables are still free.", "More tables have just opened up."),
        Phrase(303, "À ta place, j’attendrais demain.", "If I were you, I’d wait until tomorrow.", "I waited for you until the next day.", "I’ll meet you at your place tomorrow."),
        Phrase(304, "J’y habite depuis trois ans.", "I’ve lived there for three years.", "I left there three years ago.", "I’ll move there in three years."),
        Phrase(305, "On m’a demandé de rappeler.", "They asked me to call back.", "I asked them to call back.", "They promised to call me back."),
        Phrase(306, "Tu peux me le rendre avant jeudi ?", "Can you return it before Thursday?", "Can you lend it to me on Thursday?", "Can I return it after Thursday?"),
        Phrase(307, "Il ne reste que dix minutes.", "Only ten minutes are left.", "More than ten minutes are left.", "Ten minutes have already passed."),
        Phrase(308, "On a repoussé la réunion d’une heure.", "The meeting is an hour later.", "The meeting is an hour earlier.", "The meeting lasts an hour longer."),
        Phrase(309, "J’avais déjà payé en ligne.", "I’d already paid online.", "I still had to pay online.", "I couldn’t pay online."),
        Phrase(310, "Dès que tu arrives, préviens-moi.", "Let me know as soon as you arrive.", "Let me know before you leave.", "I’ll let you know when I arrive."),
        Phrase(311, "Il faut que j’en achète deux.", "I need to buy two of them.", "I just bought two of them.", "I need to sell two of them."),
        Phrase(312, "Je préfère qu’on se retrouve ailleurs.", "I’d rather we met somewhere else.", "I’d rather we met a little later.", "I’d rather we came back together."),
        Phrase(313, "Je n’en ai jamais entendu parler.", "I’ve never heard of it.", "I’ve never spoken about it.", "I don’t hear about it anymore."),
        Phrase(314, "Elle aurait aimé venir aussi.", "She would have liked to come too.", "She’d still like to come later.", "She used to enjoy coming here."),
        Phrase(315, "Je te la prêterai si tu veux.", "I’ll lend it to you if you like.", "I’ll borrow it from you if you like.", "I’ll return it to you if you like."),

        Phrase(400, "Ce n’est pas faute d’avoir essayé.", "It’s not for lack of trying.", "There was no point in trying.", "Trying was the wrong thing to do."),
        Phrase(401, "J’ai beau insister, rien n’y fait.", "No matter how much I insist, it’s no use.", "I’d better insist before it’s too late.", "I only get results when I insist."),
        Phrase(402, "Encore faut-il qu’il soit d’accord.", "He still needs to agree, though.", "He’s agreed to it again.", "He really should have agreed earlier."),
        Phrase(403, "Ça ne tient qu’à toi.", "It’s entirely up to you.", "It only affects you.", "You can’t decide this alone."),
        Phrase(404, "Il a fini par me poser un lapin.", "He ended up standing me up.", "He ended up giving me a lift.", "He ended up asking me out."),
        Phrase(405, "J’y suis pour quelque chose.", "I had a hand in it.", "I was there to collect something.", "I had nothing to do with it."),
        Phrase(406, "Je n’en reviens toujours pas.", "I still can’t get over it.", "I’m still on my way back.", "I still won’t go back there."),
        Phrase(407, "Elle a pris les devants.", "She took the initiative.", "She faced the consequences.", "She took all the credit."),
        Phrase(408, "Autant le lui dire tout de suite.", "We might as well tell them now.", "We’ve told them enough already.", "We should let them tell us first."),
        Phrase(409, "Ce n’est que partie remise.", "We’ll do it another time.", "We’ve decided to give it up.", "It’s partly our fault."),
        Phrase(410, "J’aurais dû m’en douter.", "I should have seen it coming.", "I ought to have doubted myself.", "I shouldn’t have suspected a thing."),
        Phrase(411, "Il s’en est fallu de peu.", "It was a close call.", "It hardly mattered.", "It took very little effort."),
        Phrase(412, "Sous prétexte de m’aider, il a tout changé.", "He used helping me as an excuse to change it all.", "He changed nothing until I offered to help.", "I asked him to change it all so I could help."),
        Phrase(413, "On n’est pas près de rentrer.", "We won’t be home anytime soon.", "We’re almost ready to go home.", "We weren’t planning to go home."),
        Phrase(414, "Je ne lui en veux pas.", "I don’t hold it against them.", "I don’t want any from them.", "I won’t be asking them for it."),
        Phrase(415, "Pour un peu, j’aurais dit oui.", "I very nearly said yes.", "I said yes for a small fee.", "I agreed to do a little.")
    ]
}

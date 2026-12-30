import Foundation

// These types only live for an open room. Only the bounded input is encodable.
// In particular, feedback, evidence and user identifiers cannot enter history.
struct TutorPair: Encodable, Sendable {
    let learner, tutor: String
}

struct TutorInput: Encodable, Sendable {
    let scene, level: Int
    let text, mode: String
    let assisted: Bool
    let history: [TutorPair]

    func encoded() throws -> Data {
        guard (0...6).contains(scene), (0...3).contains(level),
              ["typed","dictated"].contains(mode), history.count <= 4,
              Self.valid(text,limit:600), history.allSatisfy({
                  Self.valid($0.learner,limit:600) && Self.valid($0.tutor,limit:240)
              }) else { throw TutorFault.input }
        let encoder=JSONEncoder()
        encoder.outputFormatting=[.withoutEscapingSlashes]
        return try encoder.encode(self)
    }

    static func valid(_ value:String, limit:Int) -> Bool {
        !value.isEmpty && value.utf16.count <= limit &&
        value.rangeOfCharacter(from:.alphanumerics) != nil &&
        !containsPrivateData(value) &&
        value.range(of:#"[\x00-\x08\x0b-\x1f\x7f-\x9f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]"#,options:.regularExpression)==nil
    }
    // Match the server's transport checks before a draft leaves the phone.
    static func containsPrivateData(_ value:String) -> Bool {
        value.range(of:#"(?i)https?:|www\.|[\w.-]+@[\w.-]+\.[a-z]{2,}|\bsk-[\w-]{12}|\bBearer\s+[\w-]{20}|\+?\d(?:[ (.-]?\d){8,}"#,options:.regularExpression) != nil
    }
    static func clean(_ text:String) -> String {
        text.components(separatedBy:.whitespacesAndNewlines).filter{!$0.isEmpty}.joined(separator:" ")
    }
}

enum TutorFault: Error {case input, malformed}
enum TutorDecision: String, Decodable, Sendable { case matched, partial, off_target, uncertain }
enum TutorFocus: String, Decodable, Sendable { case vocabulary, grammar, meaning, none }

struct TutorResponse: Decodable, Sendable {
    let reply, meaning, feedback, correction, translation, evidence:String
    let focus: TutorFocus
    let verdict: TutorDecision
    let eligible: Bool

    // Always treat model text as data, including when a response passes JSON schema.
    static func decode(_ data:Data, for input:TutorInput) throws -> Self {
        guard data.count <= 8192,
              let value=try? JSONDecoder().decode(Self.self,from:data) else {throw TutorFault.malformed}
        let fields=[(value.reply,240),(value.meaning,280),(value.feedback,240)]
        let extras=[(value.correction,240),(value.translation,280),(value.evidence,240)]
        guard fields.allSatisfy({TutorInput.valid($0.0,limit:$0.1)}),
              extras.allSatisfy({$0.0.isEmpty || TutorInput.valid($0.0,limit:$0.1)}),
              value.correction.isEmpty == value.translation.isEmpty,
              value.reply.lowercased() != input.text.lowercased(),
              (fields+extras).allSatisfy({ field in
                  field.0.range(of:#"(?i)(https?:|www\.|</?\w|[\w.-]+@[\w.-]+|\bsk-\w{12}|[\r\n])"#,options:.regularExpression) == nil
              }) else { throw TutorFault.malformed }
        guard value.evidence.isEmpty || input.text.contains(value.evidence) else {throw TutorFault.malformed}
        if value.eligible {
            guard input.history.isEmpty, !input.assisted, value.verdict == .matched,
                  value.correction.isEmpty, !value.evidence.isEmpty else {throw TutorFault.malformed}
        }
        return value
    }

    // The relay and client must agree. The model can never change an app setting,
    // give points, grade pronunciation or submit a proficiency level.
    func outcome(for input:TutorInput) -> TutorEvidence {
        guard input.history.isEmpty, !input.assisted,
              !evidence.isEmpty, input.text.contains(evidence) else { return .unknown }
        if eligible && verdict == .matched && correction.isEmpty { return .matched }
        guard !eligible, verdict == .off_target, input.mode == "typed", evidence==input.text,
              !input.text.contains("?") else {return .unknown}
        let words=" " + input.text.folding(options:[.caseInsensitive,.diacriticInsensitive],locale:Locale(identifier:"fr"))
            .components(separatedBy:CharacterSet.alphanumerics.inverted).filter{!$0.isEmpty}.joined(separator:" ")+" "
        func has(_ pattern:String) -> Bool {words.range(of:" ("+pattern+") ",options:.regularExpression) != nil}
        guard !has("ne|n|pas|jamais|ni|non|ou|sans|sauf|plutot|peut etre") else {return .unknown}
        let wrong:Bool
        switch (input.scene,input.level) {
        case (1,1...3): wrong = !has("nantes") && has("(a|pour|vers) (paris|lyon|marseille|lille|rennes|bordeaux|toulouse)")
        case (0,1): wrong = has("sur place") && !has("emporter")
        case (2,1): wrong = !has("deux|2") && has("(1|3|4|5|6|un|trois|quatre|cinq|six) croissants?")
        case (5,1): wrong = !has("deux|quatorze|2|14|demie|30|14h30|2h30") && has("midi|minuit|(?:0?3|15)h(?:00)?|(?:0?3|15) (?:h(?: 00)?|00)|(?:trois|quinze) heures?")
        default: wrong = false
        }
        return wrong ? .retry : .unknown
    }
}

struct TutorExchange: Identifiable, Sendable {
    let id:UUID
    let learner:String
    let response:TutorResponse
    var pair:TutorPair {TutorPair(learner:learner,tutor:response.reply)}
}

struct TutorSubmission: Sendable {
    let id=UUID()
    let session,receipt:UUID
    let input:TutorInput
    let draft:String
    let originatedInVoice:Bool
}

struct TutorThread {
    private(set) var pending:TutorSubmission?
    private(set) var exchanges:[TutorExchange]=[]
    private(set) var count=0
    var notice:String?
    var last:TutorResponse? {exchanges.last?.response}
    var busy:Bool {pending != nil}

    mutating func begin(draft:String,scene:Int,level:Int,dictated:Bool,assisted:Bool,
                        session:UUID,receipt:UUID) -> TutorSubmission? {
        guard !busy else {return nil}
        let text=TutorInput.clean(draft)
        let input=TutorInput(scene:scene,level:level,text:text,mode:dictated ? "dictated":"typed",
                             assisted:assisted,history:exchanges.map(\.pair))
        guard (try? input.encoded()) != nil else {
            notice=text.utf16.count>600 ? "Shorten your reply to 600 characters." :
                TutorInput.containsPrivateData(text) ? "Leave out contact details, links and private codes." :
                "Use plain text with at least one word or number."
            return nil
        }
        let item=TutorSubmission(session:session,receipt:receipt,input:input,draft:draft,originatedInVoice:dictated)
        pending=item
        notice=nil
        return item
    }

    func isCurrent(_ item:TutorSubmission, session:UUID,receipt:UUID?,draft:String) -> Bool {
        pending?.id == item.id && item.session==session && item.receipt==receipt && item.draft==draft
    }

    mutating func accept(_ item:TutorSubmission, response:TutorResponse,
                         session:UUID,receipt:UUID?,draft:String) -> Bool {
        guard isCurrent(item,session:session,receipt:receipt,draft:draft) else {return false}
        exchanges.append(TutorExchange(id:item.id,learner:item.input.text,response:response))
        if exchanges.count>4 { exchanges.removeFirst(exchanges.count-4) }
        count+=1
        pending=nil
        notice=nil
        return true
    }

    mutating func interrupt(_ message:String?=nil) {
        pending=nil
        notice=message
    }
}

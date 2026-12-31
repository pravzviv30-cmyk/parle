import Foundation

// Compile with TempoPlacement.swift. No simulator, learner profile or relay required.
@main
struct PlacementChecks {
    enum Answer { case match, miss, unsure }

    static func check(_ answers: [Answer], seed: UInt64, expected: Int?) throws {
        var round = PlacementRound(seed: seed)
        for answer in answers {
            guard let card = round.question else { fatalError("Check ended early at seed \(seed)") }
            let choice: Int?
            switch answer {
            case .match: choice = card.correctIndex
            case .miss: choice = (card.correctIndex + 1) % card.options.count
            case .unsure: choice = nil
            }
            let accepted = round.answer(id: card.id, choice: choice)
            precondition(accepted)
        }
        guard var plan = round.result else { fatalError("Missing result at seed \(seed)") }
        precondition(plan.placed == (expected != nil))
        precondition(plan.band == (expected ?? 0))
        precondition(plan.level(.conversation) == plan.band)
        precondition(plan.level(.listening) == 0)
        if let expected, expected > 0 {
            precondition(plan.summary.contains("\(answers.count) written phrases"))
        }

        let writtenTitle = plan.title
        plan.setConversationLevel(2)
        let data = try JSONEncoder().encode(plan)
        let restored = try JSONDecoder().decode(AdaptivePlan.self, from: data)
        precondition(restored.conversationPreference == 2)
        precondition(restored.level(.conversation) == 2)
        precondition(restored.title == writtenTitle && restored.level(.listening) == 0)
    }

    static func main() throws {
        for seed in UInt64(1)...50 {
            try check([.unsure, .unsure, .unsure], seed: seed, expected: nil)
            try check([.miss, .unsure, .unsure], seed: seed, expected: 0)
            try check([.miss, .miss, .miss], seed: seed, expected: 0)
            try check([.match, .miss, .match, .miss, .match, .match], seed: seed, expected: 1)
            try check([.match, .match, .miss, .match, .miss, .match], seed: seed, expected: 2)
            try check([.match, .match, .match, .match, .match], seed: seed, expected: 3)
        }
        print("Passed 300 placement and plan restoration checks.")
    }
}

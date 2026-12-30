import SwiftUI

/// Only learner-submitted text and replies from the open room. A short transcript
/// keeps long conversations usable and puts the active question last.
struct TutorTranscript: View {
    let thread:TutorThread
    let scene:Lesson
    let tutor:String
    let translated:Bool
    var body:some View {
        if thread.count>0 {
            VStack(alignment:.leading,spacing:14) {
                if thread.count > thread.exchanges.count {
                    DetailNote("Last four exchanges")
                } else {
                    line(tutor, scene.question, english:scene.translation)
                }
                ForEach(thread.exchanges) { item in
                    line("You",item.learner)
                    if item.id != thread.exchanges.last?.id {
                        line(tutor,item.response.reply,english:item.response.meaning)
                    }
                }
                Divider()
            }
        }
    }
    private func line(_ speaker:String,_ text:String,english:String?=nil) -> some View {
        VStack(alignment:.leading,spacing:4) {
            Text(speaker).font(.footnote.weight(.medium)).foregroundStyle(Color.tempoDetail)
            Text(text).font(.body.weight(.medium)).textSelection(.enabled)
            if translated, let english {DetailNote(english)}
        }.accessibilityElement(children:.combine)
    }
}

struct TutorNote:View {
    let answer:TutorResponse
    var goal:String?=nil
    var body:some View {
        VStack(alignment:.leading,spacing:8) {
            if !answer.correction.isEmpty {
                Text(answer.correction).font(.headline).textSelection(.enabled)
                Text(answer.translation).font(.subheadline).foregroundStyle(Color.tempoDetail)
            }
            Text(answer.feedback).font(.body).accessibilityIdentifier("tutor.feedback")
            if let goal {
                Text("Try again with this goal").font(.subheadline.weight(.medium))
                Text(goal).font(.headline)
            }
        }
        .fixedSize(horizontal:false,vertical:true)
        .padding(16).frame(maxWidth:.infinity,alignment:.leading)
        .background(Color.tempoTint(0),in:RoundedRectangle(cornerRadius:19))
    }
}

struct TutorNotesPage:View {
    let answer:TutorResponse
    let goal:String?
    var body:some View {
        TempoPage {
            SectionLabel("Feedback on your last reply")
            TutorNote(answer:answer,goal:goal)
            SectionLabel("Next question")
            Text(answer.reply).font(.title3.weight(.semibold)).textSelection(.enabled)
            DetailNote(answer.meaning)
        }.navigationTitle("Conversation notes").navigationBarTitleDisplayMode(.inline)
    }
}

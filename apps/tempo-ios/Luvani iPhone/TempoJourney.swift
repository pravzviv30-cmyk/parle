import SwiftUI

extension Tempo {
    var conversations:[Attempt] {history ? attempts.filter{!$0.isListening} : []}
    // Two attempts are comparable only for one situation and the same input method.
    // A dictated draft is never assessed here as independent speech.
    var comparable:[Attempt] {
        guard let last=conversations.first(where:{$0.channel != nil}) else {return []}
        let comparable=conversations.filter{$0.channel != nil}
        for candidate in comparable {
            if let first=comparable.last(where:{$0.scene==candidate.scene && ($0.taskLevel ?? 0)==(candidate.taskLevel ?? 0) && $0.channel==candidate.channel}),
               first.id != candidate.id {return [first,candidate]}
        }
        return [last]
    }
    func openStamp(_ a:Attempt) {
        receiptID=a.id;showSample=false;go("receipt")
    }
}
private extension Attempt {
    var task:String { FrenchCourse.lesson(scene,level:taskLevel ?? 0).task }
    var channel:String? {
        switch kind {
        case "Typed", "Typed reply", "Typed with a hint": return "Typed"
        case "Dictated", "Dictated with a hint": return "Dictated"
        default: return nil
        }
    }
    var hint:Bool {kind.contains("hint")}
    var title:String {isListening ? "Three sounds" : lessons[scene].title}
    var readable:String {
        if kind=="Typed" || kind=="Typed reply" {return "Typed without a hint"}
        return kind
    }
    var caption:String {date.formatted(.dateTime.day().month(.abbreviated).hour().minute())}
    var tile:String {["coffee","train","bread","notes","cafe","book","notes"][scene]}
}

struct JourneyPage:View {
    let route:String
    var body:some View {
        switch route {
        case "plan":PracticePlan()
        case "stamp":Passport()
        case "receipt":StampReceipt()
        case "journal":Journal()
        case "recall":RecallPage()
        default:JourneyTabs()
        }
    }
}
private struct JourneyTabs:View {
    @State private var showDiscoveries = false
    @Environment(Tempo.self) private var app
    var body:some View {
        @Bindable var model=app
        TempoPage {
            ViewThatFits(in:.horizontal) {
                HStack(spacing:8){
                    Text("Journey").font(.largeTitle.bold()).fixedSize().accessibilityAddTraits(.isHeader)
                    Spacer(minLength:0)
                    passport.fixedSize()
                    ProfileButton()
                }
                VStack(alignment:.leading,spacing:5){
                    PageTitle("Journey")
                    passport
                }
            }
            if app.history {
                TempoSegment(label:"Journey view",options:["Path","Compare","Skills"],selection:$model.timeline,usesHaptics:false)
                    .accessibilityIdentifier("journey.view")
                if app.timeline==0 {
                    path
                    if let recent = app.discoveries.first {
                        ActionRow("Photo discoveries",recent.line.en,"camera",tone:2) {
                            showDiscoveries = true
                        }.accessibilityIdentifier("journey.photos")
                    }
                } else if app.timeline==1 {compare}
                else {skills}
            } else {
                Hero("Practice history is off","You can still practise. Turn history on to see future practice here.",mood:"rest")
                Primary("Open history settings","lock"){app.go("privacy")}
            }
        }
        .sheet(isPresented:$showDiscoveries) { EchoDiscoveries() }
    }
    private var passport:some View {
        Button {app.go("stamp")} label:{
            Label("Passport",systemImage:"book.closed").font(.subheadline.weight(.semibold)).frame(minHeight:44)
        }.accessibilityIdentifier("journey.passport")
    }
    @ViewBuilder private var path:some View {
        if app.attempts.isEmpty {
            Hero("Your practice starts here","Reply in French to add your first conversation.",mood:"curious",size:125)
            Primary(app.recommendedTask.task,"waveform"){app.prepare(app.nextLesson,withHint:app.suggestedCheck?.response=="help")}
            ActionRow("Try three sounds","Listen and match the phrases","speaker.wave.2",tone:1){app.go("drill")}
        } else {
            let trials=Array(app.attempts.prefix(3).reversed())
            let recent=app.attempts[0]
            Hero(recent.isListening ? "Three sounds" : recent.task,
                 recent.readable+" · "+recent.shortDate,mood:"proud",size:88)
            VStack(spacing:0) {
                ForEach(Array(trials.enumerated()),id:\.element.id){j,a in
                    Button{app.openStamp(a)}label:{
                        HStack(spacing:13){
                            ZStack{
                                VStack(spacing:0){
                                    Rectangle().fill(j==0 ? Color.clear : .tempoTint(0))
                                    Rectangle().fill(Color.tempoTint(0))
                                }.frame(width:3)
                                Image(systemName:a.isListening ? "speaker.wave.2" : a.channel=="Typed" ? "keyboard":"bubble.left")
                                    .foregroundStyle(Color.pen(a.isListening ? 1 : 0))
                                    .frame(width:40,height:40).background(Color.tempoTint(a.isListening ? 1 : 0),in:Circle())
                            }.frame(width:42)
                            VStack(alignment:.leading,spacing:3){
                                DetailNote(a.shortDate+" · "+a.title)
                                Text(a.readable).font(.headline)
                            }.padding(.vertical,13)
                            Spacer(minLength:2)
                            Image(systemName:"chevron.right").font(.footnote.bold()).foregroundStyle(Color.tempoDetail).accessibilityHidden(true)
                        }.foregroundStyle(Color.tempoInk).multilineTextAlignment(.leading).contentShape(Rectangle())
                    }.buttonStyle(TempoPress())
                }
                let helped = app.suggestedCheck?.response == "help"
                let sameGoal = !recent.isListening && app.nextLesson == recent.scene && (recent.taskLevel ?? 0) == app.replyLevel
                ActionRow(helped ? "Try with a hint" : sameGoal ? "Try it from memory" : "Next to try",app.recommendedTask.task,"arrow.right",tone:2){app.prepare(app.nextLesson,withHint:helped)}
            }
            Button {app.go("journal")} label: {
                Label("Practice history",systemImage:"clock.arrow.circlepath").frame(maxWidth:.infinity,minHeight:44)
            }
        }
        planRow
    }
    private var planRow:some View {
        ActionRow(app.plan==nil ? "Plan another try":"Change your plan",app.plan?.label ?? "Choose a time and a scene","calendar",tone:1){app.go("plan")}
    }
    @ViewBuilder private var compare:some View {
        let items=app.comparable
        if let first=items.first {
            let message=items.count==2
                ? (first.hint && !items[1].hint ? "This time you replied without a hint." : "Two replies to the same question.")
                : "Try the same question again to compare replies."
            Hero(first.task,message,mood:"think",size:73)
            ForEach(Array(items.enumerated()),id:\.element.id){ i,a in
                VStack(alignment:.leading,spacing:7) {
                    Text((i==0 ? "First try" : "Latest try")+" · "+a.caption).font(.footnote.weight(.medium)).foregroundStyle(Color.tempoDetail)
                    if !a.reply.isEmpty {Text(a.reply).font(.title3.weight(.semibold)).textSelection(.enabled)}
                    Text(a.readable).font(.subheadline.weight(.medium)).foregroundStyle(Color.pen(i))
                }.padding(16).frame(maxWidth:.infinity,alignment:.leading)
                    .background(Color.tempoTint(i),in:RoundedRectangle(cornerRadius:19))
            }
            if items.contains(where:{$0.reply.isEmpty}){ DetailNote("We keep dates and hints used. Replies last for one session.") }
            Primary("Try the same question","arrow.counterclockwise"){app.prepare(first.scene,level:first.taskLevel ?? 0)}
        } else {
            Hero("Compare two replies","Reply to the same question twice to see what changed.",role:1,mood:"curious")
            Primary("Try a conversation","waveform"){app.prepare(app.scene)}
        }
        ActionRow("Compare two recordings","Listen to your own takes","mic",tone:1){app.go("rehearsal")}
    }
    @ViewBuilder private var skills:some View {
        PlanLink()
        if let change=app.studyPlan.change { DetailNote(change) }
        let seen=Array(Set(app.conversations.map(\.scene))).sorted()
        if !seen.isEmpty {
            SectionLabel("Practised")
            ForEach(seen,id:\.self){i in
                let recent=app.conversations.first(where:{$0.scene==i})
                ActionRow(recent?.task ?? lessons[i].task,recent?.readable ?? "View practice",lessons[i].icon,tone:i%3){
                    if let recent {app.openStamp(recent)}
                }
            }
        }
        if let recent=app.attempts.first(where:{$0.isListening}) {
            ActionRow("Match spoken French",recent.readable,"speaker.wave.2",tone:1){app.openStamp(recent)}
        }
        let next=app.nextLesson
        let repeated=app.conversations.contains { $0.scene == next && ($0.taskLevel ?? 0) == app.replyLevel }
        SectionLabel(app.suggestedCheck?.response == "help" ? "Try with a hint" : repeated ? "Practise again":"Next to try")
        ActionRow(app.recommendedTask.task,lessons[next].title,lessons[next].icon,tone:2){app.prepare(next,withHint:app.suggestedCheck?.response=="help")}
        DetailNote("This shows what you’ve tried. Your speech hasn’t been assessed.")
        planRow
    }
}
private struct Journal:View {
    @Environment(Tempo.self) private var app
    var body:some View {
        TempoPage {
            if !app.history {ActionRow("History is off","Manage your preferences","lock"){app.go("privacy")}}
            else if app.attempts.isEmpty {
                Hero("Start with a reply","Your recent practice will appear here.",mood:"listen")
                Primary("Choose a conversation"){app.go("scenes")}
            } else {
                ForEach(app.attempts) { a in
                    ActionRow(a.title,a.readable+" · "+a.shortDate, a.isListening ? "speaker.wave.2":"bubble.left",tone:a.scene%3){app.openStamp(a)}
                }
            }
        }.navigationTitle("Practice history")
    }
}
private struct Passport: View {
    @Environment(Tempo.self) private var app
    @Environment(\.dynamicTypeSize) private var type
    private var stamps:[Attempt] {
        var seen=Set<String>()
        return app.attempts.filter{seen.insert(Tempo.dateKey($0.date)+($0.isListening ? "listen":"scene\($0.scene)")).inserted}
    }
    var body:some View {
        TempoPage {
            if !app.history {
                DetailNote("Practice history is off.")
                Primary("Memory and history"){app.go("privacy")}
            } else {
                let all=stamps
                Hero(all.isEmpty ? "Your first stamp" : all.count==1 ? "One stamp":"\(all.count) stamps",
                     "Collect one stamp per scene each day, plus one for listening.",mood:all.isEmpty ? "rest" : "proud",size:92)
                if all.isEmpty {Primary("Try a scene","waveform"){app.prepare(app.scene)}}
                LazyVGrid(columns:[GridItem(.adaptive(minimum:type.isAccessibilitySize ? 260:138),spacing:12)],spacing:12) {
                    ForEach(all) {a in
                        Button {app.openStamp(a)} label:{
                            VStack(spacing:7) {
                                TopicIcon(a.tile,72)
                                Text(a.title).font(.headline).fixedSize(horizontal:false,vertical:true)
                                Text(a.shortDate).font(.subheadline).foregroundStyle(Color.tempoDetail)
                            }.padding(12).frame(maxWidth:.infinity,minHeight:165).foregroundStyle(Color.tempoInk)
                                .background(Color.tempoTint(a.isListening ? 1:a.scene%3),in:RoundedRectangle(cornerRadius:24))
                        }.buttonStyle(TempoPress())
                    }
                }
                ActionRow("Practice history","See every attempt","clock.arrow.circlepath"){app.go("journal")}
            }
        }.navigationTitle("French passport")
    }
}
private struct StampReceipt:View {
    @Environment(Tempo.self) private var app
    @State private var deleting=false
    var body:some View {
        TempoPage {
            if app.history,let a=app.attempts.first(where:{$0.id==app.receiptID}){
                VStack(spacing:6){
                    TopicIcon(a.tile,88).padding(.bottom,4)
                    Text(a.title).font(.title.bold())
                    DetailNote(a.readable+" · "+a.caption)
                }.multilineTextAlignment(.center).frame(maxWidth:.infinity)
                if !a.reply.isEmpty {
                    SectionLabel("Your reply")
                    Text(a.reply).textSelection(.enabled).font(.headline)
                }
                SectionLabel("Model phrase")
                ModelPhrase(index:a.scene,level:a.taskLevel ?? 0)
                if !a.isListening {
                    Menu {
                        ForEach(["used","help","again","clear"],id:\.self){ key in
                            Button(checkText(key)) {
                                app.respond(to:a.id,with:key)
                            }
                        }
                    } label:{
                        Label(a.response.map(checkText) ?? "Used this outside Luvani?",systemImage:"bubble.left.and.bubble.right")
                            .frame(maxWidth:.infinity,minHeight:44)
                    }.buttonStyle(.bordered)
                    if app.lastCheck==a.id {
                        ActionRow("For you",app.suggestedLesson(app.fieldScene(a)).task,a.response=="help" ? "lightbulb":"arrow.right",tone:2){
                            app.prepare(app.fieldScene(a),withHint:a.response=="help")
                        }
                    } else { DetailNote("Your answer can shape your next practice. You can clear it here.") }
                }
                Primary("Try this scene again","waveform"){app.prepare(a.scene,level:a.taskLevel ?? 0)}
                Button(role:.destructive){deleting=true}label:{Text("Remove this attempt").frame(maxWidth:.infinity,minHeight:44)}
                    .alert("Remove this attempt?",isPresented:$deleting){
                        Button("Remove",role:.destructive){
                            app.removeActivity(a)
                            if app.lastCheck==a.id {app.lastCheck=nil}
                            app.rehearsals.remove(a.scene)
                            app.persist();app.back()
                        }
                        Button("Cancel",role:.cancel){}
                    }message:{Text("The attempt and its check-in will be removed. Any voice takes for this scene will be cleared. Your daily mark stays.")}
            } else {DetailNote("This practice record is no longer available.")}
        }.navigationTitle("Practice detail").onDisappear{app.stopAudio()}
    }
    private func checkText(_ key:String)->String {
        switch key {
        case "used":return "I used it"
        case "help":return "I’d like help"
        case "again":return "Not yet"
        default:return "Clear my answer"
        }
    }
}
private struct PracticePlan:View {
    @Environment(Tempo.self) private var app
    @State private var date=Date().addingTimeInterval(3600)
    @State private var choice=0
    @State private var seeded=false
    var body:some View {
        TempoPage {
            Hero("Your next practice","Pin a conversation to Today.",role:1,mood:"think")
            LabeledContent("Conversation") { Picker("Conversation",selection:$choice){
                ForEach(lessons.indices,id:\.self){ i in Text(lessons[i].title).tag(i) }
            }.pickerStyle(.menu).labelsHidden() }
            DatePicker("When",selection:$date,in:Date.now...,displayedComponents:[.date,.hourAndMinute])
                .datePickerStyle(.compact)
            DetailNote("Your plan stays on this device. No notifications.")
            Primary("Save plan","checkmark"){
                let label=date.formatted(.dateTime.weekday(.abbreviated).month().day().hour().minute())
                app.plan=Agenda(scene:choice,date:date,label:label);app.root("home")
            }
            if app.plan != nil {
                TempoLink("Remove plan") {app.plan=nil;app.persist();app.back()}
            }
        }.navigationTitle("Plan practice").onAppear{
            guard !seeded else{return}
            seeded=true
            if let plan=app.plan {date=max(plan.date,Date.now);choice=plan.scene}
            else {choice=app.nextLesson}
        }
    }
}
struct RecallPage: View {
    @Environment(Tempo.self) private var app
    @State private var reveal=false
    var body:some View {
        let lesson=FrenchCourse.lesson(app.scene,level:app.recallTier)
        TempoPage {
            Hero(lesson.gloss,"Can you say it in French?",role:1,mood:reveal ? "nod" : "think",size:118)
            if reveal {
                ModelPhrase(index:app.scene,level:app.recallTier)
                Primary("Use it in a conversation","waveform"){app.prepare(app.scene,withHint:true,level:app.recallTier)}
            } else {
                Primary("Check the French","eye"){reveal=true}
            }
        }.navigationTitle("Recall").onDisappear{app.stopAudio()}
    }
}

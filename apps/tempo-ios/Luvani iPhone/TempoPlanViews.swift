import SwiftUI

// Diagnostic and daily practice share one question surface. Only the latter
// teaches the answer. Placement is committed once, on explicit acceptance.
struct PlanPage: View {
    let route: String
    @Environment(Tempo.self) private var app
    @ViewBuilder var body: some View {
        switch route {
        case "placement": PlanInvitation()
        case "checkFrench": FrenchCheck(practice:false)
        case "words": FrenchCheck(practice:true)
        case "planResult": StartingPoint(proposal:app.studyPlan)
        default: MyFrenchPlan()
        }
    }
}

private struct PlanInvitation: View {
    @Environment(Tempo.self) private var app
    @Environment(\.dynamicTypeSize) private var type
    @Environment(\.verticalSizeClass) private var vertical
    @Environment(\.horizontalSizeClass) private var horizontal
    var body: some View {
        let compact = type.isAccessibilitySize || vertical == .compact
        let inline = compact || horizontal == .regular
        let scene = lessons[app.scene]
        TempoPage(spacing:24) {
            Hero("Where should we start?",
                 "Try a few written phrases to find the right level for your first conversation.",
                 mood:"curious", size:compact ? 64 : 124)
                .padding(.top, horizontal == .regular && !compact ? 32 : 0)
            VStack(alignment:.leading,spacing:16) {
                intro("text.bubble", "Up to six quick choices", "There’s no timer. It’s fine to say you’re unsure.")
                intro(scene.icon, "Your first conversation", scene.title + " · We’ll adjust what you’re asked to say.")
            }.padding(.horizontal,6)
            if inline { actions }
        }
        .safeAreaInset(edge:.bottom) { if !inline { FirstFooter { actions } } }
        .modifier(FirstStep(index:3,skip:nil))
    }
    private func intro(_ symbol:String, _ title:String, _ detail:String) -> some View {
        HStack(alignment:.top,spacing:14) {
            Image(systemName:symbol).font(.headline).foregroundStyle(Color.tempoAccent)
                .frame(width:40,height:40).background(Color.tempoTint(0),in:RoundedRectangle(cornerRadius:14))
                .accessibilityHidden(true)
            VStack(alignment:.leading,spacing:4) {
                Text(title).font(.headline)
                DetailNote(detail)
            }
        }.accessibilityElement(children:.combine)
    }
    private var actions:some View {
        VStack(spacing:4) {
            Primary("Find my starting point") {
                guard app.route=="placement" else { return }
                app.go("checkFrench")
            }.accessibilityIdentifier("plan.check")
            TempoLink("Start with the basics") {
                guard app.route=="placement" else { return }
                app.selectPlan(AdaptivePlan())
                app.go("permissions")
            }.accessibilityIdentifier("plan.basics")
        }
    }
}

private let replyGoalLabels = ["Short reply", "Add a detail", "Full sentence", "Extra challenge"]

private struct StartingPoint:View {
    let proposal: AdaptivePlan
    @Environment(Tempo.self) private var app
    @Environment(\.dynamicTypeSize) private var type
    @Environment(\.verticalSizeClass) private var vertical
    @Environment(\.horizontalSizeClass) private var horizontal
    @AccessibilityFocusState private var resultFocus: Bool
    private var keepCurrentPlan: Bool { !app.canAcceptPlacement(proposal) }
    private var isRetake: Bool { app.inApp && !keepCurrentPlan }

    var body: some View {
        let compact = type.isAccessibilitySize || vertical == .compact
        let inline = compact || horizontal == .regular || isRetake
        let plan = keepCurrentPlan ? app.studyPlan : proposal
        let currentGoal = app.studyPlan.level(.conversation)
        let goal = keepCurrentPlan ? app.replyLevel : proposal.level(.conversation)
        let scene = keepCurrentPlan ? app.recommendedTask :
            FrenchCourse.lesson(app.inApp ? app.nextLesson : app.scene, level:goal)
        TempoPage(spacing:22) {
            Hero(plan.title,
                 keepCurrentPlan ? "You marked every phrase as unsure, so we’ll keep your current plan." : proposal.summary,
                 mood:keepCurrentPlan ? "care" : "proud", size:compact ? 64 : 82)
                .accessibilityElement(children:.combine)
                .accessibilityAddTraits(.isHeader)
                .accessibilityFocused($resultFocus)
                .padding(.top, horizontal == .regular && !compact ? 32 : 0)
            VStack(alignment:.leading,spacing:14) {
                VStack(alignment:.leading,spacing:4) {
                    Label("Written phrases",systemImage:"text.book.closed")
                    DetailNote(plan.focus)
                }.accessibilityElement(children:.combine)
                VStack(alignment:.leading,spacing:4) {
                    Label(keepCurrentPlan && app.nextReplyOverride != nil ? "Next reply goal" : "Reply goal",
                          systemImage:"text.bubble")
                    if isRetake && (currentGoal != goal || app.nextReplyOverride != nil) {
                        DetailNote("Current · " + replyGoalLabels[currentGoal])
                        if let override = app.nextReplyOverride {
                            DetailNote("Next conversation only · " + replyGoalLabels[override])
                        }
                        DetailNote("New · " + replyGoalLabels[goal])
                    } else {
                        DetailNote(replyGoalLabels[goal])
                    }
                }.accessibilityElement(children:.combine)
                VStack(alignment:.leading,spacing:4) {
                    Label(scene.title,systemImage:scene.icon)
                    DetailNote(scene.task)
                }.accessibilityElement(children:.combine)
            }.font(.headline).labelStyle(.titleAndIcon)
                .fixedSize(horizontal:false,vertical:true).padding(18)
                .frame(maxWidth:.infinity,alignment:.leading)
                .background(Color.tempoTint(0),in:RoundedRectangle(cornerRadius:21))
            if inline {
                VStack(alignment:.leading,spacing:12) {
                    if isRetake {
                        if app.nextReplyOverride != nil {
                            DetailNote("This replaces your one-time goal for the next conversation.")
                        }
                        DetailNote("Using this plan resets your reply goal and practice difficulty, including listening. You’ll keep your saved phrases and Journey.")
                    }
                    accept
                }
            }
        }
        .safeAreaInset(edge:.bottom){ if !inline { FirstFooter { accept } } }
        .onAppear { resultFocus = true }
        .navigationTitle("Your starting point")
    }
    private var accept:some View {
        Primary(keepCurrentPlan ? "Keep my plan" : app.inApp ? "Use this new plan" : "Use this plan") {
            guard ["checkFrench","planResult"].contains(app.route) else {return}
            app.acceptPlacement(proposal)
            if app.inApp { app.back() } else { app.go("permissions") }
        }.accessibilityIdentifier("plan.use")
    }
}

struct PlanLink: View {
    @Environment(Tempo.self) private var app
    var body: some View {
        ActionRow("Your plan",app.learning == nil ? "Find your starting point" : "Written phrases · " + app.studyPlan.title,
                  "point.3.connected.trianglepath.dotted",tone:0){app.go("learningPlan")}
            .accessibilityIdentifier("plan.open")
    }
}

private struct MyFrenchPlan: View {
    @Environment(Tempo.self) private var app
    var body: some View {
        let plan=app.studyPlan
        let scene=app.recommendedTask
        TempoPage {
            if app.learning == nil {
                Hero("Written phrases", "Try up to six written phrases to find a reply goal for your next conversation.",mood:"curious",size:82)
                Primary("Find my starting point") {app.go("checkFrench")}
                    .accessibilityIdentifier("plan.retake")
                TempoLink("Practise three phrases") {app.go("words")}
                    .accessibilityIdentifier("plan.practice")
            } else {
                Hero("Written phrases",plan.title + " · " + plan.focus,mood:"curious",size:82)
                Primary("Practise three phrases","text.bubble") {app.go("words")}
                    .accessibilityIdentifier("plan.practice")
            }
            SectionLabel("Conversation")
            Picker("Reply goal",selection:Binding(get:{app.studyPlan.level(.conversation)},set:{ index in
                var updated=app.studyPlan
                if updated.setConversationLevel(index) {app.learning=updated;app.persist()}
            })) {
                ForEach(replyGoalLabels.indices,id:\.self){ i in Text(replyGoalLabels[i]).tag(i) }
            }.pickerStyle(.menu).accessibilityIdentifier("plan.length")
                .frame(minHeight:44).padding(.vertical,-5)
            if let override = app.nextReplyOverride, replyGoalLabels.indices.contains(override) {
                VStack(alignment:.leading,spacing:2) {
                    DetailNote("Next conversation only · " + replyGoalLabels[override])
                    Button {
                        app.learning?.completePace(override)
                        app.persist()
                    } label:{
                        Text("Use my usual pace").fixedSize(horizontal:false,vertical:true)
                            .frame(maxWidth:.infinity,minHeight:44,alignment:.leading)
                            .contentShape(Rectangle())
                    }.accessibilityIdentifier("plan.usualPace")
                }
            }
            ActionRow(scene.title,scene.task,scene.icon,tone:1){app.prepare(app.nextLesson,withHint:app.suggestedCheck?.response=="help")}
            SectionLabel("Listening")
            ActionRow("Three sounds",app.listeningFocus,"speaker.wave.2",tone:2){app.go("drill")}
            DisclosureGroup("How your plan changes") {
                VStack(alignment:.leading,spacing:10) {
                    DetailNote("The written check suggests a starting reply goal. Listening starts separately.")
                    if app.history {
                        DetailNote("Each skill adjusts separately using first answers and replies we can verify. Hints, retries and Play scores don’t raise the difficulty. This doesn’t assess pronunciation.")
                        DetailNote("Turn off practice history to clear those adjustments. Your chosen starting point stays.")
                    } else {
                        DetailNote("Practice history is off. Your starting point and chosen reply goal guide your practice.")
                    }
                }.padding(.vertical,8)
            }.frame(minHeight:44)
            if let change = plan.change, app.history {
                Label(change,systemImage:"arrow.triangle.2.circlepath").font(.subheadline)
                    .fixedSize(horizontal:false,vertical:true).foregroundStyle(Color.tempoDetail)
            }
            if app.learning != nil {
                TempoLink(plan.placed ? "Check my starting point again" : "Find my starting point") {app.go("checkFrench")}
                    .accessibilityIdentifier("plan.retake")
            }
        }.navigationTitle("Your plan")
    }
}

/// An optional reflection. Only a separate acknowledgement changes one task.
/// The rating itself stays in this view, outside the learner's assessment.
struct TutorCalibration: View {
    @Environment(Tempo.self) private var app
    @Environment(\.dynamicTypeSize) private var type
    @State private var chosen:ReplyPace?
    private var current:Attempt? {
        if app.inApp { return app.activeTutorAttempt }
        guard !app.didEnter, app.route=="firstDone", app.history, app.shareWithOpenAI,
              let attempt=app.attempts.first, app.speech.attemptID==attempt.id,
              attempt.scene==app.scene, attempt.taskLevel==app.speech.taskLevel else {return nil}
        return attempt
    }

    var body: some View {
        if let attempt=current, app.studyPlan.offersPace(for:attempt.id),
           let tier=attempt.taskLevel {
            VStack(alignment:.leading,spacing:8) {
                if let next=app.studyPlan.nextPace {
                    let usual=app.studyPlan.level(.conversation)
                    Text(next > usual ? "A longer reply next time" : "A shorter reply next time")
                        .font(.headline).accessibilityAddTraits(.isHeader)
                    DetailNote("For one conversation. Your usual plan stays the same.")
                    Button {
                        apply(nil,attempt)
                        chosen=nil
                    } label:{
                        Text("Undo").font(.subheadline.weight(.semibold))
                            .frame(maxWidth:.infinity,minHeight:44,alignment:.leading)
                            .contentShape(Rectangle())
                    }.accessibilityIdentifier("pace.undo")
                } else {
                    Text("How did that feel?").font(.headline).accessibilityAddTraits(.isHeader)
                    let layout=type > .xLarge ? AnyLayout(VStackLayout(spacing:6)) : AnyLayout(HStackLayout(spacing:5))
                    layout {
                        ForEach(ReplyPace.allCases,id:\.rawValue) { rating in
                            let selected=chosen == rating
                            Button {
                                chosen=selected ? nil : rating
                            } label:{
                                Text(rating.title).font(.subheadline.weight(.medium))
                                    .multilineTextAlignment(.center)
                                    .fixedSize(horizontal:false,vertical:true)
                                    .padding(.horizontal,4).padding(.vertical,4)
                                    .frame(maxWidth:.infinity,minHeight:44)
                                    .foregroundStyle(selected ? Color.tempoPaper:Color.tempoInk)
                                    .background(selected ? Color.tempoInk : Color.tempoSoft,
                                                in:RoundedRectangle(cornerRadius:14))
                                    .contentShape(Rectangle())
                            }
                            .buttonStyle(TempoPress())
                            .accessibilityAddTraits(selected ? .isSelected:[])
                            .accessibilityIdentifier(rating.identifier)
                            .accessibilityHint("Show an option for your next reply. Your plan will stay the same.")
                        }
                    }
                    if let chosen {
                        suggestion(chosen,tier:tier,attempt:attempt)
                    }
                }
            }.padding(.vertical,4)
        }
    }

    @ViewBuilder private func suggestion(_ value:ReplyPace,tier:Int,attempt:Attempt) -> some View {
        let next=tier+value.rawValue
        let usual=app.studyPlan.level(.conversation)
        if next < 0 {
            DetailNote("You’re on the shortest reply. Tap Hint in your next conversation to see an example.")
        } else if next > 3 {
            DetailNote("You’re on the longest reply. Try adding a reason next time.")
        } else if next == usual {
            DetailNote(value == .right ? "We’ll keep this pace." :
                next > tier ? "Your next reply is already a little longer." : "Your next reply is already a little shorter.")
        } else {
            let title=value == .right ? "Keep this pace for one more reply" :
                next > tier ? "Try a longer reply next time" : "Try a shorter reply next time"
            Button { apply(value,attempt) } label:{
                Label(title,systemImage:"arrow.right")
                    .font(.body.weight(.medium)).fixedSize(horizontal:false,vertical:true)
                    .frame(maxWidth:.infinity,minHeight:44,alignment:.leading).contentShape(Rectangle())
            }.accessibilityIdentifier("pace.apply")
        }
    }
    private func apply(_ value:ReplyPace?,_ attempt:Attempt) {
        guard current?.id == attempt.id,
              app.learning?.choosePace(value,for:attempt.id) == true else{return}
        app.persist()
        UIAccessibility.post(notification:.announcement,argument:value==nil ? "Back to your usual pace." : "Next reply updated.")
    }
}

private struct FrenchCheck: View {
    let practice: Bool
    @Environment(Tempo.self) private var app
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.tempoQuiet) private var quiet
    @Environment(\.verticalSizeClass) private var vertical
    @Environment(\.horizontalSizeClass) private var horizontal
    @Environment(\.dynamicTypeSize) private var type
    @State private var round=PlacementRound()
    @State private var question:PlacementQuestion?
    @State private var selected:Int?
    @State private var revealed=false
    @State private var repeatCard=false
    @State private var completed:[PlacementQuestion]=[]
    @State private var previousBand:Int?
    @State private var attempted=false
    @AccessibilityFocusState private var promptFocus:Bool

    private var total: Int {practice ? 3 : PlacementRound.limit}
    private var position: Int { (practice ? completed.count : round.count) + 1 }
    private var compact: Bool {type.isAccessibilitySize || vertical == .compact}
    private var inline: Bool {compact || horizontal == .regular}
    private var transition:Animation? { reduced || quiet ? nil : .easeOut(duration:0.18) }
    private var seed:UInt64 {UInt64.random(in:0...UInt64.max)}

    @ViewBuilder var body:some View {
        Group {
            if practice, completed.count==3 {finish}
            else if !practice, let proposal=round.result { StartingPoint(proposal:proposal) }
            else if let card = practice ? question : round.question { surface(card) }
            else { Color.tempoPaper }
        }.onAppear {
            if practice && question==nil && completed.isEmpty {
                previousBand=app.studyPlan.band
                nextPractice()
            }
        }
    }

    private func surface(_ card:PlacementQuestion) -> some View {
        // Card identity scopes taps, VoiceOver focus and the scroll origin.
        // The main action remains stationary while a different answer is chosen.
        TempoPage(spacing:16) {
            VStack(spacing:9) {
                Pal(0, revealed ? (selected==card.correctIndex ? "proud":"care") : selected==nil ? "rest":"choose",
                    compact || type > .large ? 48:74)
                    .padding(.top, horizontal == .regular && !compact ? 32 : 0)
                Text(card.prompt)
                    .font(.title2.bold()).environment(\.locale,Locale(identifier:"fr_FR"))
                    .accessibilityAddTraits(.isHeader).accessibilityFocused($promptFocus)
                    .accessibilityIdentifier("plan.phrase")
                DetailNote(revealed ? (selected == card.correctIndex ? "That’s right." : "Here’s what it means.") : card.instruction)
            }.multilineTextAlignment(.center).fixedSize(horizontal:false,vertical:true).frame(maxWidth:.infinity)
            if revealed {
                VStack(alignment:.leading, spacing:10) {
                    Label(card.translation,systemImage:selected == card.correctIndex ? "checkmark.circle.fill":"book")
                        .font(.headline).foregroundStyle(selected == card.correctIndex ? Color.pen(2):Color.tempoInk)
                    if let pick=selected, card.options.indices.contains(pick), pick != card.correctIndex {
                        Text("You chose “" + card.options[pick] + "”").font(.subheadline)
                    }
                }.fixedSize(horizontal:false,vertical:true)
                    .padding(18).frame(maxWidth:.infinity,alignment:.leading)
                    .background(selected == card.correctIndex ? Color.tempoTint(2):Color.tempoSoft,in:RoundedRectangle(cornerRadius:20))
                if repeatCard { DetailNote("You’ve already seen this one today. This review won’t change your plan.") }
            } else {
                VStack(spacing:10) {
                    ForEach(card.options.indices,id:\.self) { i in
                        FirstChoice(label:card.options[i],symbol:"",selected:selected==i) {
                            choose(i,for:card.id)
                        }.modifier(ChoiceSurface(selected:selected==i))
                        .accessibilityIdentifier("plan.choice.\(i)")
                    }
                    Button {choose(-1,for:card.id)} label:{
                        Label("I’m not sure",systemImage:selected == -1 ? "checkmark.circle.fill" : "questionmark.circle")
                            .font(.body.weight(.medium)).frame(maxWidth:.infinity,minHeight:48)
                            .contentShape(Rectangle())
                    }.buttonStyle(TempoPress())
                        .background(selected == -1 ? Color.tempoTint(0):.clear,in:RoundedRectangle(cornerRadius:18))
                        .accessibilityIdentifier("plan.unsure")
                        .accessibilityAddTraits(selected == -1 ? .isSelected:[])
                }
            }
            if inline { footer(card).padding(.top,horizontal == .regular ? 10:0) }
        }.id("\(card.id)-\(revealed)")
        .transition(.asymmetric(insertion: .opacity.combined(with: .offset(y: 6)), removal: .identity))
        .safeAreaInset(edge:.bottom) { if !inline {FirstFooter { footer(card) }} }
        .toolbar {
            ToolbarItem(placement:.principal) {
                VStack(spacing:4) {
                    Text(practice ? "Phrase \(position) of \(total)" : "Question \(position) · Up to \(total)")
                        .font(.caption.weight(.semibold)).foregroundStyle(Color.tempoDetail)
                    ProgressView(value:Double(position),total:Double(total)).frame(maxWidth:154)
                }.accessibilityElement(children:.ignore)
                .accessibilityLabel(practice ? "Phrase \(position) of \(total)" : "Question \(position) of up to \(total)")
                .accessibilityIdentifier("plan.progress")
            }
        }
        .onChange(of:card.id, initial:true) {_,_ in promptFocus=true}
        .onChange(of:revealed) {_,shown in if shown {promptFocus=true} }
    }

    private func choose(_ index:Int,for id:Int) {
        guard !revealed,(practice ? question : round.question)?.id==id else{return}
        selected=index
    }
    @ViewBuilder private func footer(_ card:PlacementQuestion) -> some View {
        if revealed {
            Primary(position == 3 ? "See my phrases" : "Next phrase") {
                guard revealed, question?.id==card.id, completed.count<3 else{return}
                withAnimation(transition) {
                    completed.append(card)
                    if completed.count<3 {nextPractice()}
                    else if attempted { app.award("words") }
                }
            }.accessibilityIdentifier("plan.advance")
        } else {
            Primary(practice ? "Check meaning" : "Continue") {commit(card)}
                .disabled(selected == nil)
                .accessibilityIdentifier("plan.next")
        }
    }
    private func commit(_ card:PlacementQuestion) {
        guard !revealed, let selection=selected,(practice ? question:round.question)?.id==card.id else{return}
        let choice=selection == -1 ? nil:selection
        if practice {
            repeatCard=app.studyPlan.checkedToday(card.id,day:app.dayKey)
            if choice != nil {attempted=true}
            app.observeWord(card,choice:choice)
            withAnimation(transition){revealed=true}
        } else {
            withAnimation(transition) {
                guard round.answer(id:card.id,choice:choice) else{return}
                selected=nil
            }
        }
    }
    private func nextPractice() {
        selected=nil;revealed=false
        question=app.studyPlan.nextQuestion(seed:seed, excluding:Set(completed.map(\.id)),day:app.dayKey)
    }
    private var finish:some View {
        TempoPage {
            Hero("Three phrases",app.history ? (previousBand==app.studyPlan.band ? app.studyPlan.focus : app.studyPlan.change ?? app.studyPlan.focus) : "Your history is off. This round stays here.",mood:"proud",size:72)
            ForEach(completed){ item in
                VStack(alignment:.leading,spacing:5) {
                    Text(item.prompt).font(.headline).environment(\.locale,Locale(identifier:"fr_FR"))
                    DetailNote(item.translation)
                }
            }
            Primary("Done"){app.back()}.accessibilityIdentifier("plan.finish")
        }.navigationTitle("Word practice")
    }
}

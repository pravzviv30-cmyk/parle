import SwiftUI

struct Listening {
    var index=0
    var order=[0,4,2]
    var played=false
    var read=false
    var supported=false
    var tier:Int?
    var firstChecks:[Int:Bool]=[:]
    var picked:Int?
    var current:Int {order[index]}
    var complete:Bool {picked==current}
    var choices:[Int] {
        switch current {
        case 0:return [4,0,6]
        case 4:return [4,1,2]
        case 2:return [6,0,2]
        default:
            let others=lessons.indices.filter{$0 != current}
            var result=[others[0],others[3]]
            result.insert(current,at:(current+index)%3)
            return result
        }
    }
    mutating func again(day:Date, saved:Set<Int>) {
        let start = Calendar.current.ordinality(of:.day,in:.year,for:day) ?? 0
        let base=(0..<lessons.count).map{ (start+$0*3)%lessons.count }
        let focus=base.first(where:saved.contains) ?? base[0]
        self=Listening(order:[focus]+base.filter{$0 != focus}.prefix(2))
    }
}

struct PracticePage:View {
    let route:String
    var body:some View {
        switch route {
        case "home": GeometryReader { frame in
            TodayPage(short:frame.size.height<715, wide:frame.size.width>=700 && frame.size.height>920)
        }
        case "week": WeekPage()
        case "explore","practise": GeometryReader { frame in
            LibraryPage(short:frame.size.height<715, wide:frame.size.width>=700 && frame.size.height>920)
        }
        case "category": TopicPage()
        case "review": PhraseBook()
        case "drill": ListeningPage()
        default: ListeningFinish()
        }
    }
}

private struct TodayPage: View {
    let short:Bool
    let wide:Bool
    @Environment(Tempo.self) private var app
    @Environment(\.dynamicTypeSize) private var type
    @Environment(\.verticalSizeClass) private var vertical
    @State private var welcomeDay: String?
    private var greeting:String {app.who.isEmpty ? "Bonjour !" : "Bonjour, \(app.name)"}
    private func purpose(_ i:Int) -> String {
        let task=app.suggestedLesson(i).task
        if let check=app.suggestedCheck {
            if check.response=="help" {return task+" · With a hint"}
            if check.response=="again" {return task+" · Another try"}
            if check.response=="used" {return task+" · New situation"}
        }
        return task+" · 2 min"
    }
    var body:some View {
        let i=app.nextLesson
        let scene=lessons[i]
        // An extra date row should not push the last practice card under the tab bar.
        let pinned = app.plan != nil && !wide
        let compactHero = short || vertical == .compact
        let compactSize: CGFloat = app.learning != nil ? 76 : (app.olderPhrase == nil ? 104 : 92)
        let heroSize: CGFloat = compactHero ? compactSize : wide ? 186 : pinned ? 108 : 142
        let activityLayout=type.isAccessibilitySize ? AnyLayout(VStackLayout(spacing:12)) : AnyLayout(HStackLayout(spacing:12))
        TempoPage(spacing: short ? 10 : wide ? 25 : pinned ? 14 : 18) {
            PageTitle(greeting)
            Button {app.go("week")} label: {WeekStrip()}.buttonStyle(TempoPress())
                .accessibilityIdentifier("today.week")
                .accessibilityLabel(app.activeCount == 1 ? "One active day this week" : "\(app.activeCount) active days this week")
                .accessibilityHint("View activity")
            VStack(spacing:short || pinned ? 16 : 22) {
                let greet = welcomeDay == app.dayKey && app.returningToPractice && app.days[app.dayKey] == nil
                Hero(scene.title,purpose(i),mood:greet ? "welcomeBack" : app.days[app.dayKey]==nil ? "hello":"wink",size:heroSize)
                Primary(app.suggestedCheck?.response=="help" ? "Practise with a hint":"Start speaking","waveform"){
                    if app.suggestedCheck?.response=="help" {
                        app.prepare(i,withHint:true)
                    } else { app.scene=i;app.speech.reset();app.start() }
                }.accessibilityIdentifier("today.speak")
            }.padding(.top,compactHero || pinned ? 0 : wide ? 33 : 14)
            if let plan=app.plan {
                Button {app.go("plan")} label:{
                    Label("\(plan.label) · Edit plan",systemImage:"calendar").font(.subheadline.weight(.medium))
                        .frame(maxWidth:.infinity,minHeight:44)
                }
            }
            HStack {
                SectionLabel("Quick practice")
                Spacer()
                Button {app.root("practise")} label:{ Text("See all").font(.subheadline.weight(.semibold)).frame(minWidth:54,minHeight:44,alignment:.trailing).contentShape(Rectangle()) }
            }.padding(.vertical,-6)
            activityLayout {
                let listenDone=app.days[app.dayKey]?.actions.contains("listen")==true
                activity("Listen",app.drill.played || app.drill.index>0 ? "Resume · \(app.drill.index+1)/3" : listenDone ? "Listen again" : "1 min",1) {
                    app.go("drill")
                }
                activity("Play",app.play.done ? "Result" : app.play.active ? "Round \(app.play.round)" : "6 rounds",2) {app.root("play")}
            }
            if app.learning != nil {
                Button {app.go("learningPlan")} label:{
                    HStack(spacing:8) {
                        Image(systemName:"text.book.closed").accessibilityHidden(true)
                        VStack(alignment:.leading,spacing:2) {
                            Text("Your plan")
                            DetailNote("Written phrases · " + app.studyPlan.title)
                        }.multilineTextAlignment(.leading)
                        Spacer()
                        Image(systemName:"chevron.right").font(.caption.bold()).accessibilityHidden(true)
                    }.font(.subheadline.weight(.semibold)).frame(minHeight:44).contentShape(Rectangle())
                }.buttonStyle(TempoPress()).accessibilityIdentifier("today.plan")
            }
            if let prior=app.followUp {
                HStack(spacing:8) {
                    Menu {
                        Button("I used it"){app.respond(to:prior.id,with:"used")}
                        Button("Not yet"){app.respond(to:prior.id,with:"again")}
                        Button("I’d like help"){app.respond(to:prior.id,with:"help")}
                        Button("View practice"){app.openStamp(prior)}
                    } label:{
                        HStack(spacing:10) {
                            Image(systemName:"bubble.left.and.bubble.right")
                                .foregroundStyle(Color.pen(2))
                            VStack(alignment:.leading,spacing:2){
                                Text("Used this outside Luvani?").font(.subheadline.weight(.semibold))
                                    .foregroundStyle(Color.tempoInk)
                                DetailNote(lessons[prior.scene].title+" · "+prior.shortDate).foregroundStyle(Color.tempoInk)
                            }.multilineTextAlignment(.leading).fixedSize(horizontal:false,vertical:true)
                            Spacer(minLength:0)
                            Image(systemName:"chevron.down").font(.footnote.weight(.semibold))
                        }.frame(maxWidth:.infinity,minHeight:48).contentShape(Rectangle())
                    }.accessibilityHint("Optional. Your answer changes the next practice suggestion.")
                    Button {app.suppressFollowUp=true} label:{
                        Image(systemName:"xmark").foregroundStyle(Color.tempoDetail)
                            .font(.subheadline.weight(.medium)).frame(width:44,height:44).contentShape(Rectangle())
                    }.accessibilityLabel("Dismiss check-in")
                }.padding(.leading,14).padding(.vertical,7)
                    .background(Color.tempoSoft,in:RoundedRectangle(cornerRadius:19))
            } else if let recall=app.olderPhrase {
                if short {
                    Button { app.scene=recall.scene;app.recallTier=recall.taskLevel ?? 0;app.go("recall") } label:{
                        Label("Recall a phrase",systemImage:"arrow.uturn.left")
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth:.infinity,minHeight:44).contentShape(Rectangle())
                    }
                } else {
                    ActionRow("Remember this one?",FrenchCourse.lesson(recall.scene,level:recall.taskLevel ?? 0).gloss,"arrow.uturn.left",tone:1) {
                        app.scene=recall.scene;app.recallTier=recall.taskLevel ?? 0;app.go("recall")
                    }
                }
            }
        }.onChange(of:app.dayKey,initial:true) { _, day in
            guard app.days[day] == nil, app.returningToPractice,
                  app.learning?.claimGreeting(day) == true else {return}
            welcomeDay=day
        }
    }
    private func activity(_ title:String,_ detail:String,_ role:Int,action:@escaping()->Void)->some View {
        Button(action:action){
            HStack(spacing:5) {
                VStack(alignment:.leading,spacing:5) {
                    Text(title).font(.headline)
                    Text(detail).font(.subheadline)
                }.multilineTextAlignment(.leading).fixedSize(horizontal:false,vertical:true)
                Spacer(minLength:0)
                Pal(role,role==1 ? "listen" : "wink",type > .large ? 41 : 53)
            }.padding(.horizontal,15).padding(.vertical,14).frame(maxWidth:.infinity,minHeight:short ? 82 : wide ? 120 : 102)
                .foregroundStyle(Color.tempoInk)
                .background(Color.tempoTint(role),in:RoundedRectangle(cornerRadius:23))
                .contentShape(Rectangle())
        }.buttonStyle(TempoPress()).accessibilityIdentifier(role == 1 ? "today.listen" : "today.play")
    }
}
extension Tempo {
    var olderPhrase:Attempt? {
        guard history else{return nil}
        return attempts.first { trial in
            !trial.isListening && !Calendar.current.isDate(trial.date,inSameDayAs:today) &&
            !attempts.contains(where:{ $0.scene==trial.scene && Calendar.current.isDate($0.date,inSameDayAs:today)})
        }
    }
}
private struct WeekStrip:View {
    @Environment(Tempo.self) private var app
    var body:some View {
        HStack(spacing:0) {
            ForEach(app.week,id:\.self) { date in
                let marked=app.days[Tempo.dateKey(date)] != nil
                let today=Calendar.current.isDate(date,inSameDayAs:app.today)
                VStack(spacing:7) {
                    Text(date.formatted(.dateTime.weekday(.narrow))).font(.caption.weight(.medium)).foregroundStyle(Color.tempoDetail)
                    ZStack {
                        Circle().fill(today ? Color.tempoInk : marked ? .tempoTint(0) : .clear)
                        if marked {Image(systemName:"checkmark").font(.subheadline.bold()).foregroundStyle(today ? Color.tempoPaper : .tempoAccent)}
                        else {Text(date.formatted(.dateTime.day())).font(.subheadline.weight(today ? .semibold : .regular))
                            .foregroundStyle(today ? Color.tempoPaper : .tempoInk)}
                    }.frame(width:32,height:32)
                }.frame(maxWidth:.infinity)
                 .accessibilityElement(children:.ignore)
                 .accessibilityLabel(date.formatted(.dateTime.weekday(.wide).day())+(marked ? ", active" : ""))
            }
        }.dynamicTypeSize(...DynamicTypeSize.xxxLarge).contentShape(Rectangle())
    }
}
private struct WeekPage:View {
    @Environment(Tempo.self) private var app
    var body:some View {
        TempoPage {
            Hero(app.activeCount==0 ? "A fresh week" : app.activeCount==1 ? "One day of French" : "\(app.activeCount) active days",
                 app.activeCount==0 ? "Reply to your tutor, play a round or try Three sounds." : "Each day you practise counts once.",
                 mood:app.activeCount==0 ? "rest" : "proud")
            WeekStrip()
            ForEach(app.week.reversed(),id:\.self){d in
                if let entry=app.days[Tempo.dateKey(d)] {
                    let actions = ["play","speak","listen","words"].filter(entry.actions.contains).map{ ["play":"Daily match","speak":"French reply","listen":"Three sounds","words":"Three phrases"][$0]! }
                    Label {
                        VStack(alignment:.leading,spacing:4) {
                            Text(d.formatted(.dateTime.weekday(.wide).day().month(.abbreviated))).font(.headline)
                            DetailNote(actions.joined(separator:" · "))
                        }
                    } icon:{Image(systemName:"checkmark.circle.fill").foregroundStyle(Color.pen(2))}
                }
            }
            let cue=["Morning","After lunch","Evening","Whenever I like"][app.cue]
            ActionRow("Daily practice","\(cue) · \((app.goal+1)*5) minutes","clock",tone:1) {app.go("routine")}
            Primary(app.activeCount==0 ? "Try a conversation" : "Choose another scene","waveform"){app.root("speak")}
            let goal=[3,5,7].first(where:{$0>app.activeCount})
            if let goal {
                let left=goal-app.activeCount
                let available=app.week.filter{ $0>=Calendar.current.startOfDay(for:app.today) && app.days[Tempo.dateKey($0)]==nil }.count
                if available>=left {
                    Label("Next milestone · \(goal) active days",systemImage:"calendar.badge.checkmark").font(.headline)
                    ProgressView(value:Double(app.activeCount),total:Double(goal)).accessibilityLabel("Active days this week")
                }
            }
            DetailNote("You keep your stamps even if you miss a day.")
        }.navigationTitle("This week")
    }
}

private struct TopicItem {
    let name,asset:String
    let lessons:[Int]
}
private let topics=[TopicItem(name:"Eating out",asset:"cafe",lessons:[0,2,4]),
                    TopicItem(name:"Travel",asset:"train",lessons:[1,6]),
                    TopicItem(name:"Daily life",asset:"book",lessons:[2,0,6]),
                    TopicItem(name:"People",asset:"notes",lessons:[3,5])]
private struct LibraryPage:View {
    let short:Bool
    let wide:Bool
    @Environment(Tempo.self) private var app
    @Environment(\.dynamicTypeSize) private var type
    var body:some View {
        @Bindable var model=app
        TempoPage(spacing: short ? 10 : wide ? 25 : 18) {
            PageTitle("Explore")
            TempoSegment(label:"Explore or practise",options:["Explore","Practise"],selection:$model.library,usesHaptics:false)
                .accessibilityIdentifier("library.mode")
            if app.library==0 {catalog} else {practice}
        }
    }
    @ViewBuilder private var catalog:some View {
        SectionLabel("Browse by topic")
        LazyVGrid(columns: Array(repeating:GridItem(.flexible(),spacing:12), count:type.isAccessibilitySize ? 1 : 2),spacing:12) {
            ForEach(topics.indices,id:\.self){i in
                Button {app.category=i;app.go("category")} label:{
                    VStack(spacing:7) {
                        TopicIcon(topics[i].asset,short ? 53 : wide ? 86 : 65)
                        Text(topics[i].name).font(.headline).fixedSize(horizontal:false,vertical:true)
                    }.padding(.vertical,short ? 10 : 16).frame(maxWidth:.infinity)
                        .background(Color.tempoTint([3,0,1,2][i]),in:RoundedRectangle(cornerRadius:22))
                        .foregroundStyle(Color.tempoInk).contentShape(Rectangle())
                }.buttonStyle(TempoPress())
            }
        }
        SectionLabel("For you")
        let i=app.nextLesson
        let check=app.suggestedCheck
        Button {
            app.prepare(i,withHint:check?.response=="help")
        } label:{
            HStack(spacing:12) {
                Pal(1,"curious",56)
                VStack(alignment:.leading,spacing:4) {
                    Text(lessons[i].title).font(.headline)
                    DetailNote(check?.response=="help" ? "Try it with a hint" : check?.response=="used" ? "Try a new situation" : app.suggestedLesson(i).task)
                }
                Spacer()
                Image(systemName:"arrow.right").foregroundStyle(Color.pen(1))
            }.padding(13).foregroundStyle(Color.tempoInk).multilineTextAlignment(.leading)
                .background(Color.tempoTint(1),in:RoundedRectangle(cornerRadius:21))
        }.buttonStyle(TempoPress()).accessibilityIdentifier("explore.suggestion")
        ActionRow("All conversations","7 everyday scenes","square.grid.2x2"){app.go("scenes")}
    }
    @ViewBuilder private var practice:some View {
        let detail = app.studyPlan.level(.listening)>0 ? app.listeningFocus : (wide ? "Match three French phrases to their meanings." : "Match each phrase to its meaning.")
        if !wide && !type.isAccessibilitySize {
            HStack(spacing:16) {
                Pal(1,"listen",short ? 56:82)
                VStack(alignment:.leading,spacing:4) {
                    Text("Three sounds").font(.title2.bold()).accessibilityAddTraits(.isHeader)
                    Text(detail).font(.subheadline).foregroundStyle(Color.tempoDetail)
                }.fixedSize(horizontal:false,vertical:true)
            }.padding(.vertical,short ? 1:8)
        } else {
            Hero("Three sounds",detail,role:1,mood:"listen",size:wide ? 164:66)
        }
        Primary(app.drill.played || app.drill.index>0 ? "Continue listening" : app.days[app.dayKey]?.actions.contains("listen")==true ? "Listen again" : "Start listening","speaker.wave.2"){app.go("drill")}
        ReviewButton("Three phrases",app.studyPlan.title,"text.bubble.fill",0,short){app.go("words")}
            .accessibilityIdentifier("plan.practice")
        SectionLabel("Review")
        VStack(spacing:short ? 8 : 10) {
            ReviewButton("Saved phrases",app.savedCount == 0 ? "Save a line from Speak" : "\(app.savedCount) saved · Listen again","bookmark.fill",1,short){app.go("review")}
            if app.history {
                let pair=app.comparable
                ReviewButton("Compare replies",pair.count>=2 ? lessons[pair[0].scene].title+" · Two tries" : pair.isEmpty ? "Make your first attempt" : "Try the prompt a second time","point.topleft.down.to.point.bottomright.curvepath",0,short) {app.go("compare")}
            }
            ReviewButton("Practise a conversation","Choose from 7 scenes","waveform",2,short) {app.go("scenes")}
        }
    }
}
// Direction and colour identify the action. The whole surface responds to a press.
private struct ReviewButton: View {
    let title,subtitle,icon:String
    let tone:Int
    let compact:Bool
    let action:()->Void
    init(_ t:String,_ s:String,_ icon:String,_ role:Int,_ compact:Bool,action:@escaping()->Void) {
        self.compact=compact;title=t;subtitle=s;self.icon=icon;tone=role;self.action=action
    }
    var body:some View {
        Button(action:action) {
            HStack(spacing:12) {
                Image(systemName:icon).font(.title3.weight(.semibold)).frame(width:28).accessibilityHidden(true)
                VStack(alignment:.leading,spacing:3) {
                    Text(title).font(.body.weight(.semibold)).foregroundStyle(Color.tempoInk)
                    Text(subtitle).font(.footnote)
                }.multilineTextAlignment(.leading).fixedSize(horizontal:false,vertical:true)
                Spacer(minLength:2)
                Image(systemName:"arrow.right").font(.callout.weight(.semibold)).frame(width:32,height:32)
                    .background(Color.tempoPaper.opacity(0.83),in:Circle()).accessibilityHidden(true)
            }.padding(.horizontal,15).padding(.vertical,compact ? 8:13).frame(maxWidth:.infinity,minHeight:compact ? 56:70)
                .foregroundStyle(Color.pen(tone))
                .background(Color.tempoTint(tone),in:RoundedRectangle(cornerRadius:21)).contentShape(Rectangle())
        }.buttonStyle(TempoPress())
    }
}
private struct TopicPage:View {
    @Environment(Tempo.self) private var app
    var body:some View {
        let section=topics[app.category]
        TempoPage {
            TopicIcon(section.asset,102).frame(maxWidth:.infinity).padding(.vertical,18)
            ForEach(section.lessons,id:\.self) {i in
                ActionRow(lessons[i].title,app.suggestedLesson(i).task,lessons[i].icon,tone:i%3){app.prepare(i)}
            }
            TempoLink("All conversations") {app.go("scenes")}
        }.navigationTitle(section.name)
    }
}

struct ModelPhrase: View {
    let index:Int
    var level:Int=0
    @Environment(Tempo.self) private var app
    var body:some View {
        let lesson=FrenchCourse.lesson(index,level:level)
        Button {app.listen(lesson.answerClip)} label:{
            HStack(spacing:15) {
                Image(systemName:app.playing==lesson.answerClip ? "stop.fill" : "speaker.wave.2").frame(width:28).foregroundStyle(Color.tempoAccent)
                VStack(alignment:.leading,spacing:5) {
                    Text(lesson.answer).font(.headline).environment(\.locale,Locale(identifier:"fr_FR"))
                    DetailNote(lesson.gloss)
                }
                Spacer(minLength:0)
            }.frame(minHeight:56).padding(.vertical,7).contentShape(Rectangle()).multilineTextAlignment(.leading).foregroundStyle(Color.tempoInk)
        }.buttonStyle(TempoPress()).accessibilityHint("Play or stop the French phrase")
        .onAppear {app.standalonePhrase(EchoLine(fr:lesson.answer,en:lesson.gloss))}
    }
}
private struct PhraseBook: View {
    @Environment(Tempo.self) private var app
    @State private var undone:Int?
    var body:some View {
        TempoPage {
            Hero("Saved phrases",app.savedCount == 0 ? "Save a phrase in Speak to hear it here." : "Tap a phrase to hear the French.",role:1,mood:"listen",size:88)
            EchoSavedLines()
            ForEach(app.savedVariations.sorted(),id:\.self) { clip in
                let i=(clip-1000)/10
                let level=clip%10
                HStack {
                    ModelPhrase(index:i,level:level)
                    Menu {
                        Button("Try this scene"){app.prepare(i,level:level)}
                        Button("Remove",role:.destructive){app.stopAudio();undone=clip;app.savedVariations.remove(clip);app.persist()}
                    } label:{Image(systemName:"ellipsis.circle").frame(width:44,height:44)}
                        .accessibilityLabel("Options for " + FrenchCourse.lesson(i,level:level).task)
                }
            }
            ForEach(app.saves.sorted(),id:\.self){i in
                HStack {
                    ModelPhrase(index:i)
                    Menu {
                        Button("Try this scene"){app.prepare(i,level:0)}
                        Button("Remove",role:.destructive){app.stopAudio();undone=i;app.saves.remove(i);app.persist()}
                    } label:{Image(systemName:"ellipsis.circle").frame(width:44,height:44)}.accessibilityLabel("Options for \(lessons[i].title)")
                }
            }
            if let i=undone {TempoLink("Undo removal") {if i>=1000 {app.savedVariations.insert(i)} else {app.saves.insert(i)};undone=nil;app.persist()}}
            if app.saves.isEmpty && app.savedVariations.isEmpty {Primary("Choose a scene","waveform"){app.go("scenes")}}
            else {Primary("Practise listening","speaker.wave.2"){if app.drill.index==0 && !app.drill.played {app.drill.again(day:app.today,saved:app.savedScenes)};app.go("drill")}}
        }.navigationTitle("Phrasebook").onDisappear{app.stopAudio()}
    }
}
private struct ListeningPage:View {
    @Environment(\.verticalSizeClass) private var height
    @Environment(\.accessibilityReduceMotion) private var reduce
    @Environment(Tempo.self) private var app
    var body:some View {
        let d=app.drill
        let tier=d.tier ?? 0
        let line=FrenchCourse.lesson(d.current,level:tier)
        TempoPage {
            ProgressView(value:Double(d.index+(d.complete ? 1:0)),total:3)
                .accessibilityLabel("Three sounds")
                .animation(reduce || app.quiet || app.tone==2 ? nil : .smooth(duration:0.25),value:d.complete)
            Hero(d.complete ? line.answer : !d.played ? "Listen for the meaning" : d.picked==nil ? "What did you hear?" : "One more listen?",
                 instruction(d, line),
                 role:1,mood:app.playing != nil ? "talk" : d.complete ? "yay" : d.picked==nil ? "listen" : "care",size:d.played || height == .compact ? 94 : 144)
                .padding(.top,d.played || height == .compact ? 0:52)
            if !d.complete {
                Primary(app.playing != nil ? "Stop" : d.played ? "Listen again" : "Play phrase","speaker.wave.2"){
                    app.listen(line.answerClip);if !app.audioIssue {withAnimation((reduce || app.quiet) ? nil:.easeOut(duration:0.21)) {app.drill.played=true}}
                }
            }
            if d.played {
                VStack(spacing:9) {
                    ForEach(d.choices,id:\.self){i in
                        Button {
                            guard app.route=="drill",app.drill.index==d.index,!app.drill.complete else{return}
                            if app.drill.picked == nil && !app.drill.read && app.drill.played {
                                app.drill.firstChecks[d.current] = i==d.current
                            }
                            app.drill.picked=i
                            if i==d.current {app.stopAudio()}
                        } label:{
                            HStack {
                                Text(FrenchCourse.lesson(i,level:tier).gloss).font(.headline).fixedSize(horizontal:false,vertical:true)
                                Spacer()
                                if d.picked==i {
                                    Image(systemName:d.complete ? "checkmark.circle.fill":"arrow.clockwise")
                                    if !d.complete {Text("Try again").font(.caption)}
                                }
                            }.padding(16).frame(maxWidth:.infinity).foregroundStyle(Color.tempoInk)
                                .background(d.picked==i ? Color.tempoTint(d.complete ? 2 : 1) : .tempoSoft,in:RoundedRectangle(cornerRadius:18))
                        }.buttonStyle(TempoPress()).disabled(d.complete && d.picked != i).allowsHitTesting(!d.complete).accessibilityHidden(d.complete)
                    }
                }
                .sensoryFeedback(.selection,trigger:d.complete){ _,ok in ok && !app.quiet && app.tone != 2 }
            }
            if !d.read && !d.complete {
                TempoLink("Read the French") {withAnimation((reduce || app.quiet) ? nil:.easeOut(duration:0.21)) {app.drill.read=true;app.drill.supported=true;app.drill.played=true}}
            }
            if d.complete {
                Primary(d.index==2 ? "Finish listening" : "Next sound","arrow.right") {
                    app.stopAudio()
                    guard app.drill.complete,app.drill.index==d.index,app.route=="drill" else{return}
                    if d.index==2 {
                        if app.history {
                            app.completeListening(d)
                        }
                        app.lastSound=d.current; app.lastRead=d.supported; app.lastSoundLevel=tier
                        app.drill.again(day:app.today,saved:app.savedScenes)
                        app.replace("souvenir")
                        app.award("listen")
                    } else {
                        app.drill.index+=1;app.drill.played=false;app.drill.read=false;app.drill.picked=nil
                    }
                }
                TempoLink(app.playing != nil ? "Stop audio" : "Listen again") { app.listen(line.answerClip) }
            }
        }.task {
            // Freeze the audio set at entry. A missing French voice falls back
            // to the recorded basic set, scored only at its actual difficulty.
            if app.drill.tier == nil {
                let level=app.studyPlan.level(.listening)
                app.drill.tier = level>0 && TempoTutorVoice.available ? level : 0
            }
        }.navigationTitle("Sound \(d.index+1) of 3").onDisappear{app.stopAudio()}
    }

    private func instruction(_ drill: Listening, _ line: Lesson) -> String {
        if drill.complete { return line.gloss }
        if drill.read { return line.answer }
        if drill.played { return "Choose the closest meaning." }
        guard drill.index == 0, !app.days.values.contains(where: { $0.actions.contains("listen") }) else {
            return "Play a short phrase, then pick its English meaning."
        }
        guard app.history else { return "Pick the English meaning. With history off, your listening level stays the same." }
        return "Pick the English meaning. Your answers here guide your listening level. Written practice has its own pace."
    }
}
private struct ListeningFinish:View {
    @Environment(Tempo.self) private var app
    var body:some View {
        let i=app.lastSound
        TempoPage {
            Hero("Listening complete",app.lastRead ? "You matched the phrases with help from the written French." : "You matched all three phrases.",role:1,mood:"yay",size:138,celebrates:true)
            ModelPhrase(index:i,level:app.lastSoundLevel)
            DetailNote(app.history ? "You’ll find this stamp in Journey → Passport." : "Practice history is off. No stamp was saved.")
            Primary(app.suggestedLesson(i).task,"waveform"){app.prepare(i)}
            TempoLink("Done for today") {app.root("home")}
        }.navigationTitle("Listening").onDisappear {
            app.stopAudio()
        }
    }
}

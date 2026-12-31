import SwiftUI
private struct QuietPreference: EnvironmentKey { static let defaultValue=false }
extension EnvironmentValues {
    var tempoQuiet:Bool {
        get { self[QuietPreference.self] }
        set { self[QuietPreference.self]=newValue }
    }
}


// Tempo's approved paper, three inks, and tints. Dynamic colours also adapt in sheets.
extension Color {
    static func tempoPair(_ light: Int, _ dark: Int) -> Color {
        Color(uiColor: UIColor { trait in
            let v = trait.userInterfaceStyle == .dark ? dark : light
            return UIColor(red: CGFloat((v >> 16) & 255)/255, green: CGFloat((v >> 8) & 255)/255,
                           blue: CGFloat(v & 255)/255, alpha: 1)
        })
    }
    static let tempoPaper = tempoPair(0xffffff, 0x18181e)
    static let tempoInk = tempoPair(0x19181e, 0xf6f5fb)
    // Keep secondary type legible on paper and on every pastel card.
    static let tempoDetail = tempoPair(0x575965, 0xbdbdca)
    static let tempoAccent = tempoPair(0x324fd5, 0xacbaff)
    static let tempoSoft = tempoPair(0xf4f5f9, 0x26262f)
    static func tempoTint(_ role: Int) -> Color {
        switch role {
        case 1: return tempoPair(0xeee6ff, 0x392e53)
        case 2: return tempoPair(0xd6f5ed, 0x193e3b)
        case 3: return tempoPair(0xffefd1, 0x483926)
        default: return tempoPair(0xe8edff, 0x263254)
        }
    }
    static func pen(_ role: Int) -> Color {
        switch role {
        case 1: return tempoPair(0x6941b1, 0xd3bfff)
        case 2: return tempoPair(0x126a61, 0x81e1d5)
        case 3: return tempoPair(0x8a5019, 0xffdaa6)
        default: return .tempoAccent
        }
    }
}

// Same vector construction as Form 02. Only the three bands, eyelids and gaze move.
struct Pal: View {
    let role:Int
    let mood:String
    let size:CGFloat
    let isVisible: Bool

    init(_ role:Int = 0, _ mood:String = "rest", _ size:CGFloat = 90, isVisible: Bool = true) {
        self.role=role; self.mood=mood; self.size=size; self.isVisible=isVisible
    }
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.tempoQuiet) private var muted
    @Environment(\.scenePhase) private var phase
    @State private var origin = Date()
    @State private var speech = PalSpeech()
    @State private var landed = false
    @State private var conserve = false
    @State private var visible = false
    private var allowed: Bool { !reduced && !muted && phase == .active && !conserve && isVisible }
    private var running: Bool { allowed && visible }
    private var ink:Color {
        switch role {
        case 1: return .tempoPair(0xa274f5,0xbf98ff)
        case 2: return .tempoPair(0x24b8a7,0x45ccb9)
        default:return .tempoPair(0x5272fc,0x7792ff)
        }
    }
    var body: some View {
        Group {
            if PalPose.isStatic(mood) {
                settledArtwork
            } else {
                liveArtwork
                    .modifier(TempoMotionVisibility(visible: $visible))
                    .onAppear { updateEnergy() }
                    .onReceive(NotificationCenter.default.publisher(for:.NSProcessInfoPowerStateDidChange)) { _ in updateEnergy() }
                    .onReceive(NotificationCenter.default.publisher(for:ProcessInfo.thermalStateDidChangeNotification)) { _ in updateEnergy() }
            }
        }
        // Give the vector overshoot space without changing the surrounding row.
        .frame(width:size*1.26,height:size*1.32)
        .frame(width:size,height:size)
        .onChange(of: mood, initial: true) { old, new in
            if !old.hasPrefix("chat") || !new.hasPrefix("chat") { restart() }
            landed = PalPose.settles(new) && (!allowed || (old != new && !visible))
            speech.set(new == "chatTalk", at: Date().timeIntervalSince(origin))
        }
        .onChange(of: running) { wasRunning, nowRunning in
            if nowRunning && !PalPose.settles(mood) { restart() }
            if wasRunning && !nowRunning && PalPose.settles(mood) { landed = true }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private var settledArtwork: some View {
        artwork(.sample(mood, role: role, seconds: 0, still: true))
    }

    @ViewBuilder private var liveArtwork: some View {
        if running && !landed {
            let finite = PalPose.settles(mood)
            let fps = finite || mood == "talk" || mood == "chatTalk" ? 30.0 : 24.0
            TimelineView(.animation(minimumInterval: 1.0 / fps)) { time in
                artwork(.sample(mood, role: role, seconds: time.date.timeIntervalSince(origin),
                                speech: speech, sway: size >= 48))
            }
            .task(id: mood) {
                guard finite else { return }
                do { try await Task.sleep(for: .seconds(PalPose.settleAfter)) } catch { return }
                landed = true
            }
        } else {
            settledArtwork
        }
    }

    private func restart() {
        origin = Date()
        speech = PalSpeech()
        speech.set(mood == "chatTalk", at: 0)
    }

    private func updateEnergy() {
        let process = ProcessInfo.processInfo
        conserve = process.isLowPowerModeEnabled || process.thermalState.rawValue >= ProcessInfo.ThermalState.serious.rawValue
    }

    private func artwork(_ pose: PalPose) -> some View {
        Canvas { c, frame in
            c.translateBy(x:(frame.width-size)/2,y:(frame.height-size)/2)
            c.scaleBy(x:size/112, y:size/112)
            draw(&c, pose:pose)
        }
    }

    private func draw(_ c: inout GraphicsContext,pose:PalPose) {
        c.translateBy(x:56,y:56+pose.y+36*pose.squeeze)
        c.scaleBy(x:1+pose.squeeze*0.77,y:1-pose.squeeze)
        c.rotate(by:.degrees(pose.tilt))
        if mood == "sleep" { c.scaleBy(x:1,y:0.88) }
        c.translateBy(x:-56,y:-56)
        let starts = [[32,8,24],[15,30,20],[26,9,38]][role]
        let ends = [[88,103,87],[79,99,89],[96,87,94]][role]
        for i in 0..<3 {
            let wave = pose.bands[i]
            let r = CGRect(x:Double(8+29*i), y:Double(starts[i])-wave, width:38, height:Double(ends[i]-starts[i])+wave*2)
            c.fill(Path(roundedRect:r,cornerRadius:19),with:.color(ink))
        }
        c.translateBy(x:[56,59,52][role]+pose.gaze,y:(role==1 ? 56 : 53)+pose.elevation)
        for j in 0...1 {
            let x = j==0 ? -10.4 : 10.4
            func arc(_ a:Double,_ b:Double,_ w:Double,_ startY:Double = 0) {
                var p=Path()
                p.move(to:CGPoint(x:x-a,y:startY))
                p.addQuadCurve(to:CGPoint(x:x+a,y:startY),control:CGPoint(x:x,y:startY+b))
                c.stroke(p,with:.color(.black),style:StrokeStyle(lineWidth:w,lineCap:.round))
            }
            if pose.smile > 0 || (pose.wink && j == 1) {
                arc(6,pose.wink ? -8 : -pose.smile,5,1)
            } else if ["care","sleep","nod"].contains(mood) {
                arc(5, mood=="care" ? 6 : 4,4)
            } else {
                let h:Double = (mood=="think" ? 10 : mood=="talk" ? 20 : mood=="curious" ? (j==0 ? 21 : 15) : 18) * pose.aperture
                if mood=="curious" && j==0 { arc(5,-4,3,-15) }
                c.fill(Path(roundedRect:CGRect(x:x-4.5,y:-h/2,width:9,height:h),cornerRadius:4.5),with:.color(.black))
            }
        }
    }
}

struct Trio: View {
    let size:CGFloat
    init(_ size:CGFloat = 245) { self.size=size }
    var body:some View {
        ZStack {
            Pal(1,"wink",size*0.30).rotationEffect(.degrees(-9)).offset(x:-size*0.28,y:-size*0.06)
            Pal(2,"curious",size*0.28).rotationEffect(.degrees(7)).offset(x:size*0.28,y:-size*0.06)
            Pal(0,"hello",size*0.46).offset(y:size*0.045)
        }.frame(width:size,height:size*0.58)
    }
}
struct TempoPage<Content: View>: View {
    var spacing:CGFloat = 18
    @ViewBuilder let content: () -> Content
    var body:some View {
        ScrollView {
            VStack(alignment:.leading,spacing:spacing,content:content)
                .frame(maxWidth:540,alignment:.leading)
                .padding(.horizontal,22).padding(.top,10).padding(.bottom,32)
                .frame(maxWidth:.infinity)
        }.scrollBounceBehavior(.basedOnSize).scrollDismissesKeyboard(.interactively)
         .background(Color.tempoPaper.ignoresSafeArea())
    }
}
struct PageTitle: View {
    let text:String
    var showProfile:Bool
    init(_ text:String, showProfile:Bool=true){self.text=text;self.showProfile=showProfile}
    var body:some View {
        HStack {
            Text(text).font(.largeTitle.bold()).fixedSize(horizontal:false,vertical:true)
                .accessibilityAddTraits(.isHeader)
            Spacer(minLength:6)
            if showProfile { ProfileButton() }
        }.frame(maxWidth:.infinity,alignment:.leading)
    }
}
struct ProfileButton: View {
    @Environment(Tempo.self) private var app
    var body: some View {
        Button { app.go("profile") } label: {
            ZStack {
                Circle().fill(Color.tempoTint(0))
                if app.who.isEmpty {Image(systemName:"person.fill")}
                else {
                    Text(String(app.name.prefix(1)).uppercased())
                        .font(.headline)
                        .lineLimit(1)
                        .minimumScaleFactor(0.5)
                }
            }.frame(width:44,height:44).contentShape(Rectangle())
        }.accessibilityLabel("Profile").accessibilityIdentifier("profile.open")
    }
}
struct Hero: View {
    let title, subtitle:String
    let role:Int
    let mood:String
    let size:CGFloat
    let celebrates:Bool
    init(_ title:String,_ subtitle:String,role:Int=0,mood:String="rest",size:CGFloat=100,celebrates:Bool=false) {
        self.celebrates=celebrates
        self.title=title; self.subtitle=subtitle; self.role=role; self.mood=mood; self.size=size
    }
    var body:some View {
        VStack(spacing:6){
            if celebrates {
                EarnedMoment(role:role,mood:mood,size:size)
            } else {
                Pal(role,mood,size)
                    .background {
                        if mood=="yay" {
                            TempoFlourish(cue:.note).frame(width:size*2.48,height:size)
                        }
                    }.padding(.bottom,size >= 120 ? 9 : 4)
            }
            Text(title).font(.title.bold()).fixedSize(horizontal:false,vertical:true).accessibilityAddTraits(.isHeader)
            if !subtitle.isEmpty { DetailNote(subtitle) }
        }.multilineTextAlignment(.center).frame(maxWidth:.infinity)
    }
}

struct TutorRecapHero: View {
    let first: Bool
    let sample: Bool
    let small: Bool
    @Environment(Tempo.self) private var app
    var body: some View {
        let live = !sample && !first && !app.speech.fromPlay && !app.speech.local
        let response = live ? app.tutorReaction : .ordinary
        let subtitle = sample ? "Sample reply" : app.currentLesson.task + " · " + app.speech.source
        let headline = first ? "Your first exchange" : response.acknowledgement ?? "Merci, \(app.name) !"
        Hero(headline, subtitle, mood:sample ? "rest" : response.mood,
             size:small ? 64 : first ? 88:92, celebrates:!sample && !app.speech.fromPlay)
    }
}
struct DetailNote:View {
    let value:String
    init(_ value:String){self.value=value}
    var body:some View { Text(value).font(.subheadline).foregroundStyle(Color.tempoDetail).fixedSize(horizontal:false,vertical:true) }
}
struct SectionLabel:View {
    let value:String
    init(_ value:String){self.value=value}
    var body:some View {Text(value).font(.title3.bold()).fixedSize(horizontal:false,vertical:true).accessibilityAddTraits(.isHeader)}
}
struct Primary: View {
    @Environment(\.isEnabled) private var enabled
    let text, icon:String
    let action:()->Void
    init(_ text:String, _ icon:String = "", action:@escaping ()->Void){
        self.text=text;self.icon=icon;self.action=action
    }
    var body:some View {
        Button(action:action) {
            HStack(spacing:8) {
                if !icon.isEmpty { Image(systemName:icon).accessibilityHidden(true) }
                Text(text).multilineTextAlignment(.center).fixedSize(horizontal:false,vertical:true)
            }.font(.headline).padding(.vertical,9).frame(maxWidth:.infinity,minHeight:40)
        }
        .buttonStyle(.borderedProminent).buttonBorderShape(.capsule)
        .tint(Color.tempoInk).foregroundStyle(enabled ? Color.tempoPaper : Color.tempoInk.opacity(0.69))
        .frame(maxWidth:.infinity)
    }
}
struct TempoPress: ButtonStyle {
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration:Configuration)->some View {
        configuration.label
            .opacity(enabled ? (configuration.isPressed ? 0.76 : 1) : 0.5)
            .scaleEffect(configuration.isPressed && !reduced ? 0.977 : 1)
            .animation(reduced ? nil : .snappy(duration:0.2),value:configuration.isPressed)
    }
}
struct ActionRow:View {
    let title, detail, icon:String
    let tone:Int
    let action:()->Void
    init(_ title:String,_ detail:String,_ icon:String,tone:Int=0,action:@escaping ()->Void){
        self.title=title;self.detail=detail;self.icon=icon;self.tone=tone;self.action=action
    }
    var body:some View {
        Button(action:action){
            HStack(spacing:13){
                if !icon.isEmpty {
                    Image(systemName:icon).font(.headline).foregroundStyle(Color.pen(tone))
                        .frame(width:40,height:40).background(Color.tempoTint(tone),in:RoundedRectangle(cornerRadius:14))
                        .accessibilityHidden(true)
                }
                VStack(alignment:.leading,spacing:3){
                    Text(title).font(.body.weight(.semibold))
                    if !detail.isEmpty { DetailNote(detail) }
                }.fixedSize(horizontal:false,vertical:true).multilineTextAlignment(.leading)
                Spacer(minLength:1)
                Image(systemName:"chevron.right").font(.footnote.bold()).foregroundStyle(Color.tempoDetail).accessibilityHidden(true)
            }.padding(13).frame(maxWidth:.infinity,minHeight:60).foregroundStyle(Color.tempoInk)
                .background(Color.tempoSoft,in:RoundedRectangle(cornerRadius:20)).contentShape(Rectangle())
        }.buttonStyle(TempoPress())
    }
}


struct TempoLink: View {
    let title:String
    let action:()->Void
    init(_ title:String,action:@escaping()->Void){self.title=title;self.action=action}
    var body:some View {
        Button(action:action){
            Text(title).font(.body.weight(.medium)).multilineTextAlignment(.center)
                .frame(maxWidth:.infinity,minHeight:44).contentShape(Rectangle())
        }
    }
}

struct TopicIcon:View {
    let key:String
    let height:CGFloat
    @Environment(\.colorScheme) private var scheme
    init(_ key:String,_ height:CGFloat){self.key=key;self.height=height}
    var body:some View {
        Image("tile-"+key).resizable().scaledToFit().frame(width:height,height:height)
            .background {
                if scheme == .dark && ["coffee","cafe","notes","train","bread"].contains(key) {
                    Circle().fill(Color.white.opacity(0.84)).padding(-3)
                }
            }.accessibilityHidden(true)
    }
}


// An arrival is claimed by one result. A repeat visit can show the result
// without re-awarding the day, repeating haptics or announcing a new win.
struct EarnedMoment:View {
    let role:Int
    let mood:String
    let size:CGFloat
    @Environment(Tempo.self) private var app
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.tempoQuiet) private var muted
    @State private var event:DailyToast?
    @State private var reveal=false
    @State private var appeared=false
    private var special:Bool {event?.milestone == true}
    private var quiet:Bool {reduced || muted}
    private var expressive:Bool {mood != "care" && mood != "nod"}
    var body:some View {
        VStack(spacing:6){
            ZStack {
                if reveal && !quiet && expressive {
                    TempoFlourish(cue:special ? .week : event == nil ? .note : .day)
                        .frame(maxWidth:size*2.62)
                }
                // Preserve the evidence-specific gesture through the reveal.
                // Replacing it with the generic jump would restart its clock.
                Pal(role,reveal && expressive && !["revisit","milestone"].contains(mood) ? "yay":mood,size)
                if special && expressive {
                    ForEach([1,2],id:\.self) { index in
                        Pal((role+index)%3,"proud",size*0.33,isVisible:reveal || quiet)
                            .rotationEffect(.degrees(index==1 ? -12:12))
                            .offset(x:size*(index==1 ? -0.69:0.69),y:size*0.23)
                            .scaleEffect(reveal ? 1:0.02)
                            .opacity(reveal ? 1:0)
                            .animation(quiet ? nil : .spring(duration:0.38,bounce:0.26).delay(0.04+Double(index)*0.06),value:reveal)
                    }
                }
            }.frame(maxWidth:.infinity).frame(height:size+10).allowsHitTesting(false)
            if let event {
                let count = app.activeCount
                let dayText = special || count == 0 ? event.title : count == 1 ? "First day this week" : "\(count) days this week"
                Label(dayText,systemImage:"checkmark.circle.fill")
                    .font(.subheadline.weight(.semibold)).foregroundStyle(Color.pen(2))
                    .opacity(quiet || reveal ? 1:0)
                    .offset(y:quiet || reveal ? 0:5)
                    .animation(quiet ? nil : .easeOut(duration:0.2).delay(0.12),value:reveal)
                    .accessibilityLabel(dayText + ". " + event.detail)
            }
        }.frame(maxWidth:.infinity)
        .task {
            guard !appeared else{return}
            appeared=true
            if let next=app.toast {
                event=next
                app.toast=nil
                UIAccessibility.post(notification:.announcement,argument:next.title+" "+next.detail)
            }
            if !quiet {
                do {try await Task.sleep(for:.milliseconds(205))} catch {return}
            }
            reveal=true
        }
    }
}

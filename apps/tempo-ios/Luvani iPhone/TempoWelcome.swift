import SwiftUI

// Display names are never credentials, tutor replies or game answers. Keep the
// original spelling for display. Only the local moderation key gets folded.
enum NameGuard {
    static func isAllowed(_ raw: String) -> Bool { issue(raw) == nil }

    static func cleaned(_ value: String) -> String {
        value.precomposedStringWithCanonicalMapping.split(whereSeparator: \.isWhitespace).joined(separator: " ")
    }

    static func issue(_ raw: String) -> String? {
        guard raw.utf16.count <= 128 else { return "Use a shorter name." }
        let value = cleaned(raw)
        if value.isEmpty { return nil }
        guard value.count <= 26 else { return "Use up to 26 characters." }
        guard value.range(of: #"^[\p{L}\p{M} .’'ʻʼ·・་\p{Pd}\x{200c}\x{200d}]+$"#, options: .regularExpression) != nil,
              value.unicodeScalars.contains(where: {
                  !$0.properties.isDefaultIgnorableCodePoint && $0 != "ʼ" && $0 != "ʻ" && CharacterSet.letters.contains($0)
              }), value.range(of: #"\p{L}"#, options: .regularExpression) != nil else {
            return "Use letters, spaces and name punctuation."
        }

        let words = comparisonKey(value).split(separator: " ")
        for i in words.indices {
            var part = ""
            for word in words[i...] {
                part += word
                if excluded.contains(part) || stretched.firstMatch(
                    in: part, range: NSRange(part.startIndex..., in: part)
                ) != nil {
                    return "Please choose a different name."
                }
            }
        }
        return nil
    }

    private static let lookalikes: [Unicode.Scalar: String] = [
        "а":"a","е":"e","і":"i","о":"o","р":"p","с":"c","ѕ":"s","х":"x","к":"k",
        "υ":"u","ο":"o","α":"a","ι":"i","ϲ":"c","ν":"v","τ":"t","ı":"i","ß":"ss"
    ]

    private static func comparisonKey(_ name: String) -> String {
        let plain = name.decomposedStringWithCompatibilityMapping.lowercased()
            .replacingOccurrences(of: #"[\p{M}\p{Cf}]"#, with: "", options: .regularExpression)
        return plain.unicodeScalars.map { scalar in
            if scalar == "ʼ" || scalar == "ʻ" || !CharacterSet.letters.contains(scalar) { return " " }
            return lookalikes[scalar] ?? String(scalar)
        }.joined()
    }

    // Whole words and joins across spaces and punctuation only. No substring
    // matching. Cassidy, Scunthorpe and Fukushima remain valid.
    private static let excluded = Set(comparisonKey("""
        fuck fucker fuckers fucking fuckoff fuckyou motherfucker motherfucking bullshit shit shithead pieceofshit asshole arsehole cunt bitch dickhead cocksucker dumbass
        nigger niggers nigga niggas chink chinks spic spics kikes fag fags faggot faggots tranny retard retarded heilhitler kukluxklan killalljews whitepower killallgays killallblacks killallmuslims ihategays ihateblacks ihatejews
        putain salope salopard connard connasse enculé enculée filsdepute niquetamere merde pédé vatefairefoutre
        hijodeputa gilipollas cabrón scheisse hurensohn stronzo vaffanculo caralho vaitomarnocu пидорас ебать 操你妈 他妈的 씨발 개새끼 मादरचोद
        """).split(separator: " ").map(String.init))

    // Require every original letter even when matching repeated spellings.
    private static let stretched: NSRegularExpression = {
        let patterns = excluded.map { word in
            var groups: [(letter: Character, count: Int)] = []
            for letter in word {
                if groups.last?.letter == letter {
                    groups[groups.count - 1].count += 1
                } else {
                    groups.append((letter, 1))
                }
            }
            return groups.map { NSRegularExpression.escapedPattern(for: String($0.letter)) + "{\($0.count),}" }.joined()
        }
        return try! NSRegularExpression(pattern: "^(?:" + patterns.joined(separator: "|") + ")$")
    }()
}

// MARK: - First visit

struct WelcomePage: View {
    let route: String
    @Environment(Tempo.self) private var app

    @ViewBuilder var body: some View {
        switch route {
        case "splash", "welcome", "returning":
            TempoArrival(route: route)
        case "signin", "signup", "email":
            TempoAccess(route: route)
        case "permissions":
            FirstPermissions()
        case "goals", "guide":
            if route == "guide" && !app.shareWithOpenAI { Color.tempoPaper.task { if !app.inApp && app.route == route {app.showConsent()} } }
            else { FirstPracticePlan(isGuide: route == "guide") }
        case "names", "edit", "wardrobe":
            TempoNames(route: route)
        default:
            TempoProfile(route: route)
        }
    }
}

private struct TempoArrival: View {
    @Environment(Tempo.self) private var app
    @Environment(\.scenePhase) private var phase
    @Environment(\.accessibilityReduceMotion) private var reduce
    @Environment(\.dynamicTypeSize) private var typeSize
    @ScaledMetric(relativeTo: .largeTitle) private var welcomeTitle: CGFloat = 58
    @ScaledMetric(relativeTo: .largeTitle) private var compactTitle: CGFloat = 38
    @State private var showWords = false
    @State private var lift = false
    @State private var switchAccount = false
    let route: String

    private var opening: Bool { route == "splash" }
    private var returning: Bool { route == "returning" || (opening && app.didEnter) }
    private var still: Bool { reduce || app.quiet || app.tone == 2 }

    private func finish() {
        guard app.route == "splash" else { return }
        var tx = Transaction()
        tx.disablesAnimations = true
        withTransaction(tx) { app.replace(app.didEnter ? "returning" : "welcome") }
    }

    private func start() {
        if returning { app.enter() }
        else {
            app.signingUp = true
            app.go("goals")
        }
    }

    var body: some View {
        GeometryReader { frame in
            let short = frame.size.height < 530 || typeSize.isAccessibilitySize
            let width = max(120, min(332, frame.size.width - 44, frame.size.height * (short ? 0.31 : 0.48)))
            let travel = min(146, frame.size.height * 0.19)
            ScrollView {
                VStack(spacing: short ? 8 : 18) {
                    Spacer(minLength: 8)
                    TempoOpeningCast(width: width, animating: opening && !still && phase == .active)
                        .offset(y: opening && !lift ? travel : 0)
                        .zIndex(1)
                    VStack(spacing: 8) {
                        Text(returning ? "Bon retour, \(app.name) !" : "Luvani")
                            .font(.system(size: returning || short ? compactTitle : welcomeTitle, weight: .bold))
                            .tracking(returning ? 0 : -2.5)
                            .multilineTextAlignment(.center)
                            .accessibilityAddTraits(.isHeader)
                        Text(returning ? app.recommendedTask.task+" · "+app.recommendedTask.title : "French for the conversations you want to have.")
                            .font(.body)
                            .foregroundStyle(Color.tempoDetail)
                            .multilineTextAlignment(.center)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    .opacity(showWords && !opening ? 1 : 0)
                    Spacer(minLength: 12)
                    VStack(spacing: 4) {
                        Primary(returning ? "Go to Today" : "Build my plan", action: start)
                        Button {
                            if returning { switchAccount = true }
                            else { app.signingUp = false; app.go("signin") }
                        } label: {
                            Text(returning ? "Switch local profile" : "I already have an account")
                                .font(.subheadline.weight(.semibold))
                                .frame(maxWidth: .infinity, minHeight: 44)
                                .contentShape(Rectangle())
                        }
                        .accessibilityHint(returning ? "Switching clears practice and progress from this device." : "")
                    }
                    .opacity(showWords && !opening ? 1 : 0)
                }
                .frame(maxWidth: 540)
                .padding(.horizontal, 22)
                .padding(.vertical, 8)
                .frame(maxWidth: .infinity, minHeight: frame.size.height)
            }
            .scrollBounceBehavior(.basedOnSize)
            .allowsHitTesting(!opening)
            .accessibilityHidden(opening)
            .overlay {
                if opening {
                    Button(action: finish) {
                        Color.clear.contentShape(Rectangle())
                    }
                    .accessibilityLabel("Skip opening")
                }
            }
        }
        .toolbar(.hidden, for: .navigationBar)
        .onChange(of: still || phase != .active) { _, stop in
            if opening && stop { finish() }
        }
        .task(id: route) {
            guard opening else {
                withAnimation(still ? nil : .easeOut(duration: 0.24)) { showWords = true }
                return
            }
            guard !still else { finish(); return }
            withAnimation(.timingCurve(0.42, 0, 0.27, 1, duration: 0.63).delay(0.27)) { lift = true }
            do { try await Task.sleep(for: .milliseconds(960)) } catch { return }
            finish()
        }
        .alert("Switch local profile?", isPresented: $switchAccount) {
            Button("Clear this profile and continue", role: .destructive) {
                app.signOut()
                guard !app.didEnter else { return }
                app.signingUp = false
                app.go("signin")
            }
            Button("Cancel", role: .cancel) {}
        } message: {
            Text("This offline preview keeps one learner. Switching removes the current profile, practice history and progress from this device.")
        }
    }
}

// Three bands draw together before the same character takes over at rest.
private struct TempoOpeningCast: View {
    let width: CGFloat
    let animating: Bool
    @State private var built = false
    @State private var joined = false
    @Environment(\.colorScheme) private var scheme
    private var band: Color {
        scheme == .dark ? Color(red: 119/255, green: 146/255, blue: 1) : Color(red: 82/255, green: 114/255, blue: 252/255)
    }

    @State private var start = Date()

    private var joining: some View {
        TimelineView(.animation(minimumInterval: 1 / 60)) { clock in
            let elapsed = clock.date.timeIntervalSince(start)
            Canvas { context, size in
                let unit = size.width / 112
                context.scaleBy(x: unit, y: unit)
                func ease(_ time: Double) -> Double {
                    let t = min(max(time, 0), 1)
                    return t * t * (3 - 2*t)
                }
                for i in 0..<3 {
                    let t = (elapsed - Double(i) * 0.055) / 0.48
                    let stretch = ease(t / 0.62)
                    let join = ease((t - 0.32) / 0.68)
                    let w = 14 + 24 * join
                    let top = [32.0, 8.0, 24.0][i]
                    let bottom = [88.0, 103.0, 87.0][i]
                    let h = (bottom - top) * (0.15 + 0.85*stretch + 0.08*sin(.pi*join))
                    let x = 56 + Double(i-1) * (42 - 13 * join)
                    let y = 56 + ((top + bottom)*0.5 - 56) * stretch
                    let rect = CGRect(x: x - w*0.5, y: y - h*0.5, width: w, height: h)
                    context.fill(Path(roundedRect: rect, cornerRadius: w/2), with: .color(band))
                }
                let eyes = ease((elapsed - 0.36) / 0.20)
                for x in [45.6, 66.4] {
                    let r = CGRect(x: x - 4.5, y: 53 - eyes * 9, width: 9, height: 18 * eyes)
                    context.fill(Path(roundedRect: r, cornerRadius: 4.5), with: .color(.black))
                }
            }
        }
        .frame(width: width * 0.42, height: width * 0.42)
    }

    @ViewBuilder private func friend(_ role: Int, at point: CGPoint, tilt: Double) -> some View {
        let visible = !animating || built
        Pal(role, role == 1 ? "wink" : "curious", width * (role == 1 ? 0.22 : 0.20), isVisible: visible)
            .rotationEffect(.degrees(tilt))
            .scaleEffect(visible ? 1 : 0.42)
            .opacity(visible ? 1 : 0)
            .offset(x: visible ? 0 : (role == 1 ? 52 : -52), y: visible ? 0 : 10)
            .position(x: width * point.x, y: width * point.y)
            .animation(.spring(duration: 0.41, bounce: 0.12).delay(role == 1 ? 0.42 : 0.48), value: built)
    }

    var body: some View {
        ZStack {
            friend(1, at: CGPoint(x: 0.17, y: 0.21), tilt: -14)
            friend(2, at: CGPoint(x: 0.82, y: 0.485), tilt: 15)
            let ready = !animating || built
            Group {
                Image(systemName: "sparkle").font(.system(size: width * 0.132)).position(x: width * 0.728, y: width * 0.105)
                Image(systemName: "sparkle").font(.system(size: width * 0.09)).position(x: width * 0.255, y: width * 0.51)
            }
            .foregroundStyle(Color(red: 1, green: 0.79, blue: 0.20))
            .opacity(ready ? 1 : 0)
            .scaleEffect(ready ? 1 : 0.55)
            .animation(.spring(duration: 0.42, bounce: 0.16).delay(0.40), value: built)
            ZStack {
                if animating && !joined {
                    joining
                } else {
                    Pal(0, "rest", width * 0.42)
                }
            }
            .position(x: width * 0.5, y: width * 0.35)
        }
        .frame(width: width, height: width / 1.5)
        .accessibilityHidden(true)
        .task(id: animating) {
            guard animating else { return }
            start = Date()
            built = true
            do { try await Task.sleep(for: .milliseconds(685)) } catch { return }
            joined = true
        }
    }
}

// MARK: - Sample sign-in

private struct TempoAccess: View {
    @Environment(Tempo.self) private var app
    @Environment(\.verticalSizeClass) private var height
    let route: String

    private var creating: Bool { route == "signup" || (route == "email" && app.signingUp) }
    private var action: String { creating ? "Sign up" : "Sign in" }

    var body: some View {
        TempoPage(spacing: creating ? 12 : 18) {
            if route == "email" {
                Hero("Continue by email", "Use this sample address to try the offline preview.", mood: "hello", size: 110)
                    .padding(.vertical, height == .compact ? 0 : 28)
                Label {
                    Text(verbatim: "camille@example.com")
                } icon: {
                    Image(systemName: "envelope")
                }
                    .font(.headline)
                    .frame(maxWidth: .infinity, alignment: .center)
                    .padding(16)
                    .background(Color.tempoSoft, in: RoundedRectangle(cornerRadius: 20))
                DetailNote("No email will be sent. This profile stays on your device.")
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: .infinity)
            } else {
                VStack(spacing: 10) {
                    Trio(creating ? (height == .compact ? 65 : 102) : (height == .compact ? 96 : 165))
                    Text(creating ? "Save your practice" : "Welcome back")
                        .font(.title.bold())
                        .accessibilityAddTraits(.isHeader)
                    Text(creating ? lessons[app.scene].title : "Pick up your French practice.")
                        .font(.body)
                        .foregroundStyle(Color.tempoDetail)
                        .frame(maxWidth: 280)
                }
                .multilineTextAlignment(.center)
                .frame(maxWidth: .infinity)
                .padding(.vertical, creating || height == .compact ? 0 : 20)

                VStack(spacing: 12) {
                    Primary("\(action) with Apple", "apple.logo") { app.finishAccess(signup:creating) }
                    provider("Google") { app.finishAccess(signup:creating) }
                    provider("email") {
                        app.signingUp = creating
                        app.go("email")
                    }
                }
                DetailNote("Preview only. Your profile stays on this device.")
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: .infinity)
            }
        }
        .navigationTitle(route == "email" ? "Email" : "Luvani")
        .navigationBarTitleDisplayMode(.inline)
        .safeAreaInset(edge: .bottom) {
            FirstFooter {
                if route == "email" {
                    Primary("Continue with sample") { app.finishAccess(signup:creating) }
                } else {
                    Button { app.finishAccess(signup:false) } label: {
                        Text(creating ? "Continue as a guest" : "Browse as a guest")
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity, minHeight: 44)
                            .contentShape(Rectangle())
                    }
                }
            }
        }
    }

    private func provider(_ name: String, onTap: @escaping () -> Void) -> some View {
        Button(action: onTap) {
            HStack(spacing: 11) {
                Group {
                    if name == "Google" {
                        Text("G").font(.title3.bold()).accessibilityHidden(true)
                    } else {
                        Image(systemName: "envelope")
                    }
                }
                Text("\(action) with \(name)")
            }
            .font(.body.weight(.semibold))
            .foregroundStyle(Color.tempoInk)
            .padding(.horizontal, 14)
            .padding(.vertical, 10)
            .frame(maxWidth: .infinity, minHeight: 54)
            .contentShape(Capsule())
            .overlay(Capsule().strokeBorder(.secondary.opacity(0.24)))
        }
        .buttonStyle(TempoPress())
    }
}

struct FirstFooter<Content: View>: View {
    @ViewBuilder let content: () -> Content
    var body: some View {
        content()
            .frame(maxWidth: 540)
            .padding(.horizontal, 22)
            .padding(.vertical, 8)
            .frame(maxWidth: .infinity)
            .background(Color.tempoPaper)
    }
}

struct FirstStep: ViewModifier {
    let index: Int
    let skip: (() -> Void)?

    func body(content: Content) -> some View {
        content
            .navigationTitle("")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .principal) {
                    ProgressView(value: Double(index), total: 5)
                        .accessibilityIdentifier("intro.progress")
                        .frame(idealWidth: 160, maxWidth: 180)
                        .accessibilityLabel("Build my plan")
                        .accessibilityValue("Step \(index) of 5")
                }
                if let skip {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button("Skip", action: skip)
                            .accessibilityHint("Continue without naming yourself or your companion.")
                    }
                }
            }
    }
}

// Keep acceptance ephemeral until both requirements are explicitly selected.
struct ConsentSelection {
    var age = false
    var ai = false
    var checkAge = false
    var checkAI = false
    static let ageMessage = "Confirm you’re 13 or older."
    static let aiMessage = "Agree to AI use to continue."
    var ageError: Bool { checkAge && !age }
    var aiError: Bool { checkAI && !ai }
    @MainActor mutating func submit(_ app: Tempo) {
        checkAge = true
        checkAI = true
        if ageError || aiError {
            let message = [ageError ? Self.ageMessage : nil, aiError ? Self.aiMessage : nil]
                .compactMap { $0 }.joined(separator:" ")
            UIAccessibility.post(notification: .announcement, argument:message)
            return
        }
        app.agreeToPractice(ageConfirmed:age,aiConsent:ai)
    }
}

// The same full-width multi-select control is used for topics and permissions.
struct FirstChoice: View {
    let label: String
    let symbol: String
    let selected: Bool
    let action: () -> Void
    @Environment(Tempo.self) private var app
    @Environment(\.accessibilityReduceMotion) private var reduce
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        Button(action:action) {
            HStack(spacing:12) {
                if !type.isAccessibilitySize && !symbol.isEmpty {
                    Image(systemName:symbol).frame(width:24).accessibilityHidden(true)
                }
                Text(label).multilineTextAlignment(.leading).fixedSize(horizontal:false,vertical:true)
                Spacer(minLength:6)
                Image(systemName:selected ? "checkmark.circle.fill" : "circle")
                    .font(.title3)
                    .foregroundStyle(selected ? Color.tempoAccent : .tempoDetail)
                    .contentTransition(reduce || app.quiet ? .identity : .symbolEffect(.replace))
                    .accessibilityHidden(true)
            }
            .font(.body.weight(.medium))
            .foregroundStyle(Color.tempoInk)
            .padding(.horizontal,16)
            .padding(.vertical,8)
            .frame(minHeight:52)
            .contentShape(Rectangle())
        }
        .buttonStyle(TempoPress())
        .sensoryFeedback(.selection,trigger:selected) { _,_ in !app.quiet && app.tone != 2 }
        .accessibilityLabel(label)
        .accessibilityAddTraits(selected ? .isSelected : [])
        .animation(reduce || app.quiet ? nil : .easeOut(duration:0.16),value:selected)
    }
}

struct ChoiceSurface: ViewModifier {
    let selected: Bool
    var invalid: Bool = false
    @Environment(Tempo.self) private var app
    @Environment(\.accessibilityReduceMotion) private var reduce
    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius:18)
        content
            .background(selected ? Color.tempoTint(0) : Color.tempoSoft,in:shape)
            .overlay { shape.stroke(.red.opacity(invalid ? 0.74 : 0),lineWidth:1).allowsHitTesting(false) }
            .animation(reduce || app.quiet ? nil : .easeOut(duration:0.16),value:selected)
    }
}

struct ConsentRows: View {
    @Binding var selection: ConsentSelection
    @Environment(\.colorScheme) private var appearance
    private var errorInk: Color {
        appearance == .dark ? Color(red:1,green:0.56,blue:0.55) : Color(red:0.69,green:0.12,blue:0.16)
    }
    @Environment(Tempo.self) private var app
    var body: some View {
        VStack(alignment:.leading, spacing:8) {
            check("age", "calendar", "I’m 13 or older", $selection.age,
                  selection.ageError, ConsentSelection.ageMessage)
            check("ai", "hand.raised", "I agree to AI use of my data", $selection.ai,
                  selection.aiError, ConsentSelection.aiMessage)
            if app.consentIssue || app.saveIssue {
                Text("Couldn’t save your choice. Please try again when your device is unlocked.")
                    .font(.footnote).foregroundStyle(.red)
            }
        }
    }
    private func check(_ id:String, _ icon:String, _ title:String, _ value:Binding<Bool>, _ invalid:Bool, _ message:String) -> some View {
        VStack(alignment:.leading,spacing:0) {
            FirstChoice(label:title,symbol:icon,selected:value.wrappedValue) {
                value.wrappedValue.toggle()
                if value.wrappedValue {
                    if id == "age" { selection.checkAge = false }
                    else { selection.checkAI = false }
                }
            }
            .accessibilityIdentifier("intro."+id)
            .accessibilityValue(value.wrappedValue ? "Checked" : "Unchecked")
            .accessibilityHint(invalid ? message : "Double tap to change.")
            if invalid {
                Label(message,systemImage:"exclamationmark.circle")
                    .font(.footnote.weight(.medium)).foregroundStyle(errorInk)
                    .fixedSize(horizontal:false,vertical:true).padding(.horizontal,16).padding(.bottom,12)
                    .accessibilityIdentifier("intro."+id+".error")
            }
        }
        .modifier(ChoiceSurface(selected:value.wrappedValue,invalid:invalid))
    }
}

struct FirstPermissions: View {
    @Environment(Tempo.self) private var app
    @Environment(\.verticalSizeClass) private var height
    @Environment(\.dynamicTypeSize) private var type
    @State private var selection = ConsentSelection()
    private var inlineAction: Bool { height == .compact || type.isAccessibilitySize }

    var body: some View {
        GeometryReader { viewport in
          ScrollViewReader { scroll in
            let compact = viewport.size.height < 640
            TempoPage(spacing: compact ? 10 : 18) {
                Hero("Before we start", "How Luvani uses AI", mood:"hello",
                     size:compact ? 51 : 84)
                VStack(alignment:.leading,spacing:compact ? 10 : 16) {
                    note(0,"bubble.left.and.text.bubble.right","Tutor and chat",
                         "For online help, we share your replies, lesson goal, recent messages and any photo you send with an AI provider.")
                    note(1,"mic","Voice and memory",
                         "Your audio stays on this device. Memory is optional. Withdraw AI permission in Settings.")
                }
                VStack(spacing:6) {
                    ConsentRows(selection:$selection).id("choices")
                    Button { app.go("aiTerms") } label: {
                        HStack(spacing:6) {
                            Text("Terms and Privacy").font(.subheadline.weight(.medium))
                            Image(systemName:"chevron.right").font(.caption.weight(.semibold))
                                .accessibilityHidden(true)
                        }
                        .frame(minHeight:44)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(TempoPress())
                    .foregroundStyle(Color.tempoAccent)
                    .accessibilityIdentifier("privacy.details")
                    .accessibilityHint("Read which services receive your data and how they use it.")
                }
                if app.replaying { DetailNote("This run won’t change your saved profile.") }
                if inlineAction { agreement }
            }
            .modifier(FirstStep(index:4,skip:nil))
            .safeAreaInset(edge:.bottom) { if !inlineAction { FirstFooter { agreement } } }
            .onChange(of:selection.ageError || selection.aiError) { _,invalid in
                if invalid { scroll.scrollTo("choices",anchor:type.isAccessibilitySize ? .top : .center) }
            }
            .onChange(of:app.shareWithOpenAI) { _,active in
                if !active { selection = ConsentSelection() }
            }
          }
        }
    }
    private var agreement: some View {
        Primary("Continue") { selection.submit(app) }
            .accessibilityIdentifier("intro.agree")
    }

    private func note(_ role:Int, _ icon:String, _ title:String, _ body:String) -> some View {
        HStack(alignment: .top, spacing: 12) {
            if !type.isAccessibilitySize {
                Image(systemName: icon).font(.headline)
                    .dynamicTypeSize(...DynamicTypeSize.xLarge)
                    .foregroundStyle(Color.pen(role)).frame(width: 40, height: 40)
                    .background(Color.tempoTint(role), in: RoundedRectangle(cornerRadius: 14))
                    .accessibilityHidden(true)
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(.headline)
                DetailNote(body)
            }
        }
        .padding(.horizontal, type >= .xxLarge ? 0 : 13)
        .accessibilityElement(children: .combine)
    }
}

// A sample never changes the saved voice.
struct TutorChoices: View {
    @Environment(Tempo.self) private var app
    @State private var frenchVoice = true
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        VStack(spacing: 10) {
            if !app.offersVoice && TutorRoster.recorded.contains(app.tutor) {
                DetailNote("Offline, you’ll hear a recorded question and your device’s French voice for replies.")
            }
            ForEach(TutorRoster.recorded, id: \.self) { index in
                row(index)
                if index == app.tutor && app.offersVoice {
                    Toggle("Online voice",isOn:Binding(get:{ app.onlineVoice },set:{ app.onlineVoice=$0 }))
                        .font(.headline).tint(Color.tempoAccent).frame(minHeight:44)
                        .accessibilityIdentifier("voice.online")
                    DetailNote("Send \(app.tutorName)’s replies to ElevenLabs to read aloud this session. Replies can include details you mention. Your recording stays on this device.")
                }
            }
            SectionLabel("Device voices")
            ForEach(TutorRoster.local, id: \.self) { row($0) }
            if !frenchVoice { DetailNote("A French device voice isn’t installed. Recorded questions still work.") }
        }
        .sensoryFeedback(.selection, trigger: app.tutor) { _,_ in !app.quiet && app.tone != 2 }
        .task { frenchVoice = TempoTutorVoice.available }
        .onDisappear { if app.previewingTutor { app.stopAudio() } }
    }
    private func row(_ index:Int) -> some View {
        let name = Tempo.tutors[index]
        let selected = app.tutor == index
        let playing = app.playingTutor == index && app.playing == lessons[app.scene].promptClip
        return HStack(spacing: 4) {
            Button {
                app.stopAudio()
                app.tutor = index
            } label: {
                HStack(spacing: 12) {
                    Image(systemName: selected ? "checkmark.circle.fill" : "circle")
                        .font(.title3).foregroundStyle(selected ? Color.tempoAccent : .tempoDetail)
                        .contentTransition(.symbolEffect(.replace)).accessibilityHidden(true)
                    Text(name).font(.headline).foregroundStyle(Color.tempoInk)
                    Spacer(minLength: 0)
                }
                .frame(minHeight: 58).contentShape(Rectangle())
            }
            .buttonStyle(TempoPress())
            .accessibilityIdentifier("voice.select.\(index)")
            .accessibilityAddTraits(selected ? .isSelected : [])
            Button { app.listen(lessons[app.scene].promptClip,preview:index) } label: {
                Image(systemName: playing ? "stop.fill" : "speaker.wave.2")
                    .font(.body.weight(.semibold)).foregroundStyle(Color.pen(index))
                    .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
                    .frame(width: type.isAccessibilitySize ? 56 : 44, height: type.isAccessibilitySize ? 56 : 44)
                    .background(Color.tempoPaper, in: Circle())
            }
            .buttonStyle(TempoPress())
            .accessibilityIdentifier("voice.preview.\(index)")
            .accessibilityLabel(playing ? "Stop \(name)" : "Hear \(name)")
        }
        .padding(.leading, 16).padding(.trailing, 9).padding(.vertical, type.isAccessibilitySize ? 9 : 3)
        .background(selected ? Color.tempoTint(0) : Color.tempoSoft, in: RoundedRectangle(cornerRadius: 20))
    }
}

private struct FirstPracticePlan: View {
    @Environment(Tempo.self) private var app
    @Environment(\.verticalSizeClass) private var height
    @Environment(\.dynamicTypeSize) private var type
    @State private var chooseLesson = false
    let isGuide: Bool
    private let interests = [
        (0, "Eating out", "fork.knife"), (1, "Travel", "tram"),
        (2, "Everyday life", "bag"), (3, "Family and friends", "heart"),
        (5, "Work", "briefcase"), (6, "Moving to France", "house")
    ]

    private var inlineAction: Bool { height == .compact || type.isAccessibilitySize }

    var body: some View {
        GeometryReader { space in
            let compact = space.size.height < (isGuide ? 650 : 555) || type > .large
            TempoPage(spacing: compact ? 12:18) {
                if isGuide { guided(compact:compact) }
                else {
                    ChosenScene(title:"Where will you use French?",
                                detail:app.prefs.isEmpty ? "Choose topics for your first conversations." : "First up · " + lessons[app.scene].title,
                                size:compact ? 46:68, compact:compact)
                    VStack(spacing:compact ? 6:8) {
                        ForEach(interests, id: \.0) { scene, label, icon in
                            interest(scene, label, icon)
                        }
                    }
                }
                if inlineAction { nextStep }
            }
        }
        .modifier(FirstStep(index: isGuide ? 5 : 1, skip: nil))
        .safeAreaInset(edge: .bottom) {
            if !inlineAction { FirstFooter { nextStep } }
        }
    }

    @ViewBuilder private var nextStep: some View {
        if isGuide {
            VStack(spacing:4) {
                Primary("Start first conversation", "waveform") { app.start(true) }
                    .accessibilityIdentifier("intro.start")
                    .accessibilityHint("Starts with the selected tutor.")
                Button { app.finishAccess(signup:false) } label: {
                    Text("Skip practice")
                        .font(.subheadline.weight(.semibold))
                        .frame(maxWidth:.infinity,minHeight:44).contentShape(Rectangle())
                }.accessibilityHint("Opens Today as a guest.")
            }
        } else {
            // Keep the choices and Continue in place when a topic is toggled.
            VStack(spacing:4) {
                Primary("Continue") { app.go("names") }
                    .accessibilityHint("Choose your name and your companion’s name.")
                Button { app.go("placement") } label: {
                    Text("Skip names")
                        .font(.subheadline.weight(.semibold))
                        .frame(maxWidth:.infinity,minHeight:44).contentShape(Rectangle())
                }.accessibilityIdentifier("interest.try")
                .accessibilityHint("Choose where to start. You can add names in Profile.")
            }
        }
    }

    private func interest(_ scene: Int, _ label: String, _ symbol: String) -> some View {
        let selected = app.prefs.contains(scene)
        return FirstChoice(label:label,symbol:symbol,selected:selected) {
            if selected {
                app.prefs.remove(scene)
                if app.scene == scene { app.scene = app.prefs.sorted().first ?? 0 }
            } else {
                if app.prefs.isEmpty { app.scene = scene }
                app.prefs.insert(scene)
            }
        }
        .modifier(ChoiceSurface(selected:selected))
        .accessibilityIdentifier("interest-\(scene)")
    }

    private func guided(compact:Bool) -> some View {
        let lesson = app.suggestedLesson(app.scene)
        return Group {
            Hero("Choose a tutor voice", "Tap a name to choose it. Tap the speaker to listen.",
                 mood: app.playing == nil ? "listen" : "talk", size: compact ? 46 : 86)
            ActionRow(lesson.title, "First conversation · " + lesson.task, lesson.icon) {
                app.stopAudio()
                chooseLesson = true
            }
                .sheet(isPresented: $chooseLesson) {
                    NavigationStack {
                        List(lessons.indices, id: \.self) { i in
                            Button {
                                app.scene = i
                                chooseLesson = false
                            } label: {
                                HStack {
                                    Image(systemName: lessons[i].icon).frame(width: 32)
                                    VStack(alignment: .leading, spacing: 4) {
                                        Text(lessons[i].title).font(.headline).foregroundStyle(.primary)
                                        Text(app.suggestedLesson(i).task).font(.subheadline).foregroundStyle(Color.tempoDetail)
                                    }
                                    Spacer()
                                    if i == app.scene { Image(systemName: "checkmark") }
                                }
                                .frame(minHeight: 50)
                            }
                            .accessibilityAddTraits(i == app.scene ? .isSelected : [])
                        }
                        .navigationTitle("Choose a scene")
                        .navigationBarTitleDisplayMode(.inline)
                        .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancel") { chooseLesson = false } } }
                    }
                }
            TutorChoices()
            DetailNote("Change the voice and pace in Settings.")
        }
    }
}

// MARK: - Names and companion

private struct TempoNames: View {
    @Environment(Tempo.self) private var app
    @Environment(\.verticalSizeClass) private var height
    @State private var learner = ""
    @State private var alias = ""
    @State private var tone = 0
    @State private var checked = false
    @State private var personalising = false
    @State private var seeded = false
    private enum Field: Hashable { case learner, buddy }
    @FocusState private var focused: Field?
    let route: String

    private var onboarding: Bool { route == "names" }
    private var companionOnly: Bool { route == "wardrobe" }
    private var buddy: String {
        let clean = NameGuard.cleaned(alias)
        return !clean.isEmpty && NameGuard.isAllowed(clean) ? clean : "Écho"
    }
    private var greeting: String {
        let safe = NameGuard.cleaned(learner)
        if !safe.isEmpty && NameGuard.isAllowed(safe) { return "Bonjour, \(safe) !" }
        return onboarding ? "Let’s meet" : "Your profile"
    }
    private var mood: String {
        if companionOnly || personalising { return ["listen", "wink", "sleep"][tone] }
        return focused == nil ? "rest" : "think"
    }

    private func skip() {
        focused = nil
        app.who = ""
        app.alias = ""
        app.go("placement")
    }

    private func save() {
        checked = true
        if !companionOnly && !NameGuard.isAllowed(learner) {
            focused = .learner
            return
        }
        guard NameGuard.isAllowed(alias) else { focused = .buddy; return }
        focused = nil
        if !companionOnly { app.who = NameGuard.cleaned(learner) }
        app.alias = NameGuard.cleaned(alias)
        app.tone = tone
        app.persist()
        if onboarding { app.go("placement") } else { app.back() }
    }

    var body: some View {
        Group {
            if onboarding {
                editor.modifier(FirstStep(index: 2, skip: skip))
            } else {
                editor.navigationTitle(companionOnly ? "Companion" : "Edit profile")
                    .navigationBarTitleDisplayMode(.inline)
            }
        }
        .onAppear {
            guard !seeded else { return }
            seeded = true
            learner = app.who
            alias = app.alias
            tone = app.tone
        }
        .safeAreaInset(edge: .bottom) {
            FirstFooter { Primary(onboarding ? "Continue" : "Done", action: save) }
        }
    }

    private var editor: some View {
        TempoPage {
            Hero(companionOnly ? buddy : greeting,
                 companionOnly ? "Your companion" : onboarding ? "Both names are optional. You can change them later." : "Learning French with \(buddy)",
                 mood: mood, size: height == .compact || focused != nil ? 50 : 90)

            if !companionOnly {
                input(.learner, "Your first name", "Camille", $learner)
            }
            input(.buddy, "Your companion’s name", "Écho", $alias)

            if companionOnly { tonePicker }
            if onboarding {
                DisclosureGroup(isExpanded: $personalising) {
                    tonePicker.padding(.top, 10)
                } label: {
                    Label("Personalise \(buddy)", systemImage: "waveform")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(Color.tempoAccent)
                        .frame(minHeight: 44)
                }
                .onChange(of: personalising) { focused = nil }
            }
        }
    }

    private func input(_ id: Field, _ label: String, _ hint: String, _ value: Binding<String>) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(label).font(.subheadline.weight(.semibold)).accessibilityHidden(true)
            TextField(hint, text: value)
                .accessibilityLabel(label)
                .accessibilityIdentifier(id == .learner ? "profile.name" : "profile.companion")
                .textInputAutocapitalization(.words)
                .autocorrectionDisabled()
                .submitLabel(id == .learner ? .next : .done)
                .focused($focused, equals: id)
                .onSubmit {
                    if id == .learner { focused = .buddy }
                    else { save() }
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 12)
                .frame(minHeight: 52)
                .background(Color.tempoSoft, in: RoundedRectangle(cornerRadius: 17))
                .overlay {
                    RoundedRectangle(cornerRadius: 17)
                        .strokeBorder(focused == id ? Color.tempoAccent : .clear, lineWidth: 1.5)
                }
            if checked, let issue = NameGuard.issue(value.wrappedValue) {
                Label(issue, systemImage: "exclamationmark.circle")
                    .font(.subheadline)
                    .foregroundStyle(Color.tempoAccent)
                    .accessibilityLabel("\(label). \(issue)")
                    .onAppear { UIAccessibility.post(notification: .announcement, argument: "\(label). \(issue)") }
            }
        }
    }

    private var tonePicker: some View {
        VStack(alignment: .leading, spacing: 10) {
            SectionLabel("Tone")
            TempoSegment(label: "Tone", options: ["Gentle", "Playful", "Quiet"], selection: $tone)
            DetailNote([
                "Small reactions while you practise.",
                "A more expressive companion.",
                "Less motion and a still companion."
            ][tone])
        }
    }
}

// At accessibility sizes the same picker fits in a menu without clipping.
struct TempoSegment: View {
    @Environment(\.dynamicTypeSize) private var typeSize
    let label: String
    let options: [String]
    @Binding var selection: Int
    var usesHaptics = true

    var body: some View {
        let picker = Picker(label, selection: $selection) {
            ForEach(options.indices, id: \.self) { i in Text(options[i]).tag(i) }
        }
        Group {
            if typeSize.isAccessibilitySize {
                picker.pickerStyle(.menu).frame(minHeight: 44)
            } else {
                picker.pickerStyle(.segmented)
            }
        }
        .sensoryFeedback(.selection, trigger: selection) { _,_ in usesHaptics }
    }
}

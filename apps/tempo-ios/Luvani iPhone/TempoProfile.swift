import SwiftUI

struct TempoProfile: View {
    let route: String
    @Environment(Tempo.self) private var app
    @Environment(\.toggleOnboardingReplay) private var toggleReplay
    @Environment(\.accessibilityReduceMotion) private var systemReduce
    @State private var confirmSignOut = false
    @State private var confirmReset = false
    @State private var confirmForget = false
    @State private var confirmHistory = false

    private let times = ["Morning", "After lunch", "Evening", "Whenever I like"]
    private let minutes = ["5 minutes", "10 minutes", "15 minutes"]
    private let appearances = ["system", "light", "dark"]

    private var title: String {
        switch route {
        case "settings": "Settings"
        case "routine": "Daily practice"
        case "tutor": "Tutor"
        case "privacy": "Memory and history"
        case "aiTerms": app.inApp ? "Privacy" : "Terms of Service"
        default: "Profile"
        }
    }

    var body: some View {
        Group {
            switch route {
            case "settings": settings
            case "routine": routine
            case "tutor": tutor
            case "privacy": privacy
            case "aiTerms": EchoTerms()
            default: profile
            }
        }
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
    }

    private var profile: some View {
        TempoPage {
            Hero(app.who.isEmpty ? "Your profile" : app.name, "Learning French with \(app.buddy)", mood: "wink", size: 80)
            VStack(spacing: 10) {
                ActionRow("Edit profile", "", "person") { app.go("edit") }
                ActionRow(app.buddy, "Companion name and tone", "waveform", tone: 1) { app.go("wardrobe") }
            }
            SectionLabel("Your French")
            VStack(spacing: 10) {
                PlanLink()
                ActionRow("French passport", app.history ? "See your stamps" : "History paused", "book.closed", tone: 2) { app.go("stamp") }
                ActionRow("Recent conversations", "", "bubble.left.and.bubble.right", tone: 1) { app.go("journal") }
                ActionRow("Saved phrases", app.savedCount == 0 ? "Your phrasebook" : "\(app.savedCount) saved", "bookmark") { app.go("review") }
            }
        }
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("Settings", systemImage: "gearshape") { app.go("settings") }
                    .accessibilityIdentifier("profile.settings")
            }
        }
    }

    private var settings: some View {
        @Bindable var model = app
        let theme = Binding<Int>(
            get: { appearances.firstIndex(of: app.appearance) ?? 0 },
            set: { app.appearance = appearances[$0]; app.persist() }
        )
        let reduce = Binding<Bool>(
            get: { systemReduce || app.quiet },
            set: { if !systemReduce { app.quiet = $0; app.persist() } }
        )
        return TempoPage {
            SectionLabel("Practice")
            VStack(spacing: 10) {
                if app.replaying {
                    ActionRow("Return to my progress", "End this temporary session", "arrow.uturn.backward") { toggleReplay() }
                        .accessibilityIdentifier("replay.exit")
                }
                ActionRow("Daily practice", minutes[app.goal], "clock") { app.go("routine") }
                ActionRow("Tutor", app.tutorName, "mic", tone: 1) { app.go("tutor") }
                ActionRow("Next conversation", app.recommendedTask.title, "bubble.left", tone: 2) { app.go("scenes") }
                PreferenceSwitch("Autoplay tutor audio", value: $model.autoplay)
                    .onChange(of: app.autoplay) { app.persist() }
            }
            SectionLabel("Appearance")
            TempoSegment(label: "Appearance", options: ["System", "Light", "Dark"], selection: theme)
            PreferenceSwitch("Reduce motion", detail: systemReduce ? "On in system settings" : "", value: reduce)
                .disabled(systemReduce)
            SectionLabel("Account and privacy")
            VStack(spacing: 10) {
                EchoPermission()
                ActionRow("Memory and history", "", "lock") { app.go("privacy") }
                Link(destination:URL(string:"https://apps.apple.com/account/subscriptions")!) {
                    Label("Manage Apple subscriptions",systemImage:"arrow.up.right.square")
                        .font(.body.weight(.medium)).frame(maxWidth:.infinity,minHeight:44)
                }.accessibilityIdentifier("settings.subscriptions")
                if !app.replaying {
                    ActionRow("Replay onboarding", "Try it without changing your progress", "arrow.counterclockwise") { toggleReplay() }
                        .accessibilityIdentifier("replay.start")
                    Button { confirmSignOut = true } label: {
                        Label("Sign out of preview", systemImage: "rectangle.portrait.and.arrow.right")
                            .frame(maxWidth: .infinity, minHeight: 44)
                    }
                    .font(.body.weight(.medium))
                    .alert("Sign out of the preview?", isPresented: $confirmSignOut) {
                        Button("Sign out and clear profile", role: .destructive) { app.signOut() }
                        Button("Cancel", role: .cancel) {}
                    } message: {
                        Text("Signing out clears your local profile, saved phrases, matches and progress on this device.")
                    }
                }
            }
        }
    }

    private var routine: some View {
        @Bindable var model = app
        return TempoPage {
            SectionLabel("When do you practise?")
            PreferenceChoices(labels: times, icons: ["sunrise", "sun.max", "moon.stars", "clock"], selection: $model.cue)
            SectionLabel("Daily goal")
            PreferenceChoices(labels: minutes, icons: [], selection: $model.goal)
            DetailNote("Find your plan in This week. Luvani won’t send reminders.")
        }
        .safeAreaInset(edge: .bottom) {
            FirstFooter { Primary("Done") { app.back() } }
        }
        .onChange(of: app.cue) { app.persist() }
        .onChange(of: app.goal) { app.persist() }
    }

    private var tutor: some View {
        let rate = Binding<Int>(get: { app.slow ? 1 : 0 }, set: { app.slow = $0 == 1; app.persist() })
        let sample = lessons[app.scene]
        return TempoPage {
            Hero(app.tutorName, "Tap a name to choose it. Tap the speaker to listen.", mood: app.playing == sample.promptClip ? "talk" : "listen", size: 78)
            TutorChoices()
            SectionLabel("Pace")
            TempoSegment(label: "Pace", options: ["Natural", "Slower"], selection: rate)
        }
        .safeAreaInset(edge: .bottom) {
            FirstFooter { Primary("Done") { app.back() } }
        }
        .onChange(of: app.tutor) { app.stopAudio(); app.persist() }
        .onChange(of: app.slow) { app.stopAudio() }
        .onDisappear { app.stopAudio() }
    }

    private var privacy: some View {
        let practiceHistory = Binding<Bool>(
            get: { app.history },
            set: { newValue in
                if newValue { app.history = true; app.persist() }
                else { confirmHistory = true }
            }
        )
        let memory = Binding<Bool>(
            get: { app.memory },
            set: { newValue in
                if newValue { app.memory = true; app.persist() }
                else { confirmForget = true }
            }
        )
        return TempoPage {
            SectionLabel("Play")
            PreferenceSwitch("Play memory", detail: "Save new Outfox words and suggest a conversation after Play.", value: memory)
                .alert("Turn off Play memory?", isPresented: $confirmForget) {
                    Button("Turn off and forget words", role: .destructive) {
                        app.memory = false
                        app.persist()
                    }
                    Button("Cancel", role: .cancel) {}
                } message: { Text("Saved Outfox words will be removed. Your scores stay the same.") }
            SectionLabel("Journey")
            PreferenceSwitch("Keep practice history", detail: "Use first answers to adjust your plan on this device. Keep dates, scenes and stamps.", value: practiceHistory)
                .alert("Turn off practice history?", isPresented: $confirmHistory) {
                    Button("Turn off and clear history", role: .destructive) {
                        app.history = false
                        app.persist()
                    }
                    Button("Cancel", role: .cancel) {}
                } message: {
                    Text("This clears plan adjustments, practice records, Journey discoveries, stamps and rehearsals. Your chosen starting point, daily marks, results and saved phrases stay.")
                }
            if app.replaying {
                SectionLabel("Temporary practice")
                DetailNote("These changes end when you return to your profile.")
            } else {
                SectionLabel("On this device")
                DetailNote("Names, daily marks and any saved history stay here. Recordings and replies disappear when you close the preview.")
                Button(role: .destructive) { confirmReset = true } label: {
                    Label("Reset preview", systemImage: "arrow.counterclockwise")
                        .frame(maxWidth: .infinity, minHeight: 44)
                }
                .buttonStyle(.bordered)
                .buttonBorderShape(.capsule)
                .tint(.red)
                .alert("Remove this preview’s data?", isPresented: $confirmReset) {
                    Button("Reset preview", role: .destructive) { app.reset() }
                    Button("Cancel", role: .cancel) {}
                } message: {
                    Text("This removes your local names, settings, practice and game progress and opens Welcome. It won’t delete any online account.")
                }
            }
        }
    }
}

private struct PreferenceChoices: View {
    let labels: [String]
    let icons: [String]
    @Binding var selection: Int

    var body: some View {
        VStack(spacing: 8) {
            ForEach(labels.indices, id: \.self) { index in
                let selected = selection == index
                Button {
                    selection = index
                } label: {
                    HStack(spacing: 12) {
                        if icons.indices.contains(index) {
                            Image(systemName: icons[index]).frame(width: 24)
                        }
                        Text(labels[index])
                            .font(.body.weight(.medium))
                            .multilineTextAlignment(.leading)
                        Spacer(minLength: 8)
                        Image(systemName: selected ? "checkmark.circle.fill" : "circle")
                            .font(.title3)
                            .foregroundStyle(selected ? Color.tempoAccent : .tempoDetail)
                            .accessibilityHidden(true)
                    }
                    .foregroundStyle(Color.tempoInk)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 8)
                    .frame(minHeight: 52)
                    .background(selected ? Color.tempoTint(0) : Color.tempoSoft, in: RoundedRectangle(cornerRadius: 18))
                    .contentShape(Rectangle())
                }
                .buttonStyle(TempoPress())
                .accessibilityLabel(labels[index])
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .sensoryFeedback(.selection, trigger: selection)
    }
}

private struct PreferenceSwitch: View {
    let title: String
    var detail: String
    @Binding var value: Bool

    init(_ title: String, detail: String = "", value: Binding<Bool>) {
        self.title = title
        self.detail = detail
        self._value = value
    }

    var body: some View {
        Toggle(isOn: $value) {
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(.body.weight(.medium))
                if !detail.isEmpty { DetailNote(detail) }
            }
            .fixedSize(horizontal: false, vertical: true)
        }
        .tint(.tempoAccent)
        .frame(minHeight: 44)
    }
}


// During onboarding the details are read-only. Settings reuses the same consent controls.
struct EchoPermission: View {
    @Environment(Tempo.self) private var app
    @Environment(\.dynamicTypeSize) private var type
    private var enabled: Bool { app.shareWithOpenAI }

    var body: some View {
        Button { app.go("aiTerms") } label: {
            let stacked = type >= .xxLarge
            let layout = stacked ? AnyLayout(VStackLayout(alignment: .leading, spacing: 10))
                                 : AnyLayout(HStackLayout(spacing: 12))
            layout {
                if !stacked {
                    Image(systemName: "hand.raised")
                        .font(.headline).foregroundStyle(Color.pen(0))
                        .frame(width: 40, height: 40)
                        .background(Color.tempoTint(0), in: RoundedRectangle(cornerRadius: 14))
                        .accessibilityHidden(true)
                }
                VStack(alignment: .leading, spacing: 3) {
                    Text("AI permissions").font(.body.weight(.semibold))
                    DetailNote("Tutor, Ask " + app.buddy + " and data sharing")
                }
                .fixedSize(horizontal: false, vertical: true).multilineTextAlignment(.leading)
                if !stacked { Spacer(minLength: 0) }
                HStack(spacing: 10) {
                    Text(enabled ? "On" : "Off").font(.subheadline).foregroundStyle(Color.tempoDetail).fixedSize()
                    if stacked { Spacer(minLength: 0) }
                    Image(systemName: "chevron.right").font(.footnote.bold())
                        .foregroundStyle(Color.tempoDetail).accessibilityHidden(true)
                }
            }
            .padding(13).frame(maxWidth: .infinity, minHeight: 60)
            .foregroundStyle(Color.tempoInk)
            .background(Color.tempoSoft, in: RoundedRectangle(cornerRadius: 20))
            .contentShape(Rectangle())
        }
        .buttonStyle(TempoPress())
        .accessibilityIdentifier("privacy.details")
        .accessibilityLabel("AI permissions")
        .accessibilityValue(enabled ? "On" : "Off")
        .accessibilityHint("Read how AI uses your data.")
    }
}

struct EchoTerms: View {
    @Environment(Tempo.self) private var app
    @State private var selection = ConsentSelection()

    var body: some View {
        TempoPage(spacing: 17) {
            VStack(alignment: .leading, spacing: 8) {
                Text(app.inApp ? "AI permissions" : "Terms and Privacy").font(.title.bold()).accessibilityAddTraits(.isHeader)
                Text("For online tutor and chat replies, OpenAI receives what you send, including any photo you attach, and up to four recent exchanges. Your microphone audio stays on this device.")
                    .fixedSize(horizontal: false, vertical: true).accessibilityIdentifier("privacy.recipient")
                Text("Online voices are optional. If enabled in Tutor, ElevenLabs receives the tutor’s French reply to read aloud. Replies may include details you mention. Switch off online voices at any time.")
                    .fixedSize(horizontal: false, vertical: true).accessibilityIdentifier("privacy.voiceRecipient")
                DetailNote("Memory is optional. Saved progress can personalise your practice. Your learning history and voice recordings stay on this device.")
                if !app.inApp {
                    DetailNote("If you continue as a guest after practice, we’ll ask again before you next use AI.")
                }
                if EchoRelay.configured == nil {
                    DetailNote("This preview is offline. No questions or photos leave your device.")
                }
            }
            if app.inApp {
                if let date = app.acceptedOn {
                    DetailNote("Permission granted " + date.formatted(date:.abbreviated,time:.omitted))
                    Button("Withdraw AI permission",role:.destructive) {
                        selection = ConsentSelection()
                        app.withdrawAI()
                        UIAccessibility.post(notification:.announcement, argument:"AI permission withdrawn.")
                    }.font(.body.weight(.semibold)).frame(maxWidth:.infinity,minHeight:48)
                        .background(Color.tempoSoft,in:RoundedRectangle(cornerRadius:16))
                        .accessibilityIdentifier("privacy.withdraw")
                } else {
                    DetailNote("AI is off. You can still review phrases, manage subscriptions and change your privacy settings.")
                    ConsentRows(selection:$selection)
                    Primary("Allow AI") { selection.submit(app) }.accessibilityIdentifier("privacy.accept")
                }
                if app.relayIssue {
                    DetailNote(app.shareWithOpenAI ? "Online help is unavailable. Practice stays on this device." :
                        "Permission is off on this device. We couldn’t confirm withdrawal with the private relay.")
                    if !app.shareWithOpenAI {
                        Button("Retry withdrawal") { app.retryWithdrawal() }.frame(minHeight:44)
                    }
                }
            }
            VStack(alignment: .leading, spacing: 9) {
                SectionLabel("Tutor conversations")
                Text("You can check dictated words before sending. For a French reply and feedback, we share your submitted text with the scene and goal. Luvani checks how you answered to decide whether to adjust later practice.")
                Text("Only this conversation supplies context. Guided examples and follow-ups don’t raise your level. Play rehearsals stay on this device.")
                SectionLabel("When you ask " + app.buddy)
                Text("Sharing starts when you send a question. If you crop a photo, only that area is shared through Luvani’s server. A follow-up can send it again.")
                Text("The request can include the subject, text from the photo and whether you confirmed it. The chat context comes from this topic only.")
            }
            VStack(alignment: .leading, spacing: 9) {
                SectionLabel("Privacy")
                Text("We remove photo metadata and leave out your profile, recordings and Play history. Avoid sharing personal details in photos or messages.")
                Text("OpenAI may keep content for safety checks, usually for up to 30 days. Withdraw permission in Settings at any time. This stops new requests but can’t recall information already sent.")
                Link("How OpenAI handles data", destination: URL(string: "https://developers.openai.com/api/docs/guides/your-data")!)
                    .frame(minHeight: 44)
            }
            VStack(alignment: .leading, spacing: 9) {
                SectionLabel("Using Luvani")
                Text("Luvani is for learners aged 13 and over. AI can misread photos or translations. Check important details before relying on a reply.")
                Link("Apple’s standard app licence", destination: URL(string: "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/")!)
                    .frame(minHeight: 44)
            }
        }
    }
}

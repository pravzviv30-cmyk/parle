import SwiftUI

// These turns stay inside the photo experience. They don't replace the
// original tutor draft, score a Play match or certify independent speech.
struct EchoPractice:View {
    let lesson:EchoExercise
    let onHelp:(EchoLine) -> Void
    @Environment(Tempo.self) private var app
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var phase
    @Environment(\.accessibilityReduceMotion) private var reduced
    @StateObject private var voice = VoicePractice()
    @StateObject private var reader = EchoReader()
    @State private var answers:[Attempt] = []
    @State private var writing = false
    @State private var draft = ""
    @State private var reveal = false
    @State private var translation = false
    @FocusState private var focused:Bool
    private struct Attempt {
        let text:String
        let clip:VoiceRehearsals.Take?
    }
    private var count:Int { lesson.prompt == nil || lesson.responses.isEmpty ? 1 : 2 }
    private var done:Bool { answers.count >= count }
    private var example:[EchoLine] { answers.isEmpty ? [lesson.request] : lesson.responses }
    private var entered:String { draft.trimmingCharacters(in:.whitespacesAndNewlines) }

    var body:some View {
        ScrollViewReader { proxy in
            TempoPage(spacing:16) {
                VStack(spacing:10) {
                    Pal(0,voice.active ? "listen" : reader.speaking == nil ? "chat" : "chatTalk",focused ? 52 : 94)
                    Text(done ? "Your practice" : (answers.isEmpty ? "Say it in French" : app.buddy+" asks"))
                        .font(.subheadline.weight(.medium)).foregroundStyle(.secondary)
                }.frame(maxWidth:.infinity).id("top")
                if done { recap } else { prompt }
            }
            .onChange(of:answers.count) { _,_ in proxy.scrollTo("top",anchor:.top) }
            .safeAreaInset(edge:.bottom,spacing:0) {
                if !done {
                    input.padding(.horizontal,18).padding(.top,8).padding(.bottom,12)
                        .frame(maxWidth:580).background(Color.tempoPaper)
                }
            }
        }
        .navigationTitle(done ? "Review" : count == 1 ? "Guided practice" : "Guided practice · \(answers.count+1) of \(count)")
        .navigationBarTitleDisplayMode(.inline)
        .animation(reduced || app.quiet ? nil : .snappy(duration:0.2),value:answers.count)
        .onChange(of:phase) { _, value in
            if value == .background || (value == .inactive && voice.phase != .asking) { stop() }
        }
        .onDisappear { stop(); answers.removeAll(); draft = ""; voice.draft = nil }
        .alert("Recording unavailable",isPresented:Binding(get:{voice.problem != nil},set:{if !$0 { voice.problem = nil }})) {
            if voice.canOpenSettings { Button("Open Settings") { voice.problem=nil; VoiceSettingsButton.open() } }
            Button("Type instead") { voice.problem = nil; switchInput() }
            Button("Close",role:.cancel) { voice.problem = nil }
        } message: { Text(voice.problem ?? "") }
        .alert("French voice unavailable",isPresented:$reader.error) { Button("OK") {} }
    }

    @ViewBuilder private var prompt:some View {
        VStack(spacing:10) {
            if answers.isEmpty {
                Text(lesson.request.en).font(.title2.bold())
            } else if let cue = lesson.prompt {
                Text(cue.fr).font(.title2.bold()).environment(\.locale,Locale(identifier:"fr"))
                if translation { Text(cue.en).foregroundStyle(.secondary) }
                HStack(spacing:18) {
                    play(cue)
                    Button(translation ? "Hide English" : "Translate") { translation.toggle() }
                        .frame(minHeight:44)
                }.font(.subheadline.weight(.semibold))
            }
        }.multilineTextAlignment(.center).fixedSize(horizontal:false,vertical:true)
            .frame(maxWidth:.infinity)
        if reveal {
            ForEach(example,id:\.self) { model($0) }
        } else {
            Button {
                reveal = true
                example.forEach(onHelp)
            } label: {
                Label(answers.isEmpty ? "Show French" : "See possible replies",systemImage:"lightbulb")
                    .font(.subheadline.weight(.semibold)).frame(minHeight:44)
            }.frame(maxWidth:.infinity).accessibilityIdentifier("echo.practice.hint")
        }
    }

    @ViewBuilder private var input:some View {
        if writing {
            HStack(alignment:.bottom,spacing:10) {
                Button(action:switchInput) { Image(systemName:"mic").frame(width:44,height:46) }
                    .accessibilityLabel("Use voice")
                TextField("Your reply in French",text:$draft,axis:.vertical)
                    .focused($focused).lineLimit(1...3).submitLabel(.done)
                    .padding(.horizontal,14).padding(.vertical,13)
                    .background(Color.tempoSoft,in:RoundedRectangle(cornerRadius:19))
                    .accessibilityIdentifier("echo.practice.draft")
                    .onChange(of:draft) { _,value in if value.count > 300 { draft = String(value.prefix(300)) } }
                Button(action:advance) {
                    Image(systemName:"arrow.up.circle.fill").font(.title).frame(width:44,height:46)
                }.disabled(entered.rangeOfCharacter(from:.alphanumerics) == nil)
                    .accessibilityLabel("Send practice reply").accessibilityIdentifier("echo.practice.send")
            }
        } else if voice.active {
            Button {
                if voice.phase == .listening { voice.finish() } else { voice.cancel() }
            } label: {
                Label(voice.phase == .listening ? "Stop · \(voice.seconds) s" : "Cancel",
                      systemImage:"stop.circle.fill").font(.headline).frame(minHeight:52)
            }.frame(maxWidth:.infinity).accessibilityIdentifier("echo.practice.stop")
        } else if let clip = voice.draft {
            VStack(spacing:6) {
                HStack(spacing:24) {
                    replay(clip)
                    Button("Record again") { stop(); voice.draft = nil }
                }.frame(minHeight:44)
                Primary(answers.count+1 == count ? "Review" : "Continue") { advance() }
            }
        } else {
            VStack(spacing:6) {
                HStack(spacing:12) {
                    Primary("Record a reply","mic.fill") {
                        stop()
                        voice.start(.rehearse)
                    }.accessibilityIdentifier("echo.practice.record")
                    Button(action:switchInput) {
                        Image(systemName:"keyboard").font(.title3).frame(width:54,height:54)
                            .background(Color.tempoSoft,in:Circle())
                    }.accessibilityLabel("Type your reply").accessibilityIdentifier("echo.practice.type")
                }
                Text("You can replay your voice until you leave practice.")
                    .font(.footnote).foregroundStyle(.secondary).multilineTextAlignment(.center)
            }
        }
    }

    @ViewBuilder private var recap:some View {
        ForEach(answers.indices,id:\.self) { i in
            if i == 1, let question = lesson.prompt {
                Text(question.fr).font(.headline).fixedSize(horizontal:false,vertical:true)
            }
            HStack {
                Spacer(minLength:16)
                if let clip = answers[i].clip { replay(clip) }
                else { Text(answers[i].text).padding(14).background(Color.tempoTint(0),in:RoundedRectangle(cornerRadius:18)) }
            }
            Text(i == 0 ? "One way to say it" : "Possible replies").font(.subheadline).foregroundStyle(.secondary)
            ForEach(i == 0 ? [lesson.request] : lesson.responses,id:\.self) { line in
                model(line).onAppear { onHelp(line) }
            }
        }
        Primary("Done") { dismiss() }.accessibilityIdentifier("echo.practice.done")
        Button("Try again") {
            stop()
            answers.removeAll()
            reveal = false
            translation = false
            if writing { focused = true }
        }.frame(maxWidth:.infinity,minHeight:44)
    }

    private func model(_ line:EchoLine) -> some View {
        HStack(spacing:10) {
            VStack(alignment:.leading,spacing:5) {
                Text(line.fr).font(.headline).environment(\.locale,Locale(identifier:"fr"))
                Text(line.en).font(.subheadline).foregroundStyle(.secondary)
            }
            Spacer(minLength:0)
            play(line).labelStyle(.iconOnly)
        }.padding(14).background(Color.tempoSoft,in:RoundedRectangle(cornerRadius:18))
    }

    private func play(_ line:EchoLine) -> some View {
        Button {
            voice.stopPlaying()
            reader.toggle(line,slow:app.slow)
        } label: {
            Label(reader.speaking == line.fr ? "Stop" : "Listen",
                  systemImage:reader.speaking == line.fr ? "stop.fill" : "speaker.wave.2")
                .frame(minWidth:44,minHeight:44)
        }.disabled(voice.active)
    }

    private func replay(_ clip:VoiceRehearsals.Take) -> some View {
        Button {
            reader.stop()
            voice.togglePlayback(clip)
        } label: {
            Label(voice.playing == clip.id ? "Stop" : "Hear my reply",
                  systemImage:voice.playing == clip.id ? "stop.fill" : "play.fill").frame(minHeight:44)
        }
    }

    private func stop() { reader.stop(); voice.cancel(); voice.stopPlaying() }
    private func switchInput() {
        stop()
        writing.toggle()
        focused = writing
    }
    private func advance() {
        guard !done, !voice.active, writing ? entered.rangeOfCharacter(from:.alphanumerics) != nil : voice.draft != nil else { return }
        stop()
        answers.append(Attempt(text:writing ? entered : "",clip:writing ? nil : voice.draft))
        draft = ""
        voice.draft = nil
        reveal = false
        focused = writing && !done
        if !done, let cue = lesson.prompt {
            onHelp(cue)
            if app.autoplay { reader.toggle(cue,slow:app.slow) }
        }
    }
}

struct EchoDiscoveries:View {
    @Environment(Tempo.self) private var app
    @Environment(\.dismiss) private var dismiss
    @State private var expanded:EchoLine?
    @State private var practice:EchoExercise?
    var body:some View {
        NavigationStack {
            TempoPage {
                DetailNote("Recall the French, then tap to check. Removing a discovery keeps the phrase in Saved phrases.")
                ForEach(app.discoveries) { item in
                    VStack(alignment:.leading,spacing:8) {
                        Button {
                            expanded = expanded == item.line ? nil : item.line
                            if expanded != nil { app.standalonePhrase(item.line) }
                        } label: {
                            HStack {
                                VStack(alignment:.leading,spacing:5) {
                                    Text(item.line.en).font(.headline)
                                    Text("Ask " + app.buddy + " · " + item.added.formatted(date:.abbreviated,time:.omitted))
                                        .font(.footnote).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Image(systemName:expanded == item.line ? "chevron.up" : "chevron.down")
                            }.frame(minHeight:52).contentShape(Rectangle())
                        }.buttonStyle(TempoPress()).multilineTextAlignment(.leading)
                            .accessibilityIdentifier("discovery.reveal")
                        if expanded == item.line {
                            Text(item.line.fr).font(.title3.bold()).environment(\.locale,Locale(identifier:"fr"))
                            ViewThatFits(in:.horizontal) {
                                HStack { actions(item.line) }
                                VStack(alignment:.leading) { actions(item.line) }
                            }
                        }
                    }.padding(.horizontal,16).padding(.vertical,10)
                        .background(Color.tempoSoft,in:RoundedRectangle(cornerRadius:18))
                }
            }
            .navigationTitle("Photo discoveries").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement:.confirmationAction) { Button("Done") { dismiss() } } }
            .navigationDestination(item:$practice) { lesson in
                EchoPractice(lesson:lesson,onHelp:app.standalonePhrase)
            }
        }
        .tint(Color.tempoAccent)
    }

    @ViewBuilder private func actions(_ line:EchoLine) -> some View {
        Button { practice = EchoExercise.recall(line) } label:{
            Label("Practise",systemImage:"waveform").frame(minHeight:44)
        }.accessibilityIdentifier("discovery.practice")
        Button("Remove from Journey",role:.destructive) {
            app.remember(line,enabled:false)
            expanded = nil
            if app.discoveries.isEmpty { dismiss() }
        }.frame(minHeight:44).accessibilityIdentifier("discovery.remove")
    }
}

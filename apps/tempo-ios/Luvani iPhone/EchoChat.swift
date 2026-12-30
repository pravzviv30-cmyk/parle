import SwiftUI

struct EchoChat: View {
    var onHelp: (EchoLine) -> Void = { _ in }
    @Environment(Tempo.self) private var app
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var phase
    @Environment(\.accessibilityReduceMotion) private var reduce
    @Environment(\.dynamicTypeSize) private var type
    @State private var session = EchoSession()
    @StateObject private var reader = EchoReader()
    // Text is not a playback identity. A later turn can repeat the same French.
    private struct Playback: Equatable {
        let turn: UUID
        let index: Int
    }
    @State private var reading: Playback?
    private var activeReading: Playback? { reader.speaking == nil ? nil : reading }
    @State private var detent = PresentationDetent.fraction(0.84)
    @State private var crop = false
    @State private var submitting = false
    @State private var reachable: Bool?
    @State private var showing: EchoLine?
    @State private var exercise: EchoExercise?
    @FocusState private var focus: Field?
    private enum Field { case label, question }
    private var motion: Animation? { reduce || app.quiet ? nil : .snappy(duration:0.23) }

    var body: some View {
        ZStack {
            if !app.shareWithOpenAI { Color.tempoPaper }
            else if session.camera {
                EchoCamera(onImage:{ data in
                    detent = .large
                    session.attach(data)
                },onManual:{
                    detent = .large
                    session.manual()
                    focus = .label
                },onCancel:{
                    if session.started { session.camera = false }
                    else { dismiss() }
                })
                .task {
                    guard !ProcessInfo.processInfo.isLowPowerModeEnabled,
                          ProcessInfo.processInfo.thermalState.rawValue < ProcessInfo.ThermalState.serious.rawValue else { return }
                    await EchoOnDevice.prepareCamera()
                }
            } else {
                chat
            }
        }
        .animation(motion,value:session.camera)
        .background(Color.tempoPaper.ignoresSafeArea())
        .overlay { if phase != .active { Color.tempoPaper.ignoresSafeArea() } }
        .presentationDetents([.fraction(0.84),.large],selection:$detent)
        .presentationDragIndicator(.hidden)
        .interactiveDismissDisabled(session.camera && session.started)
        .onChange(of:phase) { _, value in if value != .active { reader.stop() }; if value == .background { session.cancelAnswer() } }
        .onReceive(NotificationCenter.default.publisher(for:UIApplication.didReceiveMemoryWarningNotification)) { _ in
            reader.stop()
            session.releasePhotos()
            Task { await EchoOnDevice.discardPreparation() }
        }
        .onDisappear {
            reader.stop()
            Task { await EchoOnDevice.discardPreparation() }
            if !crop && showing == nil && exercise == nil { session.end() }
        }
        .onChange(of:app.shareWithOpenAI,initial:true) { _,allowed in
            if !allowed { reader.stop(); session.end(); dismiss() }
        }
        .onChange(of:app.onlineReceipt,initial:true) { _,receipt in
            session.configureOnline(receipt: app.shareWithOpenAI ? receipt : nil)
        }
        .task(id:session.online) {
            reachable = nil
            guard session.online,let service=EchoRelay.configured else { return }
            let available = await service.preflight()
            if !Task.isCancelled { reachable = available }
            if let date=session.connectionEnds, !Task.isCancelled {
                do { try await Task.sleep(for:.seconds(max(0,date.timeIntervalSinceNow))) }
                catch {return}
                reachable = nil
            }
        }
        .onChange(of:app.inApp) { _,inside in
            if !inside { session.end();dismiss() }
        }
        .alert("French voice unavailable",isPresented:$reader.error) {
            Button("OK") {}
        } message: { Text("You can still show the phrase.") }
    }

    private var chat: some View {
        NavigationStack {
            VStack(spacing:0) {
                GeometryReader { bounds in
                    thread(height:bounds.size.height)
                }
                composer
            }
            .frame(maxWidth:620)
            .frame(maxWidth:.infinity)
            .background(Color.tempoPaper)
            .navigationDestination(item:$exercise) { lesson in
                EchoPractice(lesson:lesson,onHelp:onHelp)
            }
            .navigationTitle("Ask " + app.buddy)
            .navigationBarTitleDisplayMode(.inline)
            .toolbarBackground(Color.tempoPaper,for:.navigationBar)
            .toolbarBackground(.visible,for:.navigationBar)
            .toolbar {
                ToolbarItem(placement:.cancellationAction) {
                    Button("Close",systemImage:"xmark"){ reader.stop(); session.end(); dismiss() }
                        .labelStyle(.iconOnly).accessibilityIdentifier("echo.close")
                }
                ToolbarItem(placement:.primaryAction) {
                    Menu {
                        if app.shareWithOpenAI {
                            Button("Withdraw AI permission",systemImage:"iphone") {
                                session.setPermission(false)
                                app.withdrawAI()
                            }.accessibilityIdentifier("echo.disableOnline")
                        }
                        Button("Type a new word",systemImage:"pencil") {
                            reader.stop()
                            session.manual()
                            focus = .label
                        }
                        Button("Clear conversation",systemImage:"trash",role:.destructive) {
                            reader.stop()
                            session.end()
                            focus = nil
                        }
                    } label:{ Image(systemName:"ellipsis") }
                    .accessibilityLabel("Photo conversation options")
                }
            }
        }
        .tint(Color.tempoAccent)
        .sheet(isPresented:$crop) {
            if let frame = session.frame {
                EchoCrop(picture:frame.preview) { session.crop($0) }
            }
        }
        .sheet(isPresented:Binding(get:{ showing != nil },set:{ if !$0 { showing = nil } })) {
            if let line = showing { EchoDisplay(line:line) }
        }
    }

    private func thread(height:CGFloat) -> some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment:.leading,spacing:22) {
                    ForEach(session.turns) { turn in
                        exchange(turn).id(turn.id)
                    }
                    if session.preparing && session.displayedPhoto == nil {
                        ProgressView("Opening photo…").frame(maxWidth:.infinity).padding(32)
                    } else if session.editing {
                        draft(height:height).id("draft")
                    } else if !session.status.isEmpty {
                        DetailNote(session.status).id("reply-status")
                    }
                }
                .frame(maxWidth:.infinity,alignment:.leading)
                .padding(.horizontal,18).padding(.vertical,14)
            }
            .scrollDismissesKeyboard(.interactively)
            .scrollBounceBehavior(.basedOnSize)
            .onChange(of:session.turns.last?.id) { _, id in
                if let id {
                    if let turn = session.turns.last {
                        if !turn.dialogue.isEmpty { turn.dialogue.forEach(onHelp) }
                        else if let phrase = turn.phrase { onHelp(phrase) }
                        if turn.online { reachable = true }
                    }
                    proxy.scrollTo(id,anchor:.top)
                }
            }
            .onChange(of:session.editing) { _, editing in
                if editing { proxy.scrollTo("draft",anchor:.top) }
            }
            .onChange(of:session.status) { _, value in
                if !value.isEmpty && !session.editing {
                    proxy.scrollTo("reply-status",anchor:.bottom)
                    UIAccessibility.post(notification:.announcement,argument:value)
                }
            }
            .onChange(of:focus) { _, field in
                if field == .label {
                    session.preserveSelection()
                    proxy.scrollTo("words",anchor:.center)
                }
            }
        }
    }

    @ViewBuilder private func draft(height:CGFloat) -> some View {
        VStack(alignment:.leading,spacing:12) {
            if let photo = session.displayedPhoto {
                if focus != nil && !type.isAccessibilitySize {
                    HStack(spacing:10) {
                        photoPreview(photo,compact:true).frame(width:78,height:72)
                        photoActions
                    }
                } else {
                    photoPreview(photo,compact:false,available:height)
                    photoActions
                }
            } else {
                HStack(spacing:12) {
                    Pal(0,"curious",46)
                    Text("What do you see?").font(.title2.bold())
                }.padding(.top,6)
            }
            if session.preparing || session.scanning {
                HStack {
                    ProgressView()
                    Text(session.rechecking ? "Checking on this device…" : "Reading the photo…").font(.subheadline)
                    Spacer()
                    Button(session.rechecking ? "Stop" : "Type instead") {
                        if !session.rechecking { focus = .label }
                        session.stopReading()
                    }.frame(minHeight:44)
                        .disabled(session.preparing)
                }
            } else {
                if session.checking && !session.thinking {
                    HStack(spacing:10) {
                        ProgressView()
                        Text(session.answering ? "Finding the French…" : "Looking closer…").font(.subheadline)
                        Spacer()
                        Button("Stop") { session.stopReading() }.frame(minHeight:44)
                    }
                }
                if !session.status.isEmpty { DetailNote(session.status) }
                if let caption = session.suggestionCaption, focus == nil {
                    Text(caption).font(.subheadline.weight(.medium)).foregroundStyle(Color.tempoDetail)
                }
                if session.subject.isEmpty && focus == nil { subjectChoices }
                words.id("words")
                if !session.thinking && (!session.subject.isEmpty || !session.checking || session.online) {
                    let action = session.guide?.action
                    if height < 300 && focus != nil && type <= .xLarge {
                        HStack(spacing:10) {
                            shortQuestion("Name it",session.nameQuestion,"echo.meaning")
                            if let action { shortQuestion(action.short,action.title,action.id) }
                        }
                    } else {
                        suggestions(action)
                    }
                }
                if session.canRetryPhotoCheck {
                    VStack(alignment:.leading,spacing:0) {
                        DetailNote("On-device help. Check the photo again to use online AI.")
                        Button { session.retryPhotoCheck() } label: {
                            Label("Check photo again",systemImage:"arrow.clockwise")
                                .font(.subheadline.weight(.semibold)).frame(minHeight:44)
                        }.accessibilityIdentifier("echo.recheck")
                            .accessibilityHint("Checks the photo on this device. Send your question separately.")
                    }.padding(.horizontal,5)
                } else if !session.online && (session.frame != nil || (session.subject.isEmpty && session.status.isEmpty)) {
                    DetailNote(session.frame == nil ? "Try a name like laptop or umbrella." : "On-device help")
                        .padding(.horizontal,5)
                }
            }
        }
    }

    private func photoPreview(_ photo:CGImage, compact:Bool, available:CGFloat = 0) -> some View {
        Image(decorative:photo,scale:1)
            .resizable().scaledToFit()
            .overlay {
                GeometryReader { geometry in
                    let size = geometry.size
                    ZStack {
                        Color.clear
                        if let rect = session.region {
                            RoundedRectangle(cornerRadius:12).stroke(.white,lineWidth:2)
                                .shadow(color:.black.opacity(0.7),radius:2)
                                .frame(width:rect.width*size.width,height:rect.height*size.height)
                                .position(x:rect.midX*size.width,y:rect.midY*size.height)
                                .allowsHitTesting(false)
                        }
                    }
                    .contentShape(Rectangle())
                    .onTapGesture { point in
                        guard size.width > 0, size.height > 0 else { return }
                        if compact { focus = nil; return }
                        reader.stop()
                        session.point(at:CGPoint(x:point.x/size.width,y:point.y/size.height))
                    }
                    .accessibilityElement(children:.ignore)
                    .accessibilityLabel(session.region == nil ? "Photo" : "Selected area")
                    .accessibilityHint("Use Crop to adjust the area to read.")
                    .accessibilityAddTraits(.isButton)
                    .accessibilityAction { focus = nil; crop = true }
                    .accessibilityIdentifier("echo.photo")
                }
            }
            .sensoryFeedback(.selection,trigger:session.region)
            .animation(motion,value:session.region)
            .frame(maxWidth:.infinity)
            .frame(maxHeight:compact ? 72 : max(108,min(270,available - 308)))
            .background(Color.tempoSoft)
            .clipShape(RoundedRectangle(cornerRadius:compact ? 14 : 22))
            .overlay(alignment:.topTrailing) {
                Button { session.clear(); focus = nil } label:{
                    Image(systemName:"xmark").font(.subheadline.bold()).foregroundStyle(.white)
                        .frame(width:compact ? 26 : 38,height:compact ? 26 : 38)
                        .background(.black.opacity(0.7),in:Circle()).frame(width:46,height:46)
                }.accessibilityLabel("Remove photo").accessibilityIdentifier("echo.remove")
            }
    }

    private var photoActions: some View {
        HStack(spacing:6) {
            Button { focus = nil; crop = true } label: {
                Label("Crop",systemImage:"crop").frame(minWidth:44,minHeight:44).contentShape(Rectangle())
            }.accessibilityLabel("Crop").accessibilityIdentifier("echo.crop")
            Spacer(minLength:2)
            if session.region != nil {
                Button {
                    focus = nil
                    session.restorePhoto()
                } label: {
                    Label("Whole photo",systemImage:"arrow.up.left.and.arrow.down.right")
                        .frame(minHeight:44)
                }.accessibilityIdentifier("echo.whole")
            } else if focus == nil && !type.isAccessibilitySize {
                Text("Tap an item").font(.footnote).foregroundStyle(Color.tempoDetail)
                    .lineLimit(1).accessibilityHidden(true)
            }
            Spacer(minLength:2)
            Button(action:presentCamera) {
                Label("Retake",systemImage:"camera").frame(minWidth:44,minHeight:44).contentShape(Rectangle())
            }.accessibilityLabel("Retake").accessibilityIdentifier("echo.retake")
        }.font(.subheadline.weight(.semibold)).labelStyle(EchoActionLabel())
        .padding(.horizontal,6)
    }

    private var subjectChoices: some View {
        let options = Array((session.subjects + session.reading.lines.filter(\.confident).map(\.text)).prefix(3))
        return VStack(spacing:0) {
            ForEach(Array(options.enumerated()),id:\.offset) { index, name in
                if index > 0 { Divider().padding(.leading,44) }
                let isText = index >= session.subjects.count
                Button {
                    session.editLabel(name,printed:isText)
                } label: {
                    HStack(spacing:12) {
                        Image(systemName:isText ? "text.viewfinder" : "viewfinder").frame(width:22)
                        Text(name.prefix(1).uppercased()+name.dropFirst()).multilineTextAlignment(.leading)
                            .fixedSize(horizontal:false,vertical:true)
                        Spacer()
                        Image(systemName:"chevron.right").font(.footnote.bold())
                    }.padding(.horizontal,14).padding(.vertical,9).frame(minHeight:49)
                        .contentShape(Rectangle())
                }.buttonStyle(TempoPress()).accessibilityIdentifier("echo.pick."+String(index))
            }
        }.background(Color.tempoTint(0),in:RoundedRectangle(cornerRadius:18))
            .font(.body.weight(.semibold)).foregroundStyle(Color.tempoAccent)
    }

    private var words: some View {
        HStack(spacing:10) {
            Image(systemName:"pencil").foregroundStyle(Color.tempoAccent).accessibilityHidden(true)
            TextField("Word or item",text:Binding(get:{ session.label },set:{ session.editLabel($0) }))
                .font(.body.weight(.semibold)).focused($focus,equals:.label)
                .submitLabel(.done).onSubmit { focus = nil }
                .autocorrectionDisabled().textInputAutocapitalization(.never)
                .accessibilityLabel("Word or item").accessibilityIdentifier("echo.label")
            if focus == .label && !session.label.isEmpty {
                Button { session.editLabel(""); focus = .label } label: {
                    Image(systemName:"xmark.circle.fill").foregroundStyle(.secondary)
                        .frame(width:44,height:44).contentShape(Rectangle())
                }
                .accessibilityLabel("Clear word or item")
                .accessibilityIdentifier("echo.clearLabel")
            }
            if !session.subjects.isEmpty || !session.reading.lines.isEmpty {
                Menu {
                    if !session.subjects.isEmpty {
                        Section("Possible objects") {
                            ForEach(session.subjects,id:\.self) { name in
                                Button(name) { session.editLabel(name); focus = nil }
                            }
                        }
                    }
                    if !session.reading.lines.isEmpty {
                        Section("Text in photo") {
                            ForEach(session.reading.lines,id:\.text) { line in
                                Button(line.text) { session.editLabel(line.text,printed:true); focus = nil }
                            }
                        }
                    }
                } label: { Image(systemName:"text.viewfinder").frame(width:44,height:44) }
                .accessibilityLabel("Choose an object or text from photo").accessibilityIdentifier("echo.subjects")
            }
        }.padding(.horizontal,14).frame(minHeight:54)
            .background(Color.tempoSoft,in:RoundedRectangle(cornerRadius:17))
    }

    private func shortQuestion(_ title:String, _ question:String, _ id:String) -> some View {
        Button { send(question) } label: {
            HStack(spacing:6) {
                Text(title).font(.subheadline.weight(.semibold))
                Image(systemName:"arrow.up").font(.footnote.bold()).accessibilityHidden(true)
            }
            .foregroundStyle(Color.tempoAccent)
            .frame(maxWidth:.infinity,minHeight:48)
            .background(Color.tempoTint(0),in:RoundedRectangle(cornerRadius:16))
            .contentShape(Rectangle())
        }.buttonStyle(TempoPress()).accessibilityLabel(question).accessibilityIdentifier(id)
    }

    private func suggestions(_ action:EchoAction?) -> some View {
        VStack(spacing:0) {
            suggestion(session.nameQuestion,"echo.meaning")
            if let action {
                Divider().padding(.horizontal,15)
                suggestion(action.title,action.id)
            }
        }.background(Color.tempoTint(0),in:RoundedRectangle(cornerRadius:20))
    }

    private func suggestion(_ text:String, _ id:String) -> some View {
        Button {
            send(text)
        } label:{
            HStack(spacing:10) {
                Text(text).fixedSize(horizontal:false,vertical:true)
                Spacer()
                Image(systemName:"arrow.up").accessibilityHidden(true)
            }.font(.body.weight(.semibold)).foregroundStyle(Color.tempoAccent)
                .multilineTextAlignment(.leading).padding(.horizontal,16).padding(.vertical,10)
                .frame(minHeight:55).contentShape(Rectangle())
        }.buttonStyle(TempoPress()).accessibilityIdentifier(id)
    }

    private func presentCamera() {
        reader.stop()
        focus = nil
        session.openCamera()
    }

    private func send(_ text:String) {
        guard session.canSend, !submitting else { return }
        session.preserveSelection()
        reader.stop()
        let finish = {
            submitting = false
            guard session.canSend else { return }
            session.ask(text)
        }
        guard focus != nil else { finish(); return }
        // Retire the native keyboard's text owner before changing the view tree.
        // This also keeps the chat scroll update out of its focus transaction.
        submitting = true
        focus = nil
        UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder),to:nil,from:nil,for:nil)
        DispatchQueue.main.async(execute:finish)
    }

    private var composer: some View {
        @Bindable var state = session
        return VStack(spacing:0) {
        if session.thinking {
            HStack(spacing:10) {
                ProgressView()
                Text(session.askingOnline ? "Asking online…" : "Thinking on device…").font(.subheadline)
                Spacer()
                Button("Stop") { session.cancelAnswer() }.frame(minHeight:44).accessibilityIdentifier("echo.stop")
            }.padding(.horizontal,20)
        } else if session.online {
            Label(reachable == false ? "Can’t reach online AI. Sending will retry." :
                  reachable == true ? "Online AI" : "Checking connection…",systemImage:"network")
                .font(.footnote).foregroundStyle(Color.tempoDetail)
                .accessibilityIdentifier("echo.online")
        }
        HStack(alignment:.bottom,spacing:10) {
            Button(action:presentCamera) {
                Image(systemName:"camera").font(.title3)
                    .frame(width:46,height:46).foregroundStyle(Color.tempoInk)
                    .background(Color.tempoSoft,in:Circle())
            }.accessibilityIdentifier("echo.camera").accessibilityLabel("New photo")
            HStack(alignment:.bottom,spacing:3) {
                TextField("Ask " + app.buddy + "…",text:$state.question,axis:.vertical)
                    .focused($focus,equals:.question).lineLimit(1...3)
                    .padding(.leading,15).padding(.vertical,12)
                    .accessibilityIdentifier("echo.question")
                    .onChange(of:state.question) { _, value in
                        if value.count > 240 { state.question = String(value.prefix(240)) }
                    }
                Button { send(state.question) } label:{
                    Image(systemName:"arrow.up").font(.body.bold()).foregroundStyle(.white)
                        .frame(width:36,height:36)
                        .background(Color(red:0.20,green:0.32,blue:0.84),in:Circle())
                        .frame(width:46,height:46)
                }.accessibilityIdentifier("echo.send").accessibilityLabel("Send question")
                    .disabled(!state.canSend || !state.hasQuestion)
                    .opacity(state.canSend && state.hasQuestion ? 1 : 0.4)
            }.background(Color.tempoSoft,in:RoundedRectangle(cornerRadius:23))
        }.padding(.horizontal,16).padding(.vertical,9).background(Color.tempoPaper)
        }
    }

    private func play(_ phrase: EchoLine, at place: Playback) {
        app.stopAudio()
        if activeReading != place { reader.stop() }
        reader.toggle(phrase,slow:app.slow)
        reading = reader.speaking == nil ? nil : place
    }

    private func avatar(_ turn: EchoTurn, latest: Bool) -> String {
        guard exercise == nil, !crop, showing == nil else { return "archive" }
        if let playing = activeReading { return playing.turn == turn.id ? "chatTalk" : "archive" }
        return latest ? "chat" : "archive"
    }

    private func exchange(_ turn:EchoTurn) -> some View {
        let latest = session.turns.last?.id == turn.id && !session.editing && !session.preparing && !session.thinking
        return VStack(alignment:.leading,spacing:12) {
            VStack(alignment:.trailing,spacing:6) {
                if let photo = turn.photo {
                    Image(decorative:photo,scale:1).resizable().scaledToFit()
                        .frame(maxHeight:178).clipShape(RoundedRectangle(cornerRadius:18))
                }
                if !turn.subject.isEmpty { Text(turn.subject).font(.subheadline).foregroundStyle(Color.tempoDetail) }
                Text(turn.query).font(.body).foregroundStyle(.white)
                    .padding(.horizontal,16).padding(.vertical,12)
                    .background(Color(red:0.20,green:0.32,blue:0.84),in:RoundedRectangle(cornerRadius:20))
            }.frame(maxWidth:.infinity,alignment:.trailing).padding(.leading,22)
            HStack(alignment:turn.explanation.isEmpty ? .center : .top,spacing:8) {
                Pal(0,avatar(turn,latest:latest),34)
                    .accessibilityHidden(true)
                VStack(alignment:.leading,spacing:3) {
                    Text(app.buddy).font(.subheadline.weight(.medium)).foregroundStyle(Color.tempoDetail)
                    if !turn.explanation.isEmpty { Text(turn.explanation).fixedSize(horizontal:false,vertical:true) }
                }
            }
            if !turn.dialogue.isEmpty { exchangeCard(turn) }
            else if let phrase = turn.phrase { phraseCard(phrase,generated:turn.generated,online:turn.online,at:Playback(turn:turn.id,index:0)) }
            if latest, !turn.nextQuestion.isEmpty {
                suggestion(turn.nextQuestion,"echo.nextQuestion")
                    .background(Color.tempoTint(0),in:RoundedRectangle(cornerRadius:16))
            }
            if latest, let action = turn.action {
                Button {
                    reader.stop()
                    focus = nil
                    session.takeAction(turn)
                } label:{
                    HStack(spacing:8) {
                        Text(action.title).multilineTextAlignment(.leading).fixedSize(horizontal:false,vertical:true)
                        Spacer()
                        Image(systemName:"arrow.right").accessibilityHidden(true)
                    }.font(.body.weight(.semibold)).padding(.horizontal,16).padding(.vertical,11)
                        .frame(minHeight:51).background(Color.tempoTint(0),in:RoundedRectangle(cornerRadius:16))
                        .contentShape(Rectangle())
                }.buttonStyle(TempoPress()).foregroundStyle(Color.tempoAccent)
                    .accessibilityIdentifier("echo.next")
            }
            if latest, let lesson = session.exercise, turn.options.isEmpty {
                ViewThatFits(in:.horizontal) {
                    HStack(spacing:16) { practiceActions(turn,lesson) }.fixedSize(horizontal:true,vertical:false)
                    VStack(alignment:.leading,spacing:3) { practiceActions(turn,lesson) }
                }
            } else if latest && turn.follow != nil {
                followButton(turn)
            }
            if latest && !turn.options.isEmpty {
                Text("How would you reply?").font(.headline)
                VStack(spacing:0) {
                    ForEach(Array(turn.options.enumerated()),id:\.offset) { i, line in
                        if i > 0 { Divider().padding(.horizontal,15) }
                        Button {
                            focus = nil
                            reader.stop()
                            session.choose(line,from:turn)
                        } label: {
                            HStack {
                                Text(line.en).font(.body.weight(.semibold)).multilineTextAlignment(.leading)
                                Spacer()
                                Image(systemName:"arrow.right").accessibilityHidden(true)
                            }.padding(.horizontal,16).padding(.vertical,10)
                                .frame(minHeight:54).contentShape(Rectangle())
                        }.buttonStyle(TempoPress()).accessibilityIdentifier("echo.option." + String(i))
                    }
                }.background(Color.tempoTint(0),in:RoundedRectangle(cornerRadius:18))
                    .foregroundStyle(Color.tempoAccent)
            }
        }
    }

    @ViewBuilder private func practiceActions(_ turn:EchoTurn, _ lesson:EchoExercise) -> some View {
        if turn.follow != nil { followButton(turn) }
        Button {
            reader.stop()
            focus = nil
            exercise = lesson
        } label: {
            Label("Practise",systemImage:"waveform").font(.subheadline.weight(.semibold))
                .padding(.horizontal,15).frame(minHeight:44)
                .background(Color.tempoTint(0),in:Capsule()).contentShape(Capsule())
        }.buttonStyle(TempoPress()).foregroundStyle(Color.tempoAccent)
            .accessibilityLabel("Practise this situation").accessibilityIdentifier("echo.practice")
    }

    private func followButton(_ turn:EchoTurn) -> some View {
        Button {
            reader.stop()
            focus = nil
            session.follow(turn)
        } label: {
            HStack {
                Text("What might they ask?").multilineTextAlignment(.leading)
                Image(systemName:"arrow.right").accessibilityHidden(true)
            }.font(.body.weight(.semibold)).frame(minHeight:44).contentShape(Rectangle())
        }.buttonStyle(TempoPress()).foregroundStyle(Color.tempoAccent)
            .accessibilityIdentifier("echo.follow")
    }

    private func exchangeCard(_ turn:EchoTurn) -> some View {
        VStack(alignment:.leading,spacing:14) {
            ForEach(Array(turn.dialogue.enumerated()),id:\.offset) { index, line in
                if index > 0 { Divider() }
                let role = index == 0 ? "They might ask" : "You could say"
                let place = Playback(turn:turn.id,index:index)
                let playing = activeReading == place
                VStack(alignment:.leading,spacing:5) {
                    HStack(spacing:8) {
                        Text(role).font(.subheadline.weight(.medium)).foregroundStyle(Color.pen(1))
                        Spacer(minLength:0)
                        Button {
                            play(line,at:place)
                        } label:{
                            Image(systemName:playing ? "stop.fill" : "speaker.wave.2").frame(width:44,height:44)
                                .contentShape(Rectangle())
                        }.accessibilityLabel(playing ? "Stop" : "Listen to the " + (index==0 ? "question" : "reply"))
                         .accessibilityIdentifier("echo.line.\(index)")
                    }.padding(.vertical,-5)
                    Text(line.fr).font(.title3.bold()).environment(\.locale, Locale(identifier:"fr-FR"))
                        .textSelection(.enabled)
                    Text(line.en).foregroundStyle(Color.tempoDetail)
                }
                .fixedSize(horizontal:false,vertical:true)
            }
            if turn.generated {
                Text(turn.online ? "Online AI suggestion" : "On-device suggestion")
                    .font(.footnote).foregroundStyle(Color.tempoDetail)
            }
        }.padding(16).frame(maxWidth:.infinity,alignment:.leading)
        .background(Color.tempoSoft,in:RoundedRectangle(cornerRadius:20))
    }

    private func phraseCard(_ phrase:EchoLine,generated:Bool,online:Bool,at place:Playback) -> some View {
        let playing = activeReading == place
        let saved = app.photoLines.contains(phrase)
        return VStack(alignment:.leading,spacing:7) {
            Text(phrase.fr).font(.title3.bold())
                .environment(\.locale,Locale(identifier:"fr-FR")).textSelection(.enabled)
            Text(phrase.en).foregroundStyle(Color.tempoDetail)
            if generated {
                HStack(spacing:8) {
                    Button {
                        play(phrase,at:place)
                    } label: {
                        Label(playing ? "Stop" : "Listen",systemImage:playing ? "stop.fill":"speaker.wave.2")
                            .labelStyle(EchoActionLabel()).font(.subheadline.weight(.semibold))
                            .frame(minWidth:44,minHeight:44).contentShape(Rectangle())
                    }.accessibilityIdentifier("echo.listen")
                    Spacer(minLength:0)
                    Text(online ? "Online AI suggestion" : "On-device suggestion")
                        .font(.footnote).foregroundStyle(Color.tempoDetail)
                        .multilineTextAlignment(.trailing).fixedSize(horizontal:false,vertical:true)
                }
            } else {
                ViewThatFits(in:.horizontal) {
                    HStack(spacing:10) {
                        phraseActions(phrase,playing,saved,at:place)
                    }.fixedSize(horizontal:true,vertical:false)
                    VStack(alignment:.leading,spacing:0) {
                        phraseActions(phrase,playing,saved,at:place)
                    }
                }.font(.subheadline.weight(.semibold)).foregroundStyle(Color.tempoAccent)
                if saved {
                    if app.history {
                        Divider()
                        Toggle("Remember in Journey",isOn:Binding(
                            get:{ app.remembers(phrase) },set:{ app.remember(phrase,enabled:$0) }))
                            .font(.subheadline).tint(Color.tempoAccent).frame(minHeight:44)
                            .accessibilityHint("Add just this phrase to Photo discoveries.")
                            .accessibilityIdentifier("echo.remember")
                    } else {
                        Text("In Saved phrases").font(.footnote).foregroundStyle(Color.pen(2))
                    }
                }
            }
        }
        .frame(maxWidth:.infinity,alignment:.leading)
        .padding(.horizontal,16).padding(.top,15).padding(.bottom,9)
        .background(Color.tempoSoft,in:RoundedRectangle(cornerRadius:20))
        .sensoryFeedback(.selection,trigger:saved)
    }

    @ViewBuilder private func phraseActions(_ phrase:EchoLine, _ playing:Bool, _ saved:Bool,at place:Playback) -> some View {
        Button {
            play(phrase,at:place)
        } label:{ Label(playing ? "Stop" : "Listen",systemImage:playing ? "stop.fill" : "speaker.wave.2")
            .frame(minHeight:44).contentShape(Rectangle()) }.accessibilityIdentifier("echo.listen")
        Button {
            reader.stop()
            focus = nil
            showing = phrase
        } label:{ Label("Show",systemImage:"viewfinder").frame(minHeight:44).contentShape(Rectangle()) }
            .accessibilityIdentifier("echo.show")
        Button {
            app.togglePhotoLine(phrase)
        } label:{ Label(saved ? "Saved" : "Save",systemImage:saved ? "bookmark.fill" : "bookmark").frame(minHeight:44).contentShape(Rectangle()) }
            .accessibilityIdentifier("echo.save").accessibilityHint(saved ? "Remove from Saved phrases" : "Save the French and English only")
    }
}

private struct EchoActionLabel: LabelStyle {
    func makeBody(configuration:Configuration) -> some View {
        ViewThatFits(in:.horizontal) {
            HStack(spacing:6) { configuration.icon; configuration.title }.fixedSize()
            configuration.icon
        }
    }
}

private struct EchoDisplay: View {
    let line:EchoLine
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            GeometryReader { proxy in
                ScrollView {
                    Text(line.fr).font(.largeTitle.bold()).multilineTextAlignment(.center)
                        .environment(\.locale,Locale(identifier:"fr-FR"))
                        .padding(24).frame(maxWidth:.infinity,minHeight:proxy.size.height)
                        .textSelection(.enabled)
                }
            }
            .background(Color.tempoPaper)
            .toolbar { ToolbarItem(placement:.confirmationAction) { Button("Done"){ dismiss() } } }
        }
        .overlay { EchoPrivacy() }
    }
}

private struct EchoPrivacy:View {
    @Environment(\.scenePhase) private var phase
    var body:some View { if phase != .active { Color.tempoPaper.ignoresSafeArea() } }
}

private struct EchoCrop: View {
    let picture: CGImage
    let onSelect: (CGRect) -> Void
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityVoiceOverEnabled) private var voiceOver
    @State private var centre = CGPoint(x:0.5,y:0.5)
    @State private var scale: CGFloat = 0.68
    @State private var height: CGFloat = 0.4
    private var region: CGRect {
        CGRect(x:max(0,min(1-scale,centre.x-scale/2)),y:max(0,min(1-height,centre.y-height/2)),
               width:scale,height:height)
    }
    var body: some View {
        NavigationStack {
            GeometryReader { available in
                ScrollView {
                    VStack(spacing:16) {
                        Image(decorative:picture,scale:1).resizable().scaledToFit()
                            .overlay { GeometryReader { area in mask(area.size) } }
                            .frame(maxWidth:.infinity,maxHeight:max(180,available.size.height-220))
                            .accessibilityHidden(true)
                        DetailNote("Drag the frame over the words you want to read.")
                        VStack(spacing:6) {
                            control("Width","arrow.left.and.right",value:$scale,in:0.08...1)
                            control("Height","arrow.up.and.down",value:$height,in:0.08...1)
                            if voiceOver {
                                control("Horizontal position","arrow.right",value:$centre.x,in:0...1)
                                control("Vertical position","arrow.down",value:$centre.y,in:0...1)
                            }
                        }
                    }.padding(18)
                }
            }
            .navigationTitle("Crop photo").navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement:.cancellationAction) { Button("Cancel"){ dismiss() } }
                ToolbarItem(placement:.confirmationAction) {
                    Button("Crop") { onSelect(region); dismiss() }.accessibilityIdentifier("echo.applyCrop")
                }
            }
        }
        .overlay { EchoPrivacy() }
    }
    private func control(_ label:String,_ symbol:String,value:Binding<CGFloat>,in bounds:ClosedRange<CGFloat>) -> some View {
        HStack {
            Image(systemName:symbol).frame(width:24).accessibilityHidden(true)
            Slider(value:value,in:bounds).accessibilityLabel(label)
        }.frame(minHeight:44)
    }
    private func mask(_ size: CGSize) -> some View {
        let rect = region.applying(.init(scaleX:size.width,y:size.height))
        return ZStack {
            Path { path in
                path.addRect(CGRect(origin:.zero,size:size))
                path.addRect(rect)
            }.fill(Color.black.opacity(0.56),style:FillStyle(eoFill:true))
            Path { $0.addRect(rect) }.stroke(.white,lineWidth:2)
        }
        .contentShape(Rectangle())
        .highPriorityGesture(DragGesture(minimumDistance:0).onChanged { move in
            centre = CGPoint(x:move.location.x/max(1,size.width), y:move.location.y/max(1,size.height))
        })
    }
}

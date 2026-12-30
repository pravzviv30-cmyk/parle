import SwiftUI
import PhotosUI
import UniformTypeIdentifiers
import AVFoundation

/// The presenting conversation owns the unsent draft and dismisses this sheet.
struct EchoCamera: View {
    let onImage: (Data) -> Void
    let onManual: () -> Void
    let onCancel: () -> Void

    @StateObject private var camera = EchoCameraModel()
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.openURL) private var openURL

    var body: some View {
        GeometryReader { proxy in
            let wide = proxy.size.width > proxy.size.height && proxy.size.height < 500
            let layout = wide ? AnyLayout(HStackLayout(spacing: 0)) : AnyLayout(VStackLayout(spacing: 0))
            VStack(spacing: 0) {
                header
                layout {
                    viewfinder
                    controls(wide: wide)
                }
            }
            .tint(.white)
        }
        .background(Color(red: 0.098, green: 0.094, blue: 0.118).ignoresSafeArea())
        .foregroundStyle(.white)
        .presentationDragIndicator(.hidden)
        .accessibilityAction(.escape) { camera.exit(onCancel) }
        .photosPicker(isPresented: $camera.library, selection: $camera.item, matching: .images,
                      preferredItemEncoding: .current)
        .onAppear { camera.show(active: scenePhase == .active, onImage: onImage) }
        .onDisappear { camera.hide() }
        .onChange(of: scenePhase) { camera.changeActivity(scenePhase == .active) }
        .onChange(of: camera.library) { camera.refresh() }
        .onChange(of: camera.item) { camera.refresh() }
    }

    private var header: some View {
        HStack(spacing: 6) {
            Button { camera.exit(onCancel) } label: {
                Image(systemName: "xmark").font(.body.weight(.medium))
                    .frame(width: 44, height: 44).background(.white.opacity(0.12), in: Circle())
            }
            .accessibilityLabel("Cancel")
            .accessibilityIdentifier("echo.cancel")
            Text(typeSize.isAccessibilitySize ? "Camera" : "Ask about a photo")
                .font(.headline).multilineTextAlignment(.center).frame(maxWidth: .infinity)
                .accessibilityAddTraits(.isHeader)
            Color.clear.frame(width: 44, height: 1)
        }
        .padding(.horizontal, 12).padding(.vertical, 8)
    }

    private var viewfinder: some View {
        GeometryReader { frame in
            ZStack {
                Color.black
                #if !targetEnvironment(simulator)
                if let feed = camera.feed {
                    EchoPreview(feed: feed).id(ObjectIdentifier(feed))
                        .accessibilityHidden(true)
                }
                #endif
                if camera.state == .live || camera.state == .taking {
                    EchoGuide().stroke(.white, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                        .shadow(color: .black.opacity(0.55), radius: 2)
                        .frame(width: min(frame.size.width * 0.78, frame.size.height * 1.02),
                               height: min(frame.size.height * 0.52, frame.size.width * 0.57))
                        .accessibilityHidden(true)
                } else {
                    ScrollView {
                        status.padding(16)
                            .frame(maxWidth: .infinity, minHeight: frame.size.height)
                    }
                    .scrollBounceBehavior(.basedOnSize)
                    .background(Color.black)
                }
            }
        }
        .clipped()
    }

    private var status: some View {
        VStack(spacing: 12) {
            if camera.state == .preparing || camera.state == .loading {
                ProgressView().tint(.white).accessibilityHidden(true)
            } else if !typeSize.isAccessibilitySize {
                Image(systemName: "text.viewfinder")
                    .font(.system(size: 42, weight: .light)).accessibilityHidden(true)
            }
            Text(camera.state.message).font(.body.weight(.medium)).multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
            if camera.state == .denied, let url = URL(string: UIApplication.openSettingsURLString) {
                Button("Open Settings") { openURL(url) }
                    .frame(minHeight: 44).accessibilityIdentifier("echo.settings")
            }
            #if targetEnvironment(simulator)
            if camera.canChoose {
                Button("Try bakery photo") { camera.sample() }
                    .font(.subheadline.weight(.semibold)).padding(.horizontal, 18).frame(minHeight: 44)
                    .background(.white.opacity(0.16), in: Capsule())
                    .accessibilityIdentifier("echo.sample")
            }
            #else
            if camera.state.canRetry {
                Button("Try camera again") { camera.retry() }
                    .font(.headline).frame(minHeight: 44).accessibilityIdentifier("echo.retry")
            }
            #endif
        }
        .frame(maxWidth: 380)
    }

    private func controls(wide: Bool) -> some View {
        let layout = wide ? AnyLayout(VStackLayout(spacing: 4)) : AnyLayout(HStackLayout(spacing: 6))
        return VStack(spacing: 10) {
            layout {
                Button { camera.choosePhoto() } label: {
                    control("Photos", icon: "photo.on.rectangle", wide: wide)
                }
                .accessibilityLabel("Choose from Photos")
                .accessibilityIdentifier("echo.library")
                .disabled(!camera.canBrowse)

                Button { camera.take() } label: {
                    ZStack {
                        Circle().strokeBorder(lineWidth: 3)
                        if camera.state == .taking || camera.state == .loading {
                            ProgressView().tint(.white)
                        } else {
                            Circle().fill(.white).padding(6)
                        }
                    }
                    .frame(width: 74, height: 74)
                    .opacity(camera.state == .live || camera.state == .taking ? 1 : 0.32)
                    .contentShape(Circle())
                }
                .disabled(camera.state != .live)
                .accessibilityLabel("Take photo")
                .accessibilityHint("Centre what you want to name. You can check the subject before asking.")
                .accessibilityIdentifier("echo.shutter")

                Button { camera.exit(onManual) } label: {
                    control("Type instead", icon: "keyboard", wide: wide)
                }
                .accessibilityLabel("Type instead")
                .accessibilityIdentifier("echo.manual")
            }
            if !wide && !typeSize.isAccessibilitySize {
                Text("You can crop your photo before asking.")
                    .font(.footnote).foregroundStyle(.white.opacity(0.82))
                    .multilineTextAlignment(.center)
            }
        }
        .buttonStyle(.plain)
        .frame(width: wide ? 112 : nil)
        .padding(.vertical, wide ? 0 : 12)
    }

    private func control(_ name: String, icon: String, wide: Bool) -> some View {
        VStack(spacing: 6) {
            Image(systemName: icon).font(.title3)
            if !wide || !typeSize.isAccessibilitySize {
                Text(name).font(.caption.weight(.semibold)).multilineTextAlignment(.center)
                    .lineLimit(2).minimumScaleFactor(0.65)
            }
        }
        .frame(maxWidth: .infinity, minHeight: 44, maxHeight: wide ? .infinity : nil)
        .contentShape(Rectangle())
    }
}

private struct EchoGuide: Shape {
    func path(in rect: CGRect) -> Path {
        Path { path in
            let length = min(20, min(rect.width, rect.height) / 5)
            for x in [rect.minX, rect.maxX] {
                for y in [rect.minY, rect.maxY] {
                    path.move(to: CGPoint(x: x + (x == rect.minX ? length : -length), y: y))
                    path.addLine(to: CGPoint(x: x, y: y))
                    path.addLine(to: CGPoint(x: x, y: y + (y == rect.minY ? length : -length)))
                }
            }
        }
    }
}

private enum EchoCameraState {
    case preparing, live, taking, loading, denied, restricted, unavailable
    case interrupted, failed, tooLarge, unreadable, closed

    var canRetry: Bool {
        self == .failed || self == .interrupted || self == .tooLarge || self == .unreadable || self == .unavailable
    }

    var message: String {
        switch self {
        case .preparing: return "Opening camera…"
        case .loading: return "Opening photo…"
        case .denied: return "Camera access is off. Allow it in Settings, choose a photo or type instead."
        case .restricted: return "Camera access is restricted. Choose a photo or type instead."
        case .unavailable:
            #if targetEnvironment(simulator)
            return "The simulator has no camera."
            #else
            return "No camera available. Choose a photo or type instead."
            #endif
        case .interrupted: return "The camera is paused. It will resume when available."
        case .failed: return "The camera stopped. Try again or choose a photo."
        case .tooLarge: return "This photo is too large. Choose a smaller image or type instead."
        case .unreadable: return "Couldn’t open that photo. Choose another or type instead."
        case .live, .taking, .closed: return ""
        }
    }
}

/// Read the provider's file inside its lifetime. No full-resolution bitmap,
/// temporary copy in the app, or write to the user's library is needed.
private enum EchoPhotoFile: Transferable {
    case bytes(Data), tooLarge
    static let limit = 32 * 1024 * 1024

    static var transferRepresentation: some TransferRepresentation {
        FileRepresentation(importedContentType: .image, shouldAttemptToOpenInPlace: true) { source in
            try read(source.file)
        }
    }

    static func read(_ url: URL) throws -> Self {
        try Task.checkCancellation()
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        let file = try FileHandle(forReadingFrom: url)
        defer { try? file.close() }
        let size = try file.seekToEnd()
        guard size <= limit else { return .tooLarge }
        try file.seek(toOffset: 0)
        guard let data = try file.read(upToCount: Int(size)), !data.isEmpty, data.count == size else {
            throw CocoaError(.fileReadCorruptFile)
        }
        return .bytes(data)
    }
}

@MainActor
private final class EchoCameraModel: ObservableObject {
    @Published private(set) var state: EchoCameraState = .preparing
    @Published var library = false
    @Published var item: PhotosPickerItem?
    private var deliver: ((Data) -> Void)?
    private var active = false
    private var ticket = UUID()
    private var transfer: Task<Void, Never>?
    #if !targetEnvironment(simulator)
    @Published private(set) var feed: EchoFeed?
    private var asking = false
    private var recovered = false
    private var shot: UUID?
    #endif

    var canBrowse: Bool {
        active && deliver != nil && !library && state != .taking && state != .closed
    }
    var canChoose: Bool { canBrowse && state != .loading }

    func show(active: Bool, onImage: @escaping (Data) -> Void) {
        guard state != .closed else { return }
        deliver = onImage
        changeActivity(active)
    }

    func hide() {
        deliver = nil
        if state != .closed { stop() }
    }

    func changeActivity(_ value: Bool) {
        active = value
        refresh()
    }

    func exit(_ action: () -> Void) {
        guard state != .closed, deliver != nil else { return }
        stop(.closed)
        deliver = nil
        action()
    }

    private func stop(_ next: EchoCameraState = .preparing) {
        ticket = UUID()
        transfer?.cancel()
        transfer = nil
        #if !targetEnvironment(simulator)
        shot = nil
        feed?.stop()
        feed = nil
        #endif
        state = next
    }

    func choosePhoto() {
        guard canBrowse else { return }
        stop()
        library = true
    }

    // Presenting the picker can temporarily hide the sheet. Consume its selection
    // once, after both presentations and the scene are in the right state.
    func refresh() {
        guard state != .closed, deliver != nil else { return }
        guard active, !library else { stop(); return }
        if let item {
            self.item = nil
            read { try await item.loadTransferable(type: EchoPhotoFile.self) }
            return
        }
        guard state == .preparing else { return }
        #if targetEnvironment(simulator)
        state = .unavailable
        #else
        guard feed == nil, !asking else { return }
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized:
            let id = ticket
            feed = EchoFeed { [weak self] event in
                guard let self, self.ticket == id else { return }
                self.handle(event)
            }
        case .notDetermined:
            asking = true
            AVCaptureDevice.requestAccess(for: .video) { [weak self] _ in
                DispatchQueue.main.async { [weak self] in
                    self?.asking = false
                    self?.refresh()
                }
            }
        case .denied: state = .denied
        case .restricted: state = .restricted
        @unknown default: state = .unavailable
        }
        #endif
    }

    private func read(_ load: @escaping @Sendable () async throws -> EchoPhotoFile?) {
        stop(.loading)
        let id = ticket
        transfer = Task.detached(priority: .userInitiated) { [weak self] in
            guard !Task.isCancelled else { return }
            let photo = try? await load()
            guard !Task.isCancelled else { return }
            await self?.finish(photo, id: id)
        }
    }

    private func finish(_ photo: EchoPhotoFile?, id: UUID) {
        guard ticket == id, active, !library, let deliver else { return }
        transfer = nil
        switch photo {
        case .bytes(let data) where !data.isEmpty && data.count <= EchoPhotoFile.limit:
            exit { deliver(data) }
        case .tooLarge: stop(.tooLarge)
        default: stop(.unreadable)
        }
    }

    func take() {
        #if !targetEnvironment(simulator)
        guard state == .live, canChoose, let feed else { return }
        let id = UUID()
        shot = id
        state = .taking
        feed.take(id)
        #endif
    }

    #if targetEnvironment(simulator)
    func sample() {
        guard canChoose else { return }
        read {
            guard let url = Bundle.main.url(forResource: "EchoSample", withExtension: "jpg") else { return nil }
            return try EchoPhotoFile.read(url)
        }
    }
    #else
    func retry() {
        guard state.canRetry, canChoose else { return }
        recovered = false
        stop()
        refresh()
    }

    private func handle(_ event: EchoFeed.Event) {
        switch event {
        case .live:
            if state != .taking { state = .live }
        case .interrupted:
            shot = nil
            state = .interrupted
        case .unavailable: stop(.unavailable)
        case .reset where !recovered:
            recovered = true
            stop()
            refresh()
        case .reset, .failed: stop(.failed)
        case .photo(let id, let bytes):
            guard state == .taking, shot == id else { return }
            finish(bytes.count > EchoPhotoFile.limit ? .tooLarge : .bytes(bytes), id: ticket)
        }
    }
    #endif
}

#if !targetEnvironment(simulator)
private struct EchoPreview: UIViewRepresentable {
    let feed: EchoFeed

    func makeUIView(context: Context) -> EchoVideoView {
        let view = EchoVideoView()
        feed.connect(view)
        return view
    }
    func updateUIView(_ view: EchoVideoView, context: Context) {}
}

/// Preview follows the interface. The photo's EXIF orientation follows gravity,
/// which can differ when rotation lock is on or a window changes size.
private final class EchoVideoView: UIView {
    override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }
    var preview: AVCaptureVideoPreviewLayer { layer as! AVCaptureVideoPreviewLayer }
    private var rotation: AVCaptureDevice.RotationCoordinator?
    private var observation: NSKeyValueObservation?
    var captureAngle: CGFloat { rotation?.videoRotationAngleForHorizonLevelCapture ?? 90 }

    func follow(_ device: AVCaptureDevice) {
        let coordinator = AVCaptureDevice.RotationCoordinator(device: device, previewLayer: preview)
        rotation = coordinator
        observation = coordinator.observe(\.videoRotationAngleForHorizonLevelPreview, options: [.new]) { [weak self] _, _ in
            DispatchQueue.main.async { [weak self] in self?.orient() }
        }
        orient()
    }

    private func orient() {
        guard let angle = rotation?.videoRotationAngleForHorizonLevelPreview,
              let connection = preview.connection, connection.videoRotationAngle != angle,
              connection.isVideoRotationAngleSupported(angle) else { return }
        connection.videoRotationAngle = angle
    }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        if window != nil { orient() }
    }

    func stopFollowing() {
        observation?.invalidate()
        observation = nil
        rotation = nil
    }
}

/// One delegate per shutter press. AVFoundation serialises these callbacks.
/// Extract bytes there so the photo object never crosses queues. The reply
/// holds only a weak reference to its feed during cancellation or interruption.
private final class EchoExposure: NSObject, AVCapturePhotoCaptureDelegate {
    let id: UUID
    private let reply: @Sendable (Data?) -> Void
    private var bytes: Data?

    init(_ id: UUID, reply: @escaping @Sendable (Data?) -> Void) {
        self.id = id
        self.reply = reply
    }

    func photoOutput(_ output: AVCapturePhotoOutput, didFinishProcessingPhoto photo: AVCapturePhoto,
                     error: Error?) {
        if error == nil { bytes = photo.fileDataRepresentation() }
    }

    func photoOutput(_ output: AVCapturePhotoOutput, didFinishCaptureFor resolvedSettings: AVCaptureResolvedPhotoSettings,
                     error: Error?) {
        reply(error == nil ? bytes : nil)
        bytes = nil
    }
}

/// The preview and its rotation coordinator live on MainActor. Session configuration,
/// start, capture, interruption recovery and teardown share one serial queue,
/// including across immediate retakes with a fresh feed.
private final class EchoFeed: NSObject, @unchecked Sendable {
    enum Event: Sendable {
        case live, interrupted, unavailable, failed, reset, photo(UUID, Data)
    }
    private static let queue = DispatchQueue(label: "luvani.echo.capture", qos: .userInitiated,
                                              autoreleaseFrequency: .workItem)
    private let session = AVCaptureSession()
    private let output = AVCapturePhotoOutput()
    private let receive: @MainActor @Sendable (Event) -> Void
    @MainActor private weak var surface: EchoVideoView?
    private enum Stage { case fresh, preparing, configured, closed }
    @MainActor private var stage: Stage = .fresh
    private var stopped = false
    private var capture: EchoExposure?

    init(receive: @escaping @MainActor @Sendable (Event) -> Void) {
        self.receive = receive
    }

    private func send(_ event: Event) {
        DispatchQueue.main.async { [receive] in receive(event) }
    }

    @MainActor func connect(_ view: EchoVideoView) {
        guard stage != .closed else { return }
        surface?.stopFollowing()
        surface?.preview.session = nil
        surface = view
        view.preview.videoGravity = .resizeAspect
        if stage == .configured { attach(); return }
        guard stage == .fresh else { return }
        stage = .preparing
        Self.queue.async { [weak self] in self?.prepare() }
    }

    // Connect the layer only after commitConfiguration and before startRunning.
    // A new SwiftUI view can reuse the prepared session without adding inputs twice.
    @MainActor private func attach() {
        guard stage != .closed else { return }
        stage = .configured
        guard let surface else { return }
        guard let input = session.inputs.first as? AVCaptureDeviceInput else { send(.failed); return }
        surface.preview.session = session
        surface.follow(input.device)
        Self.queue.async { [weak self] in self?.run() }
    }

    private func prepare() {
        guard !stopped else { return }
        guard let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back) else {
            send(.unavailable)
            return
        }
        guard let input = try? AVCaptureDeviceInput(device: device), configure(input) else {
            send(.failed)
            return
        }
        for name in [AVCaptureSession.wasInterruptedNotification, AVCaptureSession.interruptionEndedNotification,
                     AVCaptureSession.runtimeErrorNotification, AVCaptureSession.didStopRunningNotification] {
            NotificationCenter.default.addObserver(self, selector: #selector(sessionChanged(_:)),
                                                   name: name, object: session)
        }
        DispatchQueue.main.async { [weak self] in self?.attach() }
    }

    private func configure(_ input: AVCaptureDeviceInput) -> Bool {
        session.beginConfiguration()
        defer { session.commitConfiguration() }
        session.automaticallyConfiguresApplicationAudioSession = false
        guard session.canAddInput(input) else { return false }
        session.addInput(input)
        if session.canSetSessionPreset(.photo) { session.sessionPreset = .photo }
        guard session.canAddOutput(output) else { return false }
        session.addOutput(output)
        if output.isZeroShutterLagEnabled { output.isZeroShutterLagEnabled = false }
        return true
    }

    private func run() {
        guard !stopped else { return }
        if !session.isRunning && !session.isInterrupted { session.startRunning() }
        if session.isInterrupted { interrupt() }
        else { send(session.isRunning ? .live : .failed) }
    }

    private func interrupt() {
        capture = nil
        send(.interrupted)
    }

    @objc private func sessionChanged(_ note: Notification) {
        let name = note.name
        let reset = (note.userInfo?[AVCaptureSessionErrorKey] as? AVError)?.code == .mediaServicesWereReset
        Self.queue.async { [weak self] in
            guard let self, !self.stopped else { return }
            switch name {
            case AVCaptureSession.wasInterruptedNotification: self.interrupt()
            case AVCaptureSession.interruptionEndedNotification: self.run()
            case AVCaptureSession.runtimeErrorNotification: self.send(reset ? .reset : .failed)
            case AVCaptureSession.didStopRunningNotification:
                if self.session.isInterrupted { self.interrupt() }
                else if !self.session.isRunning { self.send(.reset) }
            default: break
            }
        }
    }

    @MainActor func stop() {
        let view = surface
        view?.stopFollowing()
        surface = nil
        stage = .closed
        // Keep the feed alive only until teardown has finished, even if the
        // presenting sheet has already released it.
        Self.queue.async { [self] in
            stopped = true
            capture = nil
            NotificationCenter.default.removeObserver(self)
            session.stopRunning()
            DispatchQueue.main.async { view?.preview.session = nil }
        }
    }

    @MainActor func take(_ shot: UUID) {
        guard let surface else { send(.failed); return }
        let angle = surface.captureAngle
        Self.queue.async { [weak self] in
            guard let self, !self.stopped else { return }
            if self.session.isInterrupted { self.interrupt(); return }
            guard self.session.isRunning, let connection = self.output.connection(with: .video),
                  connection.isActive else { self.send(.failed); return }
            if connection.isVideoRotationAngleSupported(angle) { connection.videoRotationAngle = angle }
            let delegate = EchoExposure(shot) { [weak self] data in
                Self.queue.async { [weak self] in self?.complete(shot, data: data) }
            }
            self.capture = delegate
            self.output.capturePhoto(with: AVCapturePhotoSettings(), delegate: delegate)
            Self.queue.asyncAfter(deadline: .now() + 10) { [weak self] in
                self?.complete(shot, data: nil)
            }
        }
    }

    private func complete(_ shot: UUID, data: Data?) {
        guard capture?.id == shot else { return }
        capture = nil
        guard let data, !data.isEmpty else { send(.failed); return }
        send(.photo(shot, data))
    }
}
#endif

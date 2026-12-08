import SwiftUI
import WidgetKit

@available(iOS 17.0, *)
public struct JuvaruQuickCaptureEntry: TimelineEntry {
  public let date: Date
  public let unreviewedCount: Int
}

@available(iOS 17.0, *)
public struct JuvaruQuickCaptureProvider: TimelineProvider {
  public func placeholder(in context: Context) -> JuvaruQuickCaptureEntry {
    JuvaruQuickCaptureEntry(date: Date(), unreviewedCount: 0)
  }

  public func getSnapshot(in context: Context, completion: @escaping (JuvaruQuickCaptureEntry) -> Void) {
    let count = JuvaruCaptureStore().listAll().filter { $0.decision == .UNREVIEWED }.count
    completion(JuvaruQuickCaptureEntry(date: Date(), unreviewedCount: count))
  }

  public func getTimeline(in context: Context, completion: @escaping (Timeline<JuvaruQuickCaptureEntry>) -> Void) {
    let count = JuvaruCaptureStore().listAll().filter { $0.decision == .UNREVIEWED }.count
    let entry = JuvaruQuickCaptureEntry(date: Date(), unreviewedCount: count)
    completion(Timeline(entries: [entry], policy: .after(Date().addingTimeInterval(15 * 60))))
  }
}

@available(iOS 17.0, *)
public struct JuvaruLockScreenWidget: Widget {
  public let kind = "JuvaruLockScreenCaptureWidget"

  public init() {}

  public var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: JuvaruQuickCaptureProvider()) { entry in
      Link(destination: URL(string: "juvaru://capture?source=lockscreen_widget")!) {
        VStack(alignment: .leading, spacing: 2) {
          Label("Juvaru", systemImage: "plus.circle.fill")
            .font(.caption.bold())
          Text(entry.unreviewedCount > 0 ? "\(entry.unreviewedCount) pending" : "Quick capture")
            .font(.caption2)
        }
      }
      .containerBackground(.fill.tertiary, for: .widget)
    }
    .configurationDisplayName("Juvaru Quick Capture")
    .description("Jump straight to payment capture or Pending Inbox from your Lock Screen.")
    .supportedFamilies([.accessoryCircular, .accessoryRectangular])
  }
}

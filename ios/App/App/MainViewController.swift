import UIKit
import Capacitor

// No Capacitor 6+ os plugins locais têm de ser registados explicitamente —
// o macro ObjC CAP_PLUGIN deixou de os carregar sozinho. Sem isto, o
// WidgetBridge, o ICloudKV e o RequestReview nunca apareciam em
// Capacitor.Plugins.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(WidgetBridgePlugin())
        bridge?.registerPluginInstance(ICloudKVPlugin())
        bridge?.registerPluginInstance(RequestReviewPlugin())
    }
}

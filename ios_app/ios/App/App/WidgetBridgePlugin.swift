import Foundation
import Capacitor
import WidgetKit

@objc(WidgetBridgePlugin)
public class WidgetBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WidgetBridgePlugin"
    public let jsName = "WidgetBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "updateWidget", returnType: CAPPluginReturnPromise)
    ]

    @objc func updateWidget(_ call: CAPPluginCall) {
        let income = call.getDouble("income") ?? 0
        let fixedExpenses = call.getDouble("fixedExpenses") ?? 0
        let variableExpenses = call.getDouble("variableExpenses") ?? 0
        let balance = call.getDouble("balance") ?? 0
        let pending = call.getDouble("pending") ?? 0
        let paid = call.getDouble("paid") ?? 0
        let month = call.getString("month") ?? "--"
        let year = call.getInt("year") ?? Calendar.current.component(.year, from: Date())
        let currency = call.getString("currency") ?? "€"

        let data = FinancialData(
            income: income,
            fixedExpenses: fixedExpenses,
            variableExpenses: variableExpenses,
            balance: balance,
            pending: pending,
            paid: paid,
            month: month,
            year: year,
            currency: currency,
            lastUpdate: Date()
        )

        data.save()

        if #available(iOS 14.0, *) {
            WidgetCenter.shared.reloadAllTimelines()
        }

        call.resolve(["success": true])
    }
}

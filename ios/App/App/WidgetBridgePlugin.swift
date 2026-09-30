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
        let goalName = call.getString("goalName")
        let goalIcon = call.getString("goalIcon")
        let goalCurrent = call.getDouble("goalCurrent")
        let goalTarget = call.getDouble("goalTarget")
        let healthScore = call.getInt("healthScore")
        var trend: [Double]? = nil
        if let arr = call.getArray("trend") as? [Double] {
            trend = arr
        }
        let creditPurchases = call.getDouble("creditPurchases")
        // As etiquetas chegam como um objeto solto do JS; sem isto o widget
        // ficava preso ao portugues enquanto a app fala tres linguas.
        var labels: WidgetLabels? = nil
        if let l = call.getObject("labels") {
            labels = WidgetLabels(
                surplus: l["surplus"] as? String,
                deficit: l["deficit"] as? String,
                income: l["income"] as? String,
                fixed: l["fixed"] as? String,
                variable: l["variable"] as? String,
                pending: l["pending"] as? String,
                card: l["card"] as? String,
                spent: l["spent"] as? String
            )
        }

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
            lastUpdate: Date(),
            goalName: goalName,
            goalIcon: goalIcon,
            goalCurrent: goalCurrent,
            goalTarget: goalTarget,
            healthScore: healthScore,
            trend: trend,
            creditPurchases: creditPurchases,
            labels: labels
        )

        data.save()

        if #available(iOS 14.0, *) {
            WidgetCenter.shared.reloadAllTimelines()
        }

        call.resolve(["success": true])
    }
}

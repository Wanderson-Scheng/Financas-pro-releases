import Foundation

struct FinancialData: Codable {
    let income: Double
    let fixedExpenses: Double
    let variableExpenses: Double
    let balance: Double
    let pending: Double
    let paid: Double
    let month: String
    let year: Int
    let currency: String
    let lastUpdate: Date

    var totalExpenses: Double { fixedExpenses + variableExpenses }

    static let appGroupID = "group.com.companyscheng.guiafin"
    static let dataKey = "guiafin_widget_data"

    static func load() -> FinancialData? {
        guard let defaults = UserDefaults(suiteName: appGroupID),
              let data = defaults.data(forKey: dataKey) else { return nil }
        return try? JSONDecoder().decode(FinancialData.self, from: data)
    }

    func save() {
        guard let defaults = UserDefaults(suiteName: Self.appGroupID),
              let encoded = try? JSONEncoder().encode(self) else { return }
        defaults.set(encoded, forKey: Self.dataKey)
    }

    static var placeholder: FinancialData {
        FinancialData(
            income: 0,
            fixedExpenses: 0,
            variableExpenses: 0,
            balance: 0,
            pending: 0,
            paid: 0,
            month: "--",
            year: 2026,
            currency: "€",
            lastUpdate: Date()
        )
    }
}

import Foundation

/// Etiquetas enviadas pela app, para o widget seguir o idioma escolhido.
/// Antes estavam escritas a mao em portugues dentro das vistas.
struct WidgetLabels: Codable {
    let surplus: String?
    let deficit: String?
    let income: String?
    let fixed: String?
    let variable: String?
    let pending: String?
    let card: String?
    let spent: String?
}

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
    let goalName: String?
    let goalIcon: String?
    let goalCurrent: Double?
    let goalTarget: Double?
    let healthScore: Int?
    let trend: [Double]?
    /// Compras no cartao do mes. NAO entram na despesa (so a fatura conta),
    /// por isso viajam a parte para poderem ser mostradas sem falsear a sobra.
    let creditPurchases: Double?
    let labels: WidgetLabels?

    var totalExpenses: Double { fixedExpenses + variableExpenses }

    var spentPercent: Double {
        guard income > 0 else { return 0 }
        return min(totalExpenses / income, 1.0)
    }

    var goalPercent: Double {
        guard let target = goalTarget, target > 0, let current = goalCurrent else { return 0 }
        return min(current / target, 1.0)
    }

    // Acessos seguros as etiquetas, com recurso em portugues.
    var lSurplus: String { labels?.surplus ?? "Sobra" }
    var lDeficit: String { labels?.deficit ?? "Défice" }
    var lIncome: String { labels?.income ?? "Receitas" }
    var lFixed: String { labels?.fixed ?? "Fixos" }
    var lVariable: String { labels?.variable ?? "Variáveis" }
    var lPending: String { labels?.pending ?? "Pendente" }
    var lCard: String { labels?.card ?? "Cartão" }
    var lSpent: String { labels?.spent ?? "Gasto" }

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

    static let currencyFormatter: NumberFormatter = {
        let fmt = NumberFormatter()
        fmt.numberStyle = .currency
        fmt.maximumFractionDigits = 0
        return fmt
    }()

    func formatCurrency(_ value: Double) -> String {
        let fmt = Self.currencyFormatter
        fmt.currencySymbol = currency
        return fmt.string(from: NSNumber(value: value)) ?? "\(currency)0"
    }

    static var placeholder: FinancialData {
        FinancialData(
            income: 0, fixedExpenses: 0, variableExpenses: 0,
            balance: 0, pending: 0, paid: 0,
            month: "--", year: Calendar.current.component(.year, from: Date()),
            currency: "€", lastUpdate: Date(),
            goalName: nil, goalIcon: nil, goalCurrent: nil, goalTarget: nil,
            healthScore: nil, trend: nil, creditPurchases: nil, labels: nil
        )
    }
}

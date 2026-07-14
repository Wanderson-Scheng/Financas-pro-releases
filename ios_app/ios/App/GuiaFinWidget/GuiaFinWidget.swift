import WidgetKit
import SwiftUI

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> FinEntry {
        FinEntry(date: Date(), data: .placeholder)
    }

    func getSnapshot(in context: Context, completion: @escaping (FinEntry) -> Void) {
        let data = FinancialData.load() ?? .placeholder
        completion(FinEntry(date: Date(), data: data))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<FinEntry>) -> Void) {
        let data = FinancialData.load() ?? .placeholder
        let entry = FinEntry(date: Date(), data: data)
        let next = Calendar.current.date(byAdding: .minute, value: 30, to: Date())!
        completion(Timeline(entries: [entry], policy: .after(next)))
    }
}

struct FinEntry: TimelineEntry {
    let date: Date
    let data: FinancialData
}

// MARK: - Small Widget
struct SmallWidgetView: View {
    let data: FinancialData

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Image(systemName: "banknote")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundColor(.green)
                Text("GuiaFin")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundColor(.primary)
            }

            Spacer()

            Text(data.month)
                .font(.system(size: 11))
                .foregroundColor(.secondary)

            Text(formatCurrency(data.balance))
                .font(.system(size: 22, weight: .bold, design: .rounded))
                .foregroundColor(data.balance >= 0 ? .green : .red)
                .minimumScaleFactor(0.6)
                .lineLimit(1)

            Text(data.balance >= 0 ? "Sobra" : "Défice")
                .font(.system(size: 10))
                .foregroundColor(.secondary)
        }
        .padding(14)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    func formatCurrency(_ value: Double) -> String {
        let fmt = NumberFormatter()
        fmt.numberStyle = .currency
        fmt.currencySymbol = data.currency
        fmt.maximumFractionDigits = 0
        return fmt.string(from: NSNumber(value: value)) ?? "\(data.currency)0"
    }
}

// MARK: - Medium Widget
struct MediumWidgetView: View {
    let data: FinancialData

    var body: some View {
        HStack(spacing: 0) {
            // Left side - balance
            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 4) {
                    Image(systemName: "banknote")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundColor(.green)
                    Text("GuiaFin")
                        .font(.system(size: 12, weight: .bold))
                }

                Spacer()

                Text(data.month)
                    .font(.system(size: 10))
                    .foregroundColor(.secondary)

                Text(formatCurrency(data.balance))
                    .font(.system(size: 24, weight: .bold, design: .rounded))
                    .foregroundColor(data.balance >= 0 ? .green : .red)
                    .minimumScaleFactor(0.5)
                    .lineLimit(1)

                Text(data.balance >= 0 ? "Sobra" : "Défice")
                    .font(.system(size: 10))
                    .foregroundColor(.secondary)
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)

            // Right side - breakdown
            VStack(alignment: .leading, spacing: 8) {
                StatRow(icon: "arrow.down.circle.fill", color: .green,
                        label: "Receita", value: formatCurrency(data.income))
                StatRow(icon: "lock.fill", color: .orange,
                        label: "Fixos", value: formatCurrency(data.fixedExpenses))
                StatRow(icon: "cart.fill", color: .red,
                        label: "Variáveis", value: formatCurrency(data.variableExpenses))
                StatRow(icon: "clock.fill", color: .yellow,
                        label: "Pendente", value: formatCurrency(data.pending))
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    func formatCurrency(_ value: Double) -> String {
        let fmt = NumberFormatter()
        fmt.numberStyle = .currency
        fmt.currencySymbol = data.currency
        fmt.maximumFractionDigits = 0
        return fmt.string(from: NSNumber(value: value)) ?? "\(data.currency)0"
    }
}

struct StatRow: View {
    let icon: String
    let color: Color
    let label: String
    let value: String

    var body: some View {
        HStack(spacing: 6) {
            Image(systemName: icon)
                .font(.system(size: 10))
                .foregroundColor(color)
            VStack(alignment: .leading, spacing: 0) {
                Text(label)
                    .font(.system(size: 9))
                    .foregroundColor(.secondary)
                Text(value)
                    .font(.system(size: 12, weight: .semibold, design: .rounded))
                    .foregroundColor(.primary)
                    .minimumScaleFactor(0.6)
                    .lineLimit(1)
            }
        }
    }
}

// MARK: - Widget Definition
@main
struct GuiaFinWidget: Widget {
    let kind = "GuiaFinWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            if #available(iOS 17.0, *) {
                WidgetContent(entry: entry)
                    .containerBackground(.fill.tertiary, for: .widget)
            } else {
                WidgetContent(entry: entry)
                    .padding()
                    .background()
            }
        }
        .configurationDisplayName("GuiaFin")
        .description("Resumo financeiro do mês")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct WidgetContent: View {
    let entry: FinEntry

    @Environment(\.widgetFamily) var family

    var body: some View {
        switch family {
        case .systemSmall:
            SmallWidgetView(data: entry.data)
        case .systemMedium:
            MediumWidgetView(data: entry.data)
        default:
            SmallWidgetView(data: entry.data)
        }
    }
}

#Preview(as: .systemSmall) {
    GuiaFinWidget()
} timeline: {
    FinEntry(date: Date(), data: FinancialData(
        income: 3210.93, fixedExpenses: 1686.57, variableExpenses: 1867.88,
        balance: 756.48, pending: 826.98, paid: 2727.47,
        month: "Julho 2026", year: 2026, currency: "€", lastUpdate: Date()
    ))
}

#Preview(as: .systemMedium) {
    GuiaFinWidget()
} timeline: {
    FinEntry(date: Date(), data: FinancialData(
        income: 3210.93, fixedExpenses: 1686.57, variableExpenses: 1867.88,
        balance: 756.48, pending: 826.98, paid: 2727.47,
        month: "Julho 2026", year: 2026, currency: "€", lastUpdate: Date()
    ))
}

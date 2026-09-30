import WidgetKit
import SwiftUI

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> FinEntry {
        FinEntry(date: Date(), data: .placeholder)
    }

    func getSnapshot(in context: Context, completion: @escaping (FinEntry) -> Void) {
        completion(FinEntry(date: Date(), data: FinancialData.load() ?? .placeholder))
    }

    private static let refreshIntervalMinutes = 30

    func getTimeline(in context: Context, completion: @escaping (Timeline<FinEntry>) -> Void) {
        let entry = FinEntry(date: Date(), data: FinancialData.load() ?? .placeholder)
        let next = Calendar.current.date(byAdding: .minute, value: Self.refreshIntervalMinutes, to: Date()) ?? Date()
        completion(Timeline(entries: [entry], policy: .after(next)))
    }
}

struct FinEntry: TimelineEntry {
    let date: Date
    let data: FinancialData
}

// O alvo do projeto e o iOS 15, e .widgetAccentable() so existe a partir do 16.
// Aplicado a seco rebentava a compilacao; assim degrada em silencio nos mais
// antigos (que tambem nao tem o modo tingido onde este modificador serve).
extension View {
    @ViewBuilder func acentuavel() -> some View {
        if #available(iOS 16.0, *) { self.widgetAccentable() } else { self }
    }
}

// MARK: - Paleta
private let brandBlue = Color(red: 37/255, green: 99/255, blue: 235/255)
private let goodGreen = Color(red: 22/255, green: 163/255, blue: 74/255)
private let warnAmber = Color(red: 217/255, green: 119/255, blue: 6/255)
private let badRed    = Color(red: 220/255, green: 38/255, blue: 38/255)

/// Cor do resultado do mes: e o unico sinal que interessa ao olhar de relance.
private func balanceColor(_ v: Double) -> Color { v < 0 ? badRed : goodGreen }

/// Cor do esforco: quanto do que entrou ja saiu.
private func effortColor(_ pct: Double) -> Color {
    pct >= 1 ? badRed : (pct > 0.85 ? warnAmber : goodGreen)
}

// MARK: - Sparkline
/// O historico de 12 meses ja era enviado pela app e nunca chegava a ser usado.
/// Da contexto ao numero grande sem ocupar espaco de leitura.
struct Sparkline: View {
    let values: [Double]
    let color: Color

    var body: some View {
        GeometryReader { geo in
            let pts = values.filter { $0.isFinite }
            if pts.count > 1 {
                let lo = pts.min() ?? 0
                let hi = pts.max() ?? 1
                let span = max(hi - lo, 0.0001)
                let stepX = geo.size.width / CGFloat(pts.count - 1)
                let y: (Double) -> CGFloat = { v in
                    geo.size.height * (1 - CGFloat((v - lo) / span))
                }
                Path { p in
                    p.move(to: CGPoint(x: 0, y: y(pts[0])))
                    for i in 1..<pts.count {
                        p.addLine(to: CGPoint(x: CGFloat(i) * stepX, y: y(pts[i])))
                    }
                }
                .stroke(color.opacity(0.75),
                        style: StrokeStyle(lineWidth: 1.8, lineCap: .round, lineJoin: .round))
            }
        }
    }
}

// MARK: - Barra de esforco, agora com legenda
/// Antes era uma barra sem rotulo: aparecia vermelha por baixo de uma sobra
/// POSITIVA (porque mede o gasto, nao o saldo) e lia-se como erro.
struct EffortBar: View {
    let percent: Double
    let caption: String
    var compact: Bool = false

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.primary.opacity(0.16))
                    Capsule()
                        .fill(effortColor(percent))
                        .frame(width: max(geo.size.width * CGFloat(min(percent, 1)), 3))
                }
            }
            .frame(height: 6)
            Text(caption)
                .font(.system(size: compact ? 9 : 10, weight: .medium))
                .foregroundColor(.secondary)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
        }
    }
}

// MARK: - Bloco principal (partilhado pelos dois tamanhos)
struct HeroBlock: View {
    let data: FinancialData
    var big: Bool

    private var effort: Double { data.spentPercent }
    // So o defice leva sinal. Um "+" num saldo positivo e ruido, e o "−" sozinho
    // ja basta para distinguir os dois casos mesmo quando o sistema achata as
    // cores no modo tingido.
    private var signPrefix: String { data.balance < 0 ? "−" : "" }
    private var caption: String {
        guard data.income > 0 else { return "—" }
        return "\(data.lSpent) \(Int((effort * 100).rounded()))%"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(data.month.uppercased())
                .font(.system(size: 9, weight: .heavy))
                .tracking(0.6)
                .foregroundColor(.secondary)
                .acentuavel()

            // No modo tingido/vidro do ecra principal o iOS achata as cores todas
            // para um so tom — verde e vermelho passam a ser iguais. Sem um sinal
            // explicito deixava de se distinguir sobra de defice. O "+"/"−"
            // sobrevive a qualquer modo.
            Text(signPrefix + data.formatCurrency(abs(data.balance)))
                .font(.system(size: big ? 34 : 28, weight: .bold, design: .rounded))
                .foregroundColor(balanceColor(data.balance))
                .minimumScaleFactor(0.4)
                .lineLimit(1)
                .padding(.top, 1)
                .acentuavel()

            Text(data.balance >= 0 ? data.lSurplus : data.lDeficit)
                .font(.system(size: 11, weight: .semibold))
                .foregroundColor(.secondary)

            Spacer(minLength: 6)

            if let t = data.trend, t.count > 1 {
                Sparkline(values: t, color: balanceColor(data.balance))
                    .frame(height: big ? 22 : 16)
                    .padding(.bottom, 6)
            }

            EffortBar(percent: effort, caption: caption, compact: !big)
        }
    }
}

// MARK: - Pequeno
struct SmallWidgetView: View {
    let data: FinancialData
    var body: some View {
        HeroBlock(data: data, big: false).padding(14)
    }
}

// MARK: - Linha de valor
struct StatRow: View {
    let color: Color
    let label: String
    let value: String

    var body: some View {
        HStack(spacing: 7) {
            Circle().fill(color).frame(width: 7, height: 7)
            Text(label)
                .font(.system(size: 11, weight: .medium))
                .foregroundColor(.secondary)
                .lineLimit(1)
            Spacer(minLength: 4)
            Text(value)
                .font(.system(size: 13, weight: .semibold, design: .rounded))
                .foregroundColor(.primary)
                .minimumScaleFactor(0.6)
                .lineLimit(1)
        }
    }
}

// MARK: - Meta
struct GoalRow: View {
    let icon: String
    let name: String
    let percent: Double

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            HStack(spacing: 4) {
                Text(icon).font(.system(size: 11))
                Text(name)
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundColor(.primary)
                    .lineLimit(1)
                Spacer(minLength: 2)
                Text("\(Int((percent * 100).rounded()))%")
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .foregroundColor(brandBlue)
            }
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.primary.opacity(0.16))
                    Capsule()
                        .fill(brandBlue)
                        .frame(width: max(geo.size.width * CGFloat(min(percent, 1)), 2))
                }
            }
            .frame(height: 4)
        }
    }
}

// MARK: - Medio
struct MediumWidgetView: View {
    let data: FinancialData

    private var hasGoal: Bool {
        (data.goalTarget ?? 0) > 0 && (data.goalName?.isEmpty == false)
    }

    var body: some View {
        HStack(spacing: 14) {
            HeroBlock(data: data, big: true)
                .frame(maxWidth: .infinity, alignment: .leading)

            Rectangle()
                .fill(Color.primary.opacity(0.14))
                .frame(width: 1)

            VStack(alignment: .leading, spacing: 7) {
                StatRow(color: goodGreen, label: data.lIncome,
                        value: data.formatCurrency(data.income))
                StatRow(color: warnAmber, label: data.lFixed,
                        value: data.formatCurrency(data.fixedExpenses))
                StatRow(color: brandBlue, label: data.lVariable,
                        value: data.formatCurrency(data.variableExpenses))
                if data.pending > 0 {
                    StatRow(color: badRed, label: data.lPending,
                            value: data.formatCurrency(data.pending))
                } else if let c = data.creditPurchases, c > 0 {
                    // Compras no cartao nao sao despesa do mes — so a fatura e.
                    // Aparecem aqui para se saber que existem, sem entrar na sobra.
                    StatRow(color: .secondary, label: data.lCard,
                            value: data.formatCurrency(c))
                }

                if hasGoal {
                    Spacer(minLength: 2)
                    GoalRow(icon: data.goalIcon ?? "⭐",
                            name: data.goalName ?? "",
                            percent: data.goalPercent)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(14)
    }
}

// MARK: - Definicao
@main
struct GuiaFinWidget: Widget {
    let kind = "GuiaFinWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            // .privacySensitive() faz o iOS ocultar os valores no ecra bloqueado.
            // Sem isto o widget mostrava saldo e meta sem passar pelo PIN da app.
            // Fundo em vidro: .ultraThinMaterial desfoca a fotografia do ecra
            // em vez de a tapar, e traz vibrancy — o iOS ajusta sozinho o
            // contraste do texto conforme o que estiver por tras. Antes era
            // .fill.tertiary, um cinzento opaco que ficava como um bloco morto
            // por cima do fundo.
            // O alvo minimo e iOS 18, logo o containerBackground (iOS 17+) existe
            // sempre. Os ramos para iOS 15/antigos nunca corriam — o Xcode 27
            // passou a avisar disso.
            WidgetContent(entry: entry)
                .privacySensitive()
                .containerBackground(.ultraThinMaterial, for: .widget)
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
        case .systemSmall:  SmallWidgetView(data: entry.data)
        case .systemMedium: MediumWidgetView(data: entry.data)
        default:            SmallWidgetView(data: entry.data)
        }
    }
}

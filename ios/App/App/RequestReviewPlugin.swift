import Foundation
import Capacitor
import StoreKit
import UIKit

// Pedido de avaliação nativo da App Store. A caixa é da Apple: não se pode
// influenciar a nota nem saber se o utilizador avaliou, e o sistema pode
// decidir não a mostrar. Por isso este método resolve sempre — a decisão de
// QUANDO pedir fica do lado do JS, que é quem sabe o que o utilizador
// acabou de fazer.
@objc(RequestReviewPlugin)
public class RequestReviewPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RequestReviewPlugin"
    public let jsName = "RequestReview"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise)
    ]

    @objc func request(_ call: CAPPluginCall) {
        // A API é de UI: fora da main thread o StoreKit avisa e pode não
        // apresentar nada.
        DispatchQueue.main.async {
            guard let scene = Self.cenaAtiva() else {
                // Sem cena em primeiro plano (app a ir para trás, ou ainda a
                // arrancar) não há onde apresentar a caixa. Rejeitar aqui daria
                // um erro no JS por algo que não é falha de ninguém.
                call.resolve(["shown": false])
                return
            }
            AppStore.requestReview(in: scene)
            call.resolve(["shown": true])
        }
    }

    // Com UIScene a app pode ter mais do que uma cena (iPad, Stage Manager) e
    // a primeira da lista nem sempre é a que o utilizador está a ver.
    private static func cenaAtiva() -> UIWindowScene? {
        let cenas = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return cenas.first(where: { $0.activationState == .foregroundActive })
            ?? cenas.first(where: { $0.activationState == .foregroundInactive })
    }
}

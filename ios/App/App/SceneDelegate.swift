import UIKit
import Capacitor

/// Migração para UIScene. A app usava só o ciclo de vida do UIApplicationDelegate,
/// que a Apple deixou de aceitar em apps compiladas com os SDK recentes — e este
/// projeto já compila com o SDK do iOS 26.
///
/// O Capacitor 8 não traz SceneDelegate: o ApplicationDelegateProxy dele é apenas
/// um UIApplicationDelegate. Por isso a cena é montada aqui à mão, a partir do
/// mesmo Main.storyboard de sempre, com o mesmo MainViewController.
///
/// Os dados do utilizador NÃO são tocados: o localStorage do WKWebView vive no
/// contentor da app (Library/WebKit), não na cena. Trocar o ciclo de vida não
/// mexe onde os dados estão guardados.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    /// Cobertura aplicada quando a app sai de primeiro plano. Sem isto, o snapshot
    /// que o iOS tira para o seletor de apps (e que fica gravado em disco) mostra
    /// os saldos — visíveis a qualquer pessoa com o telemóvel desbloqueado na mão.
    private var privacyOverlay: UIVisualEffectView?

    func scene(_ scene: UIScene,
               willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        let win = UIWindow(windowScene: windowScene)
        // Mesmo storyboard e mesmo view controller de antes — só muda quem os monta.
        let storyboard = UIStoryboard(name: "Main", bundle: nil)
        win.rootViewController = storyboard.instantiateInitialViewController()
        self.window = win
        win.makeKeyAndVisible()

        // Links de abertura entregues antes de a cena existir.
        if let urlContext = connectionOptions.urlContexts.first {
            _ = ApplicationDelegateProxy.shared.application(
                UIApplication.shared, open: urlContext.url, options: [:])
        }
        if let activity = connectionOptions.userActivities.first {
            _ = ApplicationDelegateProxy.shared.application(
                UIApplication.shared, continue: activity, restorationHandler: { _ in })
        }
    }

    // MARK: - Deep links já com a cena a correr
    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        guard let url = URLContexts.first?.url else { return }
        _ = ApplicationDelegateProxy.shared.application(
            UIApplication.shared, open: url, options: [:])
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(
            UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
    }

    // MARK: - Privacidade no seletor de apps
    func sceneWillResignActive(_ scene: UIScene) {
        guard let window = window, privacyOverlay == nil else { return }
        let overlay = UIVisualEffectView(effect: UIBlurEffect(style: .systemThickMaterial))
        overlay.frame = window.bounds
        overlay.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        overlay.tag = 999_111

        let label = UILabel()
        label.text = "GuiaFin"
        label.font = .systemFont(ofSize: 22, weight: .bold)
        label.textColor = .label
        label.translatesAutoresizingMaskIntoConstraints = false
        overlay.contentView.addSubview(label)
        NSLayoutConstraint.activate([
            label.centerXAnchor.constraint(equalTo: overlay.contentView.centerXAnchor),
            label.centerYAnchor.constraint(equalTo: overlay.contentView.centerYAnchor)
        ])

        window.addSubview(overlay)
        privacyOverlay = overlay
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        guard let overlay = privacyOverlay else { return }
        privacyOverlay = nil
        UIView.animate(withDuration: 0.18, animations: {
            overlay.alpha = 0
        }, completion: { _ in
            overlay.removeFromSuperview()
        })
    }
}

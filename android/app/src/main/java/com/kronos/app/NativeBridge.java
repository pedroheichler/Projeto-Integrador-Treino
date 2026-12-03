package com.kronos.app;

import android.webkit.JavascriptInterface;

/**
 * O que a interface (JavaScript) pode pedir ao aparelho. Fica disponível na
 * página como "KronosNative"; o lado da interface está em
 * src/services/restTimer.ts.
 *
 * A WebView só carrega a interface do próprio app (links externos abrem no
 * navegador), então nenhuma outra página alcança estes métodos.
 */
final class NativeBridge {

    private final MainActivity activity;

    NativeBridge(MainActivity activity) {
        this.activity = activity;
    }

    /** Começou um descanso: avisa quando ele acabar, mesmo com o app fora da tela. */
    @JavascriptInterface
    public void scheduleRestEnd(int seconds) {
        // As chamadas da página chegam numa thread própria da WebView
        activity.runOnUiThread(() -> {
            activity.askNotificationPermission();
            RestNotifier.schedule(activity, seconds);
        });
    }

    /** O descanso foi encerrado antes da hora. */
    @JavascriptInterface
    public void cancelRestEnd() {
        activity.runOnUiThread(() -> RestNotifier.cancel(activity));
    }
}

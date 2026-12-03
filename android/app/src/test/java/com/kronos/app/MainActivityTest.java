package com.kronos.app;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.Manifest;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowActivity;

/** A tela do app liga a interface aos recursos do aparelho. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class MainActivityTest {

    private MainActivity activity;

    @Before
    public void setUp() {
        activity = Robolectric.buildActivity(MainActivity.class).setup().get();
    }

    private static WebView webViewIn(View view) {
        if (view instanceof WebView) return (WebView) view;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                WebView found = webViewIn(group.getChildAt(i));
                if (found != null) return found;
            }
        }
        return null;
    }

    @Test
    public void aInterfaceAlcancaAPonteNativa() {
        WebView webView = webViewIn(activity.getWindow().getDecorView());

        assertNotNull(webView);
        // É por este nome que src/services/restTimer.ts chama o aparelho
        assertTrue(shadowOf(webView).getJavascriptInterface("KronosNative") instanceof NativeBridge);
    }

    @Test
    public void oPrimeiroDescansoPedeAPermissaoDeNotificacao() {
        activity.askNotificationPermission();

        ShadowActivity.PermissionsRequest request = shadowOf(activity).getLastRequestedPermission();
        assertNotNull(request);
        assertArrayEquals(new String[]{Manifest.permission.POST_NOTIFICATIONS}, request.requestedPermissions);
    }

    @Test
    public void quemJaPermitiuNaoEPerguntadoDeNovo() {
        shadowOf(RuntimeEnvironment.getApplication()).grantPermissions(Manifest.permission.POST_NOTIFICATIONS);

        activity.askNotificationPermission();

        assertNull(shadowOf(activity).getLastRequestedPermission());
    }
}

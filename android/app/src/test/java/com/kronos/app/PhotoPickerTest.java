package com.kronos.app;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertSame;
import static org.junit.Assert.assertTrue;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ProviderInfo;
import android.net.Uri;
import android.os.Parcelable;
import android.provider.MediaStore;
import android.webkit.WebChromeClient.FileChooserParams;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/** Câmera e galeria nos campos de foto da interface (requisito R8: recurso do aparelho). */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class PhotoPickerTest {

    private Activity activity;
    private PhotoPicker picker;
    private final Intent gallery = new Intent(Intent.ACTION_GET_CONTENT).setType("image/*");

    @Before
    public void setUp() {
        activity = Robolectric.buildActivity(Activity.class).setup().get();
        // O FileProvider de verdade compara caminhos com "/" e não funciona
        // nos testes rodando no Windows; o endereço tem o mesmo formato
        picker = new PhotoPicker(activity, file ->
            Uri.parse("content://" + PhotoPicker.authority(activity) + "/camera/" + file.getName()));
    }

    @Test
    public void oFileProviderDoManifestoEOQueOCodigoUsa() {
        ProviderInfo provider = activity.getPackageManager()
            .resolveContentProvider(PhotoPicker.authority(activity), 0);

        assertNotNull("a câmera não teria onde gravar a foto", provider);
        assertEquals("androidx.core.content.FileProvider", provider.name);
        assertTrue(provider.grantUriPermissions);
        assertFalse(provider.exported);
    }

    /** Pedido que a página faz ao tocar num <input type="file"> */
    private FileChooserParams field(boolean capture, String... acceptTypes) {
        return new FileChooserParams() {
            @Override public int getMode() { return MODE_OPEN; }
            @Override public String[] getAcceptTypes() { return acceptTypes; }
            @Override public boolean isCaptureEnabled() { return capture; }
            @Override public CharSequence getTitle() { return null; }
            @Override public String getFilenameHint() { return null; }
            @Override public Intent createIntent() { return gallery; }
        };
    }

    private static Intent cameraOf(Intent chooser) {
        Parcelable[] extras = chooser.getParcelableArrayExtra(Intent.EXTRA_INITIAL_INTENTS);
        assertNotNull("a câmera precisa aparecer entre as opções", extras);
        assertEquals(1, extras.length);
        return (Intent) extras[0];
    }

    private static void write(File file, int bytes) throws IOException {
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(new byte[bytes]);
        }
    }

    @Test
    public void campoDeFotoOfereceACameraEAGaleria() {
        Intent intent = picker.intentFor(field(false, "image/jpeg", "image/png", "image/webp"));

        assertEquals(Intent.ACTION_CHOOSER, intent.getAction());
        assertSame(gallery, intent.getParcelableExtra(Intent.EXTRA_INTENT));

        Intent camera = cameraOf(intent);
        assertEquals(MediaStore.ACTION_IMAGE_CAPTURE, camera.getAction());
        Uri output = camera.getParcelableExtra(MediaStore.EXTRA_OUTPUT);
        assertEquals("content", output.getScheme());
        assertEquals("com.kronos.app.fotos", output.getAuthority());
        // Sem a permissão de escrita a câmera não consegue gravar a foto no arquivo do app
        assertTrue((camera.getFlags() & Intent.FLAG_GRANT_WRITE_URI_PERMISSION) != 0);
    }

    @Test
    public void campoQuePedeCapturaAbreACameraDireto() {
        Intent intent = picker.intentFor(field(true, "image/*"));

        assertEquals(MediaStore.ACTION_IMAGE_CAPTURE, intent.getAction());
    }

    @Test
    public void campoQueNaoEDeImagemUsaSoOSeletorDeArquivos() {
        Intent intent = picker.intentFor(field(false, "application/pdf"));

        assertSame(gallery, intent);
    }

    @Test
    public void fotoTiradaNaCameraVaiParaAPagina() throws IOException {
        Intent camera = picker.intentFor(field(true, "image/*"));
        Uri output = camera.getParcelableExtra(MediaStore.EXTRA_OUTPUT);
        write(picker.pendingPhoto(), 2048);

        // A câmera devolve RESULT_OK sem dados: a foto está no arquivo pedido
        Uri[] result = picker.result(Activity.RESULT_OK, null);

        assertArrayEquals(new Uri[]{output}, result);
    }

    @Test
    public void cameraCanceladaNaoDevolveFoto() {
        picker.intentFor(field(true, "image/*"));

        assertNull(picker.result(Activity.RESULT_CANCELED, null));
    }

    @Test
    public void cameraQueNaoGravouNadaNaoDevolveFoto() {
        picker.intentFor(field(true, "image/*"));

        assertNull(picker.result(Activity.RESULT_OK, null));
    }

    @Test
    public void fotoEscolhidaNaGaleriaVaiParaAPagina() {
        picker.intentFor(field(false, "image/*"));
        Uri chosen = Uri.parse("content://media/external/images/media/42");

        Uri[] result = picker.result(Activity.RESULT_OK, new Intent().setData(chosen));

        assertArrayEquals(new Uri[]{chosen}, result);
    }

    @Test
    public void fotosDeEscolhasAnterioresSaoApagadas() throws IOException {
        picker.intentFor(field(true, "image/*"));
        File old = picker.pendingPhoto();
        write(old, 2048);
        picker.result(Activity.RESULT_OK, null);

        picker.intentFor(field(true, "image/*"));

        assertFalse("a foto antiga ficaria ocupando espaço no aparelho", old.exists());
    }
}

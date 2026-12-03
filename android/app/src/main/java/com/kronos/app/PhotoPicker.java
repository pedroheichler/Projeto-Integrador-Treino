package com.kronos.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.provider.MediaStore;
import android.webkit.WebChromeClient.FileChooserParams;

import androidx.core.content.FileProvider;

import java.io.File;

/**
 * Câmera e galeria para os campos de foto da interface (foto de perfil, foto
 * do squad e foto da refeição).
 *
 * A WebView só entrega o pedido do {@code <input type="file">}; abrir a
 * câmera é com o app. A foto é gravada num arquivo da área de cache do
 * próprio app, entregue à câmera pelo FileProvider. Como o app não declara a
 * permissão CAMERA, quem tira a foto é o aplicativo de câmera do aparelho, e
 * nenhuma permissão é pedida ao usuário.
 */
final class PhotoPicker {

    private static final String FOLDER = "camera";

    /** Transforma o arquivo da foto no endereço (content://) que a câmera recebe */
    interface PhotoUris {
        Uri uriFor(File file);
    }

    private final Activity activity;
    private final PhotoUris uris;
    /** Arquivo em que a câmera grava a foto pedida agora, e o endereço dele */
    private File photoFile;
    private Uri photoUri;

    PhotoPicker(Activity activity) {
        this(activity, file -> FileProvider.getUriForFile(activity, authority(activity), file));
    }

    PhotoPicker(Activity activity, PhotoUris uris) {
        this.activity = activity;
        this.uris = uris;
    }

    /** Nome do FileProvider do app, o mesmo declarado no AndroidManifest.xml */
    static String authority(Context context) {
        return context.getPackageName() + ".fotos";
    }

    /**
     * O que abrir para o campo tocado: a câmera direto (campo com "capture"),
     * a escolha entre câmera e galeria (campo de imagem) ou só o seletor de
     * arquivos (qualquer outro campo).
     */
    Intent intentFor(FileChooserParams params) {
        photoFile = null;
        photoUri = null;
        Intent picker = params.createIntent();
        if (!acceptsImages(params)) return picker;

        Intent camera = cameraIntent();
        if (params.isCaptureEnabled()) return camera;

        Intent chooser = Intent.createChooser(picker, activity.getString(R.string.escolher_foto));
        chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
        return chooser;
    }

    /** Arquivos escolhidos (ou a foto tirada), ou null se o usuário desistiu. */
    Uri[] result(int resultCode, Intent data) {
        if (resultCode != Activity.RESULT_OK) return null;

        Uri[] chosen = chosenFiles(data);
        if (chosen != null) return chosen;

        // A câmera responde RESULT_OK sem dados: a foto está no arquivo pedido
        boolean photoTaken = photoFile != null && photoFile.length() > 0;
        return photoTaken ? new Uri[]{photoUri} : null;
    }

    /** Arquivo escolhido no seletor (um em getData, vários em getClipData). */
    private static Uri[] chosenFiles(Intent data) {
        if (data == null) return null;
        if (data.getData() != null) return new Uri[]{data.getData()};

        ClipData clip = data.getClipData();
        if (clip == null || clip.getItemCount() == 0) return null;
        Uri[] files = new Uri[clip.getItemCount()];
        for (int i = 0; i < files.length; i++) files[i] = clip.getItemAt(i).getUri();
        return files;
    }

    /** Arquivo em que a câmera deve gravar a foto pedida agora (para os testes). */
    File pendingPhoto() {
        return photoFile;
    }

    private static boolean acceptsImages(FileChooserParams params) {
        String[] types = params.getAcceptTypes();
        if (types == null) return false;
        for (String type : types) {
            if (type != null && type.startsWith("image/")) return true;
        }
        return false;
    }

    private Intent cameraIntent() {
        File folder = new File(activity.getCacheDir(), FOLDER);
        folder.mkdirs();
        // As fotos de escolhas anteriores já foram enviadas pela página
        File[] old = folder.listFiles();
        if (old != null) {
            for (File file : old) file.delete();
        }

        photoFile = new File(folder, "foto-" + System.currentTimeMillis() + ".jpg");
        photoUri = uris.uriFor(photoFile);

        Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
        camera.putExtra(MediaStore.EXTRA_OUTPUT, photoUri);
        // A permissão de escrever no arquivo vai junto com o pedido, só para a câmera
        camera.setClipData(ClipData.newRawUri(null, photoUri));
        camera.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        return camera;
    }
}

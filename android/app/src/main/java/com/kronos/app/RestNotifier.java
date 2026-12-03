package com.kronos.app;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.SystemClock;

/**
 * Aviso de que o descanso entre as séries acabou.
 *
 * O cronômetro da tela para quando o app sai da frente (a WebView suspende
 * os temporizadores da página), que é justamente quando o aviso é útil. Por
 * isso o fim do descanso é um alarme do sistema: ele dispara com o app em
 * segundo plano ou com a tela apagada, e o RestAlarmReceiver mostra a
 * notificação.
 */
final class RestNotifier {

    static final String CHANNEL = "descanso";

    private static final int NOTIFICATION_ID = 1;
    /** Descanso mais longo aceito: o campo é livre, e um valor absurdo não vira alarme */
    private static final int MAX_SECONDS = 60 * 60;
    /** A notificação some sozinha se ninguém tocar nela */
    private static final long VISIBLE_FOR_MS = 5 * 60 * 1000L;

    private RestNotifier() {}

    /** Agenda o aviso para daqui a "seconds" segundos, no lugar do que estivesse agendado. */
    static void schedule(Context context, int seconds) {
        cancel(context);
        if (seconds <= 0) return;

        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        long at = SystemClock.elapsedRealtime() + Math.min(seconds, MAX_SECONDS) * 1000L;

        // No Android 12 e 13 o alarme exato depende de uma permissão que o
        // usuário pode desligar; sem ela vale o alarme comum, que pode atrasar.
        boolean exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms();
        if (exact) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, alarmIntent(context));
        } else {
            alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, alarmIntent(context));
        }
    }

    /** Descanso encerrado antes da hora: tira o alarme e o aviso que já estiver na tela. */
    static void cancel(Context context) {
        context.getSystemService(AlarmManager.class).cancel(alarmIntent(context));
        context.getSystemService(NotificationManager.class).cancel(NOTIFICATION_ID);
    }

    /** Chamado pelo RestAlarmReceiver quando o alarme dispara. */
    static void show(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
            return;
        }

        NotificationManager notifications = context.getSystemService(NotificationManager.class);
        NotificationChannel channel = new NotificationChannel(
            CHANNEL, context.getString(R.string.canal_descanso), NotificationManager.IMPORTANCE_HIGH);
        channel.setDescription(context.getString(R.string.canal_descanso_descricao));
        // Criar de novo um canal que já existe não muda nada
        notifications.createNotificationChannel(channel);

        Notification.Builder builder = new Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_descanso)
            .setContentTitle(context.getString(R.string.descanso_acabou))
            .setContentText(context.getString(R.string.hora_da_proxima_serie))
            .setCategory(Notification.CATEGORY_ALARM)
            .setAutoCancel(true)
            .setTimeoutAfter(VISIBLE_FOR_MS);

        // Tocar na notificação volta para o app
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (open != null) {
            open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            builder.setContentIntent(PendingIntent.getActivity(
                context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }

        notifications.notify(NOTIFICATION_ID, builder.build());
    }

    private static PendingIntent alarmIntent(Context context) {
        return PendingIntent.getBroadcast(
            context, 0, new Intent(context, RestAlarmReceiver.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}

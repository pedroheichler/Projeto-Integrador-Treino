package com.kronos.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Application;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowAlarmManager;

import java.util.List;

/** Notificação nativa do fim do descanso (requisito R8: recurso do aparelho). */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class RestNotifierTest {

    private Application app;
    private AlarmManager alarms;
    private NotificationManager notifications;

    @Before
    public void setUp() {
        app = RuntimeEnvironment.getApplication();
        alarms = (AlarmManager) app.getSystemService(Context.ALARM_SERVICE);
        notifications = (NotificationManager) app.getSystemService(Context.NOTIFICATION_SERVICE);
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS);
        ShadowAlarmManager.setCanScheduleExactAlarms(true);
    }

    private void alarmFires() {
        new RestAlarmReceiver().onReceive(app, new Intent(app, RestAlarmReceiver.class));
    }

    @Test
    public void agendaUmAlarmeDoSistemaParaOFimDoDescanso() {
        long now = SystemClock.elapsedRealtime();

        RestNotifier.schedule(app, 90);

        ShadowAlarmManager.ScheduledAlarm alarm = shadowOf(alarms).peekNextScheduledAlarm();
        assertNotNull("o descanso precisa de um alarme: a contagem da tela para em segundo plano", alarm);
        assertEquals(AlarmManager.ELAPSED_REALTIME_WAKEUP, alarm.getType());
        assertEquals(now + 90_000, alarm.getTriggerAtMs());
    }

    @Test
    public void semPermissaoDeAlarmeExatoAindaAgenda() {
        ShadowAlarmManager.setCanScheduleExactAlarms(false);

        RestNotifier.schedule(app, 60);

        assertNotNull(shadowOf(alarms).peekNextScheduledAlarm());
    }

    @Test
    public void novoDescansoSubstituiOAnterior() {
        long now = SystemClock.elapsedRealtime();

        RestNotifier.schedule(app, 60);
        RestNotifier.schedule(app, 120);

        List<ShadowAlarmManager.ScheduledAlarm> scheduled = shadowOf(alarms).getScheduledAlarms();
        assertEquals(1, scheduled.size());
        assertEquals(now + 120_000, scheduled.get(0).getTriggerAtMs());
    }

    @Test
    public void cancelarODescansoTiraOAlarme() {
        RestNotifier.schedule(app, 60);

        RestNotifier.cancel(app);

        assertNull(shadowOf(alarms).peekNextScheduledAlarm());
    }

    @Test
    public void tempoZeroNaoAgendaNada() {
        RestNotifier.schedule(app, 0);

        assertNull(shadowOf(alarms).peekNextScheduledAlarm());
    }

    @Test
    public void quandoOAlarmeDisparaMostraANotificacao() {
        alarmFires();

        List<Notification> shown = shadowOf(notifications).getAllNotifications();
        assertEquals(1, shown.size());
        Notification notification = shown.get(0);
        assertEquals("Descanso acabou", notification.extras.getString(Notification.EXTRA_TITLE));
        assertEquals("Hora da próxima série", notification.extras.getString(Notification.EXTRA_TEXT));
        assertEquals(RestNotifier.CHANNEL, notification.getChannelId());

        NotificationChannel channel = notifications.getNotificationChannel(RestNotifier.CHANNEL);
        assertNotNull("sem canal a notificação é descartada a partir do Android 8", channel);
        assertEquals(NotificationManager.IMPORTANCE_HIGH, channel.getImportance());
    }

    @Test
    public void semPermissaoDeNotificacaoNaoMostraNada() {
        shadowOf(app).denyPermissions(Manifest.permission.POST_NOTIFICATIONS);

        alarmFires();

        assertTrue(shadowOf(notifications).getAllNotifications().isEmpty());
    }

    @Test
    public void comecarOutroDescansoApagaOAvisoDoAnterior() {
        alarmFires();

        RestNotifier.schedule(app, 60);

        assertTrue(shadowOf(notifications).getAllNotifications().isEmpty());
    }
}

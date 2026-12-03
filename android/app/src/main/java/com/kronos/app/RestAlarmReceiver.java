package com.kronos.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Recebe o alarme do fim do descanso (agendado em RestNotifier) e mostra a notificação. */
public class RestAlarmReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        RestNotifier.show(context);
    }
}

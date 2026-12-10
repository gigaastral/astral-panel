package it.pinky.panel;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.webkit.CookieManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/** Notifiche sul telefono: ogni ~15 minuti (quando Android lo permette) chiede al pannello gli eventi nuovi. */
public class EventJob extends JobService {
    static final int JOB_ID = 4242;
    static final String CHANNEL = "eventi";

    static void schedule(Context c, boolean on) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;
        if (!on && StatusWidget.any(c)) on = true;          // il widget usa lo stesso controllo periodico
        if (!on) { js.cancel(JOB_ID); return; }
        JobInfo job = new JobInfo.Builder(JOB_ID, new ComponentName(c, EventJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(15 * 60 * 1000L)
                .setPersisted(true)
                .build();
        js.schedule(job);
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            try { check(getApplicationContext()); } catch (Exception ignored) { }
            try { StatusWidget.refresh(getApplicationContext()); } catch (Exception ignored) { }
            jobFinished(params, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }

    static void check(Context c) throws Exception {
        SharedPreferences p = c.getSharedPreferences("pinky", MODE_PRIVATE);
        String base = p.getString("url", null);
        if (base == null || !p.getBoolean("push", false)) return;
        String cookie = null;
        try { cookie = CookieManager.getInstance().getCookie(base); } catch (Exception ignored) { }
        if (cookie == null) cookie = p.getString("cookie", null);
        if (cookie == null) return;
        long last = p.getLong("push_last", -1);
        HttpURLConnection h = (HttpURLConnection) new URL(base + "/api/events?since=" + Math.max(0, last)).openConnection();
        h.setConnectTimeout(15000);
        h.setReadTimeout(20000);
        h.setRequestProperty("Cookie", cookie);
        h.setRequestProperty("User-Agent", "AstralPanelApp/" + PanelActivity.APP_VERSION);
        if (h.getResponseCode() != 200) return;      // 401: login scaduto, l'utente rientra dall'app
        InputStream in = h.getInputStream();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
        JSONObject r = new JSONObject(out.toString("UTF-8"));
        long newest = r.optLong("last", 0);
        if (last < 0 || newest < last) {               // prima volta (o pannello reinstallato): niente arretrati
            p.edit().putLong("push_last", newest).apply();
            return;
        }
        Set<String> kinds = new HashSet<>(Arrays.asList(p.getString("push_kinds", "crash,stopped,health,update").split(",")));
        JSONArray ev = r.optJSONArray("events");
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        boolean allowed = Build.VERSION.SDK_INT < 33
                || c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
        if (ev != null && nm != null && allowed) {
            channel(c, nm);
            PendingIntent open = PendingIntent.getActivity(c, 0,
                    new Intent(c, PanelActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            for (int i = 0; i < ev.length(); i++) {
                JSONObject e = ev.getJSONObject(i);
                if (!kinds.contains(e.optString("kind"))) continue;
                String text = e.optString("text").replace("**", "");
                Notification n = new Notification.Builder(c, CHANNEL)
                        .setSmallIcon(R.mipmap.ic_launcher)
                        .setContentTitle(e.optString("title", "Astral Panel").isEmpty() ? "Astral Panel" : e.optString("title"))
                        .setContentText(text)
                        .setStyle(new Notification.BigTextStyle().bigText(text))
                        .setWhen(e.optLong("t") * 1000L)
                        .setShowWhen(true)
                        .setAutoCancel(true)
                        .setContentIntent(open)
                        .build();
                nm.notify((int) e.optLong("id"), n);
            }
        }
        p.edit().putLong("push_last", newest).apply();
    }

    static void channel(Context c, NotificationManager nm) {
        boolean it = c.getResources().getConfiguration().getLocales().get(0).getLanguage().equals("it");
        NotificationChannel ch = new NotificationChannel(CHANNEL, it ? "Server Minecraft" : "Minecraft servers",
                NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription(it ? "Crash, accensioni, giocatori e avvisi dal pannello" : "Crashes, start-ups, players and alerts from the panel");
        nm.createNotificationChannel(ch);
    }
}

package it.pinky.panel;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.webkit.CookieManager;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.DateFormat;
import java.util.Date;

/** Widget sulla home: server accesi, giocatori e TPS. Si aggiorna con il controllo periodico dell'app. */
public class StatusWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        final PendingResult pr = goAsync();
        new Thread(() -> {
            try { refresh(c.getApplicationContext()); } catch (Exception ignored) { }
            pr.finish();
        }).start();
    }

    @Override
    public void onEnabled(Context c) {
        EventJob.schedule(c, true);
    }

    @Override
    public void onDisabled(Context c) {
        SharedPreferences p = c.getSharedPreferences("pinky", Context.MODE_PRIVATE);
        if (!p.getBoolean("push", false)) EventJob.schedule(c, false);
    }

    static boolean any(Context c) {
        int[] ids = AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, StatusWidget.class));
        return ids != null && ids.length > 0;
    }

    private static boolean it(Context c) {
        return c.getResources().getConfiguration().getLocales().get(0).getLanguage().equals("it");
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, StatusWidget.class));
        if (ids == null || ids.length == 0) return;
        boolean it = it(c);
        String title = "Astral Panel", body, time = "";
        SharedPreferences p = c.getSharedPreferences("pinky", Context.MODE_PRIVATE);
        String base = p.getString("url", null);
        try {
            if (base == null) throw new IllegalStateException(it ? "Apri l'app e collega il pannello" : "Open the app and connect the panel");
            String cookie = null;
            try { cookie = CookieManager.getInstance().getCookie(base); } catch (Exception ignored) { }
            if (cookie == null) cookie = p.getString("cookie", null);
            HttpURLConnection h = (HttpURLConnection) new URL(base + "/api/overview").openConnection();
            h.setConnectTimeout(12000);
            h.setReadTimeout(15000);
            if (cookie != null) h.setRequestProperty("Cookie", cookie);
            int code = h.getResponseCode();
            if (code == 401) throw new IllegalStateException(it ? "Apri l'app e fai il login" : "Open the app and log in");
            if (code != 200) throw new IllegalStateException((it ? "Il pannello risponde " : "The panel replied ") + code);
            InputStream in = h.getInputStream();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            JSONArray list = new JSONObject(out.toString("UTF-8")).getJSONArray("servers");
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < list.length() && i < 5; i++) {
                JSONObject s = list.getJSONObject(i);
                String st = s.optString("state");
                String dot = st.equals("online") ? "🟢" : st.equals("paused") ? "💤" : st.equals("starting") || st.equals("stopping") ? "🟡" : st.equals("crashed") ? "🔴" : "⚫";
                sb.append(dot).append(' ').append(s.optString("name"));
                JSONObject ping = s.optJSONObject("ping");
                if (ping != null) sb.append(" · ").append(ping.optInt("players")).append('/').append(ping.optInt("max"));
                if (!s.isNull("tps") && s.has("tps") && st.equals("online")) sb.append(" · TPS ").append(String.format(java.util.Locale.ROOT, "%.1f", s.optDouble("tps")));
                sb.append('\n');
            }
            body = sb.length() > 0 ? sb.toString().trim() : (it ? "Nessun server" : "No servers");
            String host = Uri(base);
            if (host != null) title = host;
            time = (it ? "Aggiornato alle " : "Updated at ") + DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date());
        } catch (Exception e) {
            body = e.getMessage() != null && !(e instanceof java.io.IOException) ? e.getMessage() : (it ? "Pannello non raggiungibile" : "Panel unreachable");
            time = DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date());
        }
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        v.setTextViewText(R.id.wtitle, title);
        v.setTextViewText(R.id.wbody, body);
        v.setTextViewText(R.id.wtime, time);
        PendingIntent open = PendingIntent.getActivity(c, 1,
                new Intent(c, PanelActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        v.setOnClickPendingIntent(R.id.wroot, open);
        m.updateAppWidget(ids, v);
    }

    private static String Uri(String base) {
        try { return android.net.Uri.parse(base).getHost(); } catch (Exception e) { return null; }
    }
}

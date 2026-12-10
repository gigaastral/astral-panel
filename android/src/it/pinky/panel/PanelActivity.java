package it.pinky.panel;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.View;
import android.view.WindowInsets;
import android.view.inputmethod.InputMethodManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.SslErrorHandler;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebStorage;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Astral Panel: il pannello dei server Minecraft in un'app Android. Funziona con qualsiasi pannello. */
public class PanelActivity extends Activity {
    private static final int PICK_FILES = 7;
    private static final int ASK_LOCAL = 8;
    private static final int ASK_NOTIFY = 9;
    static final String APP_VERSION = "12";
    /** Android 17+: senza questo permesso l'app non raggiunge gli indirizzi di casa (192.168.x.x…). */
    private static final String LOCAL_NETWORK = "android.permission.ACCESS_LOCAL_NETWORK";
    private static final Map<String, Integer> HUES = new HashMap<>();
    static {
        HUES.put("red", 2); HUES.put("pink", 333); HUES.put("lilac", 272);
        HUES.put("sky", 205); HUES.put("mint", 160); HUES.put("peach", 16);
    }

    private WebView web;
    private FrameLayout root;
    private SharedPreferences prefs;
    private String panelUrl;
    private volatile boolean onSetup = false;
    private boolean showingError = false;
    private ValueCallback<Uri[]> fileCallback;
    private String setupError = null;
    private boolean clearOnLoad = false;  // dopo «Collega»: la cronologia riparte dal pannello (indietro non torna a vecchie schermate)   // messaggio da mostrare sotto il campo dell'indirizzo

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("pinky", MODE_PRIVATE);
        panelUrl = prefs.getString("url", null);

        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        paintBackground();
        root.setOnApplyWindowInsetsListener((v, in) -> {
            Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setUserAgentString(s.getUserAgentString() + " AstralPanelApp/" + APP_VERSION);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.addJavascriptInterface(new Bridge(), "AstralApp");

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    Intent i = p.createIntent();
                    if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    startActivityForResult(i, PICK_FILES);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (isPanel(u)) {
                    showingError = false;
                    onSetup = false;
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception ignored) { }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame() && !onSetup) showError(null);
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler h, SslError e) {
                h.cancel();
                if (!onSetup) showError(t("Il certificato HTTPS del pannello non è valido. Se il pannello è in casa, usa l'indirizzo con http:// e la porta (es. http://192.168.1.10:8765).",
                        "The panel's HTTPS certificate is not valid. If the panel is at home, use the http:// address with the port (e.g. http://192.168.1.10:8765)."));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                CookieManager.getInstance().flush();
                if (url != null && isPanel(Uri.parse(url))) {     // per le notifiche ad app chiusa
                    String c = CookieManager.getInstance().getCookie(panelUrl);
                    if (c != null) prefs.edit().putString("cookie", c).apply();
                    final android.content.Context ac = getApplicationContext();
                    new Thread(() -> { try { StatusWidget.refresh(ac); } catch (Exception ignored) { } }).start();
                }
                if (clearOnLoad && url != null && isPanel(Uri.parse(url))) {
                    clearOnLoad = false;
                    view.clearHistory();
                }
            }
        });

        web.setDownloadListener((url, ua, disposition, mime, length) -> {
            try {
                DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
                r.addRequestHeader("Cookie", CookieManager.getInstance().getCookie(url));
                r.addRequestHeader("User-Agent", ua);
                String name = URLUtil.guessFileName(url, disposition, mime);
                r.setTitle(name);
                r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                r.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
                ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(r);
                Toast.makeText(this, t("Scarico " + name + " nella cartella Download", "Downloading " + name + " to Downloads"), Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, t("Download non riuscito", "Download failed"), Toast.LENGTH_SHORT).show();
            }
        });

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }

        if (panelUrl == null || lang() == null) showSetup();
        else if (state != null && !needsLocalPermission(panelUrl)) web.restoreState(state);
        else open(panelUrl);
    }

    /* ---------- indirizzo del pannello ---------- */
    /** Indirizzo di casa/LAN: 10.x, 172.16-31.x, 192.168.x, 100.64-127.x, 169.254.x, localhost, nomi senza punto, .local/.lan/.home. */
    static boolean isLocalHost(String host) {
        if (host == null) return false;
        String h = host.toLowerCase(Locale.ROOT);
        if (h.equals("localhost") || !h.contains(".") || h.endsWith(".local") || h.endsWith(".lan") || h.endsWith(".home") || h.endsWith(".internal")) return true;
        String[] p = h.split("\\.");
        if (p.length != 4) return false;
        int[] n = new int[4];
        try { for (int i = 0; i < 4; i++) { n[i] = Integer.parseInt(p[i]); if (n[i] < 0 || n[i] > 255) return false; } }
        catch (NumberFormatException e) { return false; }
        return n[0] == 10 || n[0] == 127 || (n[0] == 172 && n[1] >= 16 && n[1] <= 31) || (n[0] == 192 && n[1] == 168)
                || (n[0] == 169 && n[1] == 254) || (n[0] == 100 && n[1] >= 64 && n[1] <= 127);
    }

    /** Da quello che scrive la persona a un indirizzo pulito (schema://host[:porta]/), oppure null se non è valido.
     *  Senza http:// o https://: per gli indirizzi di casa o con una porta usa http, altrimenti https. */
    static String normalize(String raw) {
        String u = raw == null ? "" : raw.trim().replace(" ", "");
        if (u.isEmpty()) return null;
        String low = u.toLowerCase(Locale.ROOT);
        if (!low.startsWith("http://") && !low.startsWith("https://")) {
            Uri guess = Uri.parse("http://" + u);
            boolean plain = isLocalHost(guess.getHost()) || (guess.getPort() > 0 && guess.getPort() != 443);
            u = (plain ? "http://" : "https://") + u;
        }
        Uri p = Uri.parse(u);
        String host = p.getHost();
        if (host == null || host.isEmpty() || host.contains("_")) return null;
        String scheme = p.getScheme().toLowerCase(Locale.ROOT);
        int port = p.getPort();
        if (port == 0 || port > 65535) return null;
        boolean defaultPort = port < 0 || (scheme.equals("http") && port == 80) || (scheme.equals("https") && port == 443);
        return scheme + "://" + host.toLowerCase(Locale.ROOT) + (defaultPort ? "" : ":" + port) + "/";
    }

    private boolean needsLocalPermission(String url) {
        return Build.VERSION.SDK_INT >= 37 && isLocalHost(Uri.parse(url).getHost())
                && checkSelfPermission(LOCAL_NETWORK) != PackageManager.PERMISSION_GRANTED;
    }

    /** Apre il pannello; se è in casa e manca il permesso della rete locale, prima lo chiede. */
    private void open(String url) {
        showingError = false;
        InputMethodManager im = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        if (im != null) im.hideSoftInputFromWindow(web.getWindowToken(), 0);
        if (needsLocalPermission(url)) {
            requestPermissions(new String[]{LOCAL_NETWORK}, ASK_LOCAL);
            return;
        }
        onSetup = false;
        clearOnLoad = true;
        web.loadUrl(url);
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (req == ASK_NOTIFY) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            prefs.edit().putBoolean("push", ok).apply();
            EventJob.schedule(this, ok);
            if (!ok) web.evaluateJavascript("(function(){var e=document.getElementById('pon');if(e)e.checked=false})()", null);
            Toast.makeText(this, ok ? t("Notifiche attive", "Notifications on") : t("Permesso per le notifiche negato", "Notification permission denied"), Toast.LENGTH_SHORT).show();
            return;
        }
        if (req != ASK_LOCAL || panelUrl == null) return;
        if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) {
            onSetup = false;
            clearOnLoad = true;
            web.loadUrl(panelUrl);
        } else {
            showNoPermission();
        }
    }

    /** Scollega del tutto: dimentica indirizzo, login, cookie e dati salvati del pannello. */
    private void forget() {
        prefs.edit().remove("url").remove("cookie").remove("push").remove("push_last").apply();
        EventJob.schedule(this, false);
        panelUrl = null;
        showingError = false;
        CookieManager.getInstance().removeAllCookies(null);
        CookieManager.getInstance().flush();
        WebStorage.getInstance().deleteAllData();
        web.clearCache(true);
        web.clearHistory();
        web.clearFormData();
        setupError = null;
        showSetup();
        Toast.makeText(this, t("Pannello scollegato", "Panel disconnected"), Toast.LENGTH_SHORT).show();
    }

    /* ---------- lingua e colore ---------- */
    private String lang() { return prefs.getString("lang", null); }
    private boolean en() { return "en".equals(lang()); }
    private String t(String it, String en) { return en() ? en : it; }
    private String accent() { String a = prefs.getString("accent", "red"); return HUES.containsKey(a) ? a : "red"; }
    private int hue() { return HUES.get(accent()); }
    private boolean night() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    /** Colore HSL (h in gradi, s e l da 0 a 1) in ARGB. */
    private static int hsl(float h, float s, float l) {
        float c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60f) % 2 - 1)), m = l - c / 2;
        float r, g, b;
        if (h < 60) { r = c; g = x; b = 0; } else if (h < 120) { r = x; g = c; b = 0; } else if (h < 180) { r = 0; g = c; b = x; }
        else if (h < 240) { r = 0; g = x; b = c; } else if (h < 300) { r = x; g = 0; b = c; } else { r = c; g = 0; b = x; }
        return 0xFF000000 | Math.round((r + m) * 255) << 16 | Math.round((g + m) * 255) << 8 | Math.round((b + m) * 255);
    }

    private void paintBackground() {
        int bg = night() ? hsl(hue(), .60f, .09f) : hsl(hue(), 1f, .945f);
        root.setBackgroundColor(bg);
        web.setBackgroundColor(bg);
        getWindow().getDecorView().setBackgroundColor(bg);
        if (Build.VERSION.SDK_INT >= 30 && getWindow().getInsetsController() != null) {
            int light = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(night() ? 0 : light, light);
        } else {
            View d = getWindow().getDecorView();
            d.setSystemUiVisibility(night() ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        }
    }

    private boolean isPanel(Uri u) {
        if (panelUrl == null) return false;
        Uri p = Uri.parse(panelUrl);
        return p.getHost() != null && p.getHost().equalsIgnoreCase(u.getHost())
                && p.getScheme().equals(u.getScheme()) && p.getPort() == u.getPort();
    }

    /** Ponte per la pagina: solo la schermata di configurazione può cambiare indirizzo. */
    class Bridge {
        /** Dalla schermata «Collega»: "" se va bene, altrimenti il messaggio d'errore da mostrare. */
        @JavascriptInterface
        public String setPanelUrl(String raw) {
            if (!onSetup) return t("Riapri la schermata dell'indirizzo e riprova", "Reopen the address screen and try again");
            String clean = normalize(raw);
            if (clean == null) return t("Indirizzo non valido. Esempio: http://192.168.1.10:8765", "Invalid address. Example: http://192.168.1.10:8765");
            prefs.edit().putString("url", clean).apply();
            runOnUiThread(() -> {
                panelUrl = clean;
                setupError = null;
                CookieManager.getInstance().flush();
                web.clearHistory();
                open(clean);
            });
            return "";
        }

        @JavascriptInterface
        public void openSetup() {
            runOnUiThread(PanelActivity.this::showSetup);
        }

        /** Notifiche sul telefono: stato attuale come JSON. */
        @JavascriptInterface
        public String notifyState() {
            return "{\"enabled\":" + prefs.getBoolean("push", false) + ",\"kinds\":[\""
                    + prefs.getString("push_kinds", "crash,stopped,health,update").replace(",", "\",\"") + "\"]}";
        }

        /** Accende/spegne le notifiche e sceglie i tipi. Ritorna "ok", "asking" (chiede il permesso) o "denied". */
        @JavascriptInterface
        public String notifySet(boolean on, String kinds) {
            if (onSetup || panelUrl == null) return "denied";
            prefs.edit().putString("push_kinds", kinds == null ? "" : kinds).apply();
            if (on && !prefs.getBoolean("push", false)) prefs.edit().putLong("push_last", -1).apply();
            if (on && Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, ASK_NOTIFY));
                return "asking";
            }
            prefs.edit().putBoolean("push", on).apply();
            EventJob.schedule(PanelActivity.this, on);
            if (on) new Thread(() -> { try { EventJob.check(getApplicationContext()); } catch (Exception ignored) { } }).start();
            return "ok";
        }

        /** Scollega l'app dal pannello (dimentica indirizzo e login). */
        @JavascriptInterface
        public void forgetPanel() {
            runOnUiThread(PanelActivity.this::forget);
        }

        @JavascriptInterface
        public void retry() {
            runOnUiThread(() -> { if (panelUrl != null) open(panelUrl); else showSetup(); });
        }

        @JavascriptInterface
        public void openAppSettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
                } catch (Exception ignored) { }
            });
        }

        @JavascriptInterface
        public String version() {
            return APP_VERSION;
        }

        @JavascriptInterface
        public String getLang() {
            return lang();
        }

        @JavascriptInterface
        public void setLang(String l) {
            if (!"it".equals(l) && !"en".equals(l)) return;
            prefs.edit().putString("lang", l).apply();
            if (onSetup) runOnUiThread(PanelActivity.this::showSetup);
        }

        @JavascriptInterface
        public String getAccent() {
            return accent();
        }

        @JavascriptInterface
        public void setAccent(String a) {
            if (!HUES.containsKey(a)) return;
            prefs.edit().putString("accent", a).apply();
            runOnUiThread(PanelActivity.this::paintBackground);
        }
    }

    private String style() {
        int h = hue();
        String acc = "hsl(" + h + " 100% 63%)";
        return "<meta name='viewport' content='width=device-width,initial-scale=1'><style>"
            + ":root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;"
            + "background:light-dark(hsl(" + h + " 100% 94.5%),hsl(" + h + " 60% 9%));color:light-dark(hsl(" + h + " 61% 18%),hsl(" + h + " 100% 95%));font:16px system-ui,sans-serif;text-align:center}"
            + ".c{padding:28px 22px;width:100%;max-width:380px;box-sizing:border-box}h1{font-size:26px;margin:16px 0 8px}p{opacity:.8;margin:0 0 20px}"
            + "input{width:100%;box-sizing:border-box;min-height:50px;padding:10px 14px;border-radius:12px;border:2px solid hsl(" + h + " 76% 84%);background:transparent;color:inherit;font-size:16px;margin-bottom:12px}"
            + "button,a.b{display:block;width:100%;padding:15px;border:0;border-radius:14px;background:" + acc + ";color:#fff;font-weight:800;font-size:16px;text-decoration:none;box-shadow:0 4px 0 hsl(" + h + " 61% 40%);margin-bottom:12px}"
            + ".s{background:light-dark(hsl(" + h + " 100% 91%),hsl(" + h + " 53% 19%));color:inherit;box-shadow:none}"
            + ".err{color:#ff5a5a;font-weight:700;opacity:1;margin:-4px 0 14px}"
            + ".k{width:96px;height:96px;margin:auto;background:linear-gradient(hsl(" + h + " 100% 68%) 0 38%,hsl(" + h + " 36% 43%) 38%);border-radius:4px}.off{filter:grayscale(.7)}</style>";
    }

    private String brand() {
        return "Astral Panel";
    }

    private static String html(String v) {
        return v == null ? "" : v.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("'", "&#39;").replace("\"", "&quot;");
    }

    private void showSetup() {
        onSetup = true;
        showingError = false;
        String html;
        if (lang() == null) {
            html = "<!DOCTYPE html><html><head>" + style() + "</head><body><div class='c'><div class='k'></div><h1>" + brand() + "</h1>"
                + "<p>Scegli la lingua &middot; Choose your language</p>"
                + "<button onclick=\"AstralApp.setLang('it')\">Italiano</button><button onclick=\"AstralApp.setLang('en')\">English</button></div></body></html>";
        } else {
            String cur = panelUrl == null ? "" : panelUrl.replaceAll("/$", "");
            html = "<!DOCTYPE html><html lang='" + lang() + "'><head>" + style() + "</head><body><form class='c' novalidate onsubmit='event.preventDefault();"
                + "var e=document.getElementById(\"e\"),r=AstralApp.setPanelUrl(document.getElementById(\"u\").value);e.textContent=r;e.hidden=!r'>"
                + "<div class='k'></div><h1>" + brand() + "</h1><p>" + t("Scrivi l'indirizzo del tuo pannello, quello che usi nel browser.", "Type your panel's address, the one you use in the browser.") + "</p>"
                + "<input id='u' type='text' inputmode='url' autocapitalize='off' autocorrect='off' spellcheck='false' autocomplete='url' placeholder='http://192.168.1.10:8765' value='" + html(cur) + "'>"
                + "<p id='e' class='err'" + (setupError == null ? " hidden" : "") + ">" + html(setupError) + "</p>"
                + "<button>" + t("Collega", "Connect") + "</button>"
                + (panelUrl != null ? "<button type='button' class='s' onclick='AstralApp.forgetPanel()'>" + t("Scollega questo pannello", "Disconnect this panel") + "</button>" : "")
                + "<p style='font-size:14px'>" + t("Pannello in casa? Usa http://, l'indirizzo della macchina e la porta (di solito 8765), con il telefono sulla stessa rete Wi-Fi.",
                    "Panel at home? Use http://, the machine's address and the port (usually 8765), with the phone on the same Wi-Fi.") + "</p>"
                + "<p style='font-size:14px'>" + t("Non hai ancora un pannello? Trovi le istruzioni su", "Don't have a panel yet? Instructions at") + " github.com/gigaastral/astral-panel</p><p style='font-size:13px;opacity:.6'>" + t("App", "App") + " v" + APP_VERSION + "</p></form></body></html>";
        }
        web.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", null);
    }

    private void showError(String why) {
        showingError = true;
        boolean local = panelUrl != null && isLocalHost(Uri.parse(panelUrl).getHost());
        String msg = why != null ? why : local
            ? t("Il pannello è in casa: il telefono deve essere sulla stessa rete Wi-Fi e la macchina del pannello deve essere accesa.",
                "The panel is at home: the phone must be on the same Wi-Fi and the panel's machine must be on.")
            : t("Controlla la connessione. Se la macchina del server &egrave; spenta, accendila dal sito del tuo hosting.",
                "Check your connection. If the server machine is off, turn it on from your hosting provider's website.");
        String html = "<!DOCTYPE html><html><head>" + style() + "</head><body><div class='c'><div class='k off'></div>"
            + "<h1>" + t("Pannello non raggiungibile", "Panel unreachable") + "</h1><p><b>" + html(panelUrl == null ? "" : panelUrl.replaceAll("/$", "")) + "</b></p><p>" + msg + "</p>"
            + "<button onclick='AstralApp.retry()'>" + t("Riprova", "Try again") + "</button>"
            + "<button class='s' onclick='AstralApp.openSetup()'>" + t("Cambia indirizzo", "Change address") + "</button>"
            + "<button class='s' onclick='AstralApp.forgetPanel()'>" + t("Scollega questo pannello", "Disconnect this panel") + "</button></div></body></html>";
        web.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", null);
    }

    private void showNoPermission() {
        showingError = true;
        onSetup = false;
        String html = "<!DOCTYPE html><html><head>" + style() + "</head><body><div class='c'><div class='k off'></div>"
            + "<h1>" + t("Serve un permesso", "Permission needed") + "</h1><p>"
            + t("Il pannello è nella tua rete di casa. Per raggiungerlo Android chiede il permesso «Dispositivi nelle vicinanze / rete locale».",
                "The panel is on your home network. To reach it, Android needs the «Nearby devices / local network» permission.") + "</p>"
            + "<button onclick='AstralApp.retry()'>" + t("Concedi il permesso", "Grant permission") + "</button>"
            + "<button class='s' onclick='AstralApp.openAppSettings()'>" + t("Apri le impostazioni dell'app", "Open app settings") + "</button>"
            + "<button class='s' onclick='AstralApp.openSetup()'>" + t("Cambia indirizzo", "Change address") + "</button></div></body></html>";
        web.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", null);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK_FILES && fileCallback != null) {
            Uri[] picked = WebChromeClient.FileChooserParams.parseResult(res, data);
            // il selettore di foto di Android restituisce i file in ClipData: parseResult li ignora
            if (picked == null && res == RESULT_OK && data != null && data.getClipData() != null) {
                android.content.ClipData cd = data.getClipData();
                picked = new Uri[cd.getItemCount()];
                for (int i = 0; i < picked.length; i++) picked[i] = cd.getItemAt(i).getUri();
            }
            fileCallback.onReceiveValue(picked);
            fileCallback = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        if (onSetup && panelUrl != null && lang() != null) {
            open(panelUrl);
            return;
        }
        web.evaluateJavascript(
            "(function(){var s=document.getElementById('sheet');if(s&&s.classList.contains('open')){s.classList.remove('open');return 1}return 0})()",
            r -> {
                if ("1".equals(r)) return;
                if (web.canGoBack() && !showingError) web.goBack();
                else if (showingError || panelUrl == null) moveTaskToBack(true);
                else askLeave();
            });
    }

    /** Indietro dalla prima pagina del pannello: uscire, cambiare indirizzo o scollegarsi (funziona con qualsiasi pannello). */
    private void askLeave() {
        String[] items = {t("Esci dall'app", "Leave the app"), t("Cambia indirizzo del pannello", "Change panel address"), t("Scollega questo pannello", "Disconnect this panel")};
        new AlertDialog.Builder(this)
            .setTitle(panelUrl.replaceAll("/$", ""))
            .setItems(items, (d, which) -> {
                if (which == 0) moveTaskToBack(true);
                else if (which == 1) showSetup();
                else forget();
            })
            .setNegativeButton(t("Annulla", "Cancel"), null)
            .show();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        // tornando nell'app dopo un errore (o dopo aver dato il permesso dalle impostazioni) riprova da sola
        if (showingError && panelUrl != null && !needsLocalPermission(panelUrl)) open(panelUrl);
    }

    @Override
    protected void onPause() {
        CookieManager.getInstance().flush();
        web.onPause();
        super.onPause();
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        paintBackground();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (!onSetup) web.saveState(out);
    }
}

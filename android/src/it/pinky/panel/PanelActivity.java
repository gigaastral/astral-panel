package it.pinky.panel;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.util.HashMap;
import java.util.Map;

/** Pinky Panel: il pannello dei server Minecraft in un'app Android. Funziona con qualsiasi pannello. */
public class PanelActivity extends Activity {
    private static final int PICK_FILES = 7;
    private static final Map<String, Integer> HUES = new HashMap<>();
    static {
        HUES.put("pink", 333); HUES.put("lilac", 272); HUES.put("sky", 205);
        HUES.put("mint", 160); HUES.put("peach", 16); HUES.put("cherry", 350);
    }
    private static final String[] ALIASES = {".MainActivity", ".NotPinky", ".NonPinky"};

    private WebView web;
    private FrameLayout root;
    private SharedPreferences prefs;
    private String panelUrl;
    private volatile boolean onSetup = false;
    private boolean showingError = false;
    private ValueCallback<Uri[]> fileCallback;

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
        s.setUserAgentString(s.getUserAgentString() + " PinkyPanelApp/2.1");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.addJavascriptInterface(new Bridge(), "PinkyApp");

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    startActivityForResult(p.createIntent().putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true), PICK_FILES);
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
                if (req.isForMainFrame() && !onSetup) showError();
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                CookieManager.getInstance().flush();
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
        else if (state != null) web.restoreState(state);
        else web.loadUrl(panelUrl);
    }

    /* ---------- lingua e colore ---------- */
    private String lang() { return prefs.getString("lang", null); }
    private boolean en() { return "en".equals(lang()); }
    private String t(String it, String en) { return en() ? en : it; }
    private String accent() { String a = prefs.getString("accent", "pink"); return HUES.containsKey(a) ? a : "pink"; }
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

    /** Quale ingresso del launcher deve essere attivo: rosa = "Pinky Panel", altrimenti "(not)"/"(non)". */
    private void applyLauncherName() {
        String want = "pink".equals(accent()) ? ALIASES[0] : en() ? ALIASES[1] : ALIASES[2];
        PackageManager pm = getPackageManager();
        for (String a : ALIASES) {
            ComponentName cn = new ComponentName(this, getPackageName() + a);
            int state = a.equals(want) ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED;
            try {
                if (pm.getComponentEnabledSetting(cn) != state)
                    pm.setComponentEnabledSetting(cn, state, PackageManager.DONT_KILL_APP);
            } catch (Exception ignored) { }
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
        @JavascriptInterface
        public void setPanelUrl(String raw) {
            if (!onSetup) return;
            String u = raw == null ? "" : raw.trim();
            if (u.isEmpty()) return;
            if (!u.startsWith("http://") && !u.startsWith("https://")) u = "https://" + u;
            Uri parsed = Uri.parse(u);
            if (parsed.getHost() == null || parsed.getHost().isEmpty()) return;
            String clean = parsed.getScheme() + "://" + parsed.getHost() + (parsed.getPort() > 0 ? ":" + parsed.getPort() : "") + "/";
            prefs.edit().putString("url", clean).apply();
            runOnUiThread(() -> {
                panelUrl = clean;
                onSetup = false;
                web.clearHistory();
                web.loadUrl(clean);
            });
        }

        @JavascriptInterface
        public void openSetup() {
            runOnUiThread(PanelActivity.this::showSetup);
        }

        @JavascriptInterface
        public String version() {
            return "2.1.0";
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
            + ".k{width:96px;height:96px;margin:auto;background:linear-gradient(hsl(" + h + " 100% 68%) 0 38%,hsl(" + h + " 36% 43%) 38%);border-radius:4px}.off{filter:grayscale(.7)}</style>";
    }

    private String brand() {
        return "pink".equals(accent()) ? "Pinky Panel" : t("(non) Pinky Panel", "(not) Pinky Panel");
    }

    private void showSetup() {
        onSetup = true;
        String html;
        if (lang() == null) {
            html = "<!DOCTYPE html><html><head>" + style() + "</head><body><div class='c'><div class='k'></div><h1>" + brand() + "</h1>"
                + "<p>Scegli la lingua &middot; Choose your language</p>"
                + "<button onclick=\"PinkyApp.setLang('it')\">Italiano</button><button onclick=\"PinkyApp.setLang('en')\">English</button></div></body></html>";
        } else {
            String cur = panelUrl == null ? "" : panelUrl.replaceAll("/$", "");
            html = "<!DOCTYPE html><html lang='" + lang() + "'><head>" + style() + "</head><body><form class='c' onsubmit='event.preventDefault();PinkyApp.setPanelUrl(document.getElementById(\"u\").value)'>"
                + "<div class='k'></div><h1>" + brand() + "</h1><p>" + t("Scrivi l'indirizzo del tuo pannello, quello che usi nel browser.", "Type your panel's address, the one you use in the browser.") + "</p>"
                + "<input id='u' type='url' inputmode='url' autocapitalize='off' autocomplete='url' placeholder='" + t("https://mioserver.it", "https://myserver.com") + "' value='" + cur.replace("'", "") + "' required>"
                + "<button>" + t("Collega", "Connect") + "</button>"
                + "<p style='font-size:14px'>" + t("Non hai ancora un pannello? Trovi le istruzioni su", "Don't have a panel yet? Instructions at") + " github.com/gigaastral/pinky-panel</p></form></body></html>";
        }
        web.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", null);
    }

    private void showError() {
        showingError = true;
        String html = "<!DOCTYPE html><html><head>" + style() + "</head><body><div class='c'><div class='k off'></div>"
            + "<h1>" + t("Pannello non raggiungibile", "Panel unreachable") + "</h1><p>"
            + t("Controlla la connessione. Se la macchina del server &egrave; spenta, accendila dal sito del tuo hosting.",
                "Check your connection. If the server machine is off, turn it on from your hosting provider's website.") + "</p>"
            + "<a class='b' href='" + panelUrl + "'>" + t("Riprova", "Try again") + "</a><button class='s' onclick='PinkyApp.openSetup()'>"
            + t("Cambia indirizzo", "Change address") + "</button></div></body></html>";
        web.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", null);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK_FILES && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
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
            onSetup = false;
            web.loadUrl(panelUrl);
            return;
        }
        web.evaluateJavascript(
            "(function(){var s=document.getElementById('sheet');if(s&&s.classList.contains('open')){s.classList.remove('open');return 1}return 0})()",
            r -> {
                if ("1".equals(r)) return;
                if (web.canGoBack() && !showingError) web.goBack();
                else moveTaskToBack(true);
            });
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (showingError && panelUrl != null) web.loadUrl(panelUrl);
    }

    @Override
    protected void onPause() {
        CookieManager.getInstance().flush();
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onStop() {
        super.onStop();
        // Il nome nel launcher si cambia quando l'app va in secondo piano, così non interrompe niente.
        applyLauncherName();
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

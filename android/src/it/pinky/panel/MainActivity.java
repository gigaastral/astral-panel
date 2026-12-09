package it.pinky.panel;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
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

/** Pinky Panel: il pannello dei server Minecraft in un'app Android. Funziona con qualsiasi pannello. */
public class MainActivity extends Activity {
    private static final int PICK_FILES = 7;
    private WebView web;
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

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.pinkBg));
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.pinkBg));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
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
        s.setUserAgentString(s.getUserAgentString() + " PinkyPanelApp/2.0");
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
                Toast.makeText(this, "Scarico " + name + " nella cartella Download", Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, "Download non riuscito", Toast.LENGTH_SHORT).show();
            }
        });

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }

        if (panelUrl == null) showSetup();
        else if (state != null) web.restoreState(state);
        else web.loadUrl(panelUrl);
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
            runOnUiThread(MainActivity.this::showSetup);
        }

        @JavascriptInterface
        public String version() {
            return "2.0.0";
        }
    }

    private static final String STYLE = "<meta name='viewport' content='width=device-width,initial-scale=1'><style>"
        + ":root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;"
        + "background:light-dark(#ffe3ee,#24091a);color:light-dark(#4a1230,#ffe6f1);font:16px system-ui,sans-serif;text-align:center}"
        + ".c{padding:28px 22px;width:100%;max-width:380px;box-sizing:border-box}h1{font-size:26px;margin:16px 0 8px}p{opacity:.8;margin:0 0 20px}"
        + "input{width:100%;box-sizing:border-box;min-height:50px;padding:10px 14px;border-radius:12px;border:2px solid #f5b8d2;background:transparent;color:inherit;font-size:16px;margin-bottom:12px}"
        + "button,a.b{display:block;width:100%;padding:15px;border:0;border-radius:14px;background:#ff4f9a;color:#fff;font-weight:800;font-size:16px;text-decoration:none;box-shadow:0 4px 0 #b02a66;margin-bottom:12px}"
        + ".s{background:light-dark(#ffd0e3,#4a1736);color:inherit;box-shadow:none}"
        + ".k{width:96px;height:96px;margin:auto;background:linear-gradient(#ff5fa2 0 38%,#964669 38%);border-radius:4px}.off{filter:grayscale(.7)}</style>";

    private void showSetup() {
        onSetup = true;
        String cur = panelUrl == null ? "" : panelUrl.replaceAll("/$", "");
        String html = "<!DOCTYPE html><html><head>" + STYLE + "</head><body><form class='c' onsubmit='event.preventDefault();PinkyApp.setPanelUrl(document.getElementById(\"u\").value)'>"
            + "<div class='k'></div><h1>Pinky Panel</h1><p>Scrivi l'indirizzo del tuo pannello, quello che usi nel browser.</p>"
            + "<input id='u' type='url' inputmode='url' autocapitalize='off' autocomplete='url' placeholder='https://mioserver.it' value='" + cur.replace("'", "") + "' required>"
            + "<button>Collega</button><p style='font-size:14px'>Non hai ancora un pannello? Trovi le istruzioni su github.com/gigaastral/pinky-panel</p></form></body></html>";
        web.loadDataWithBaseURL("about:blank", html, "text/html", "utf-8", null);
    }

    private void showError() {
        showingError = true;
        String html = "<!DOCTYPE html><html><head>" + STYLE + "</head><body><div class='c'><div class='k off'></div>"
            + "<h1>Pannello non raggiungibile</h1><p>Controlla la connessione. Se la macchina del server &egrave; spenta, accendila dal sito del tuo hosting.</p>"
            + "<a class='b' href='" + panelUrl + "'>Riprova</a><button class='s' onclick='PinkyApp.openSetup()'>Cambia indirizzo</button></div></body></html>";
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
        if (onSetup && panelUrl != null) {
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
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (!onSetup) web.saveState(out);
    }
}

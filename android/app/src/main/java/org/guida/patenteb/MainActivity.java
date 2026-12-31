/* Guida Android edition. SPDX-License-Identifier: AGPL-3.0-or-later */
package org.guida.patenteb;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Only the local, network-blocked study WebView receives StudyBridge. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    // New local asset namespace on upgrade, including every relative script and stylesheet.
    private static final String ASSETS = "/v9/";
    private static final String ENTRY = "https://" + HOST + ASSETS + "index.html";
    private static final int EXPORT = 90, IMPORT = 91, FORM = 92, PACK = 93, RULES = 94, LIMIT = 15000000;
    private static final String DATA = "progress";
    private static boolean studyStoreUncertain; // protected by MainActivity.class
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private WebView web;
    private FrameLayout frame;
    private VideoLinks links;
    private SharedPreferences prefs;
    private TextToSpeech speaker;
    private boolean voiceReady, loaded, pickerOpen, journeyPrivate, pilotPrivate;
    private volatile PilotBridge pilot;
    private String nextShortcut = "", pendingExport, requestedSpeech;
    private float requestedSpeed;
    private volatile String pendingImport;

    @Override @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("Guida", MODE_PRIVATE);
        frame = new FrameLayout(this);
        web = new WebView(this);
        links = new VideoLinks(this);
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets pad = insets.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(pad.left, pad.top, pad.right, pad.bottom);
                return WindowInsets.CONSUMED;
            });
            frame.requestApplyInsets();
        }
        colors(prefs.getBoolean("dark", false));
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }

        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setGeolocationEnabled(false);
        settings.setJavaScriptEnabled(true);
        settings.setDefaultTextEncodingName("UTF-8");
        web.setWebViewClient(new LocalContent());
        web.addJavascriptInterface(new StudyBridge(), "GuidaAndroid");
        // A separate debug-only variant supplies this resource and permission. The
        // normal/manual APK has neither and never registers the native network bridge.
        int endpointId=getResources().getIdentifier("guida_sync_pilot_endpoint","string",getPackageName());
        if (endpointId!=0 && (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE)!=0 &&
            checkSelfPermission(android.Manifest.permission.INTERNET)==android.content.pm.PackageManager.PERMISSION_GRANTED) {
            String origin=getString(endpointId);
            if(PilotPolicy.endpoint(origin)){
                WebView.setWebContentsDebuggingEnabled(false);
                pilot=new PilotBridge(origin,(id,payload)->runOnUiThread(()->{
                    if(!isDestroyed())js("window.guidaPilotReply("+id+","+
                            (payload==null?"null":"'" +payload+"'")+")");
                }));
                web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
                web.addJavascriptInterface(pilot,"GuidaNativeSync");
            }
        }
        if (state == null) nextShortcut = shortcut(getIntent());
        web.loadUrl(ENTRY);
    }

    private void colors(boolean dark) {
        int c = Color.parseColor(dark ? "#10191E" : "#F4F7F8");
        frame.setBackgroundColor(c);
        if(web!=null) web.setBackgroundColor(c);
        getWindow().setNavigationBarColor(c);
        getWindow().setStatusBarColor(c);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController control = getWindow().getInsetsController();
            int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
                       WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (control != null) control.setSystemBarsAppearance(dark ? 0 : mask, mask);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(dark ? 0 :
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    private String shortcut(Intent intent) {
        String a = intent == null ? null : intent.getAction();
        if ("org.guida.patenteb.EXAM".equals(a)) return "exam";
        if ("org.guida.patenteb.WORDS".equals(a)) return "words";
        if ("org.guida.patenteb.LESSONS".equals(a)) return "lessons";
        return "";
    }

    private void openShortcut() {
        if (loaded && !nextShortcut.isEmpty()) {
            js("guidaShortcut('" + nextShortcut + "')");
            nextShortcut = "";
        }
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        nextShortcut = shortcut(intent);
        openShortcut();
    }

    private void js(String script) {
        if (web != null && loaded && ENTRY.equals(web.getUrl())) web.evaluateJavascript(script, null);
    }

    private void goBack() {
        if (web == null || !loaded) { moveTaskToBack(true); return; }
        web.evaluateJavascript("guidaBack()", result -> {
            if (!"true".equals(result)) moveTaskToBack(true);
        });
    }

    // Only the pre-33 platform calls this fallback. onCreate registers the API 33+
    // dispatcher directly. Both paths dismiss the same lesson, dialog or journey.
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed() {
        if (Build.VERSION.SDK_INT < 33) goBack();
        else super.onBackPressed();
    }
    @Override protected void onResume() {
        super.onResume();
        if(pilot!=null)pilot.resume();
        if (web != null) web.onResume();
        js("guidaResume()");
    }
    @Override protected void onPause() {
        requestedSpeech = null;
        if (speaker != null) speaker.stop();
        if (pilot != null) {
            // Cancel in-flight transport: a mutation may already have reached the relay.
            pilot.pause();
            js("GuidaAndroidSync.pause()");
        }
        if (web != null) web.onPause();
        super.onPause();
    }
    @Override protected void onDestroy() {
        loaded = false;
        if (speaker != null) { speaker.stop(); speaker.shutdown(); speaker = null; }
        worker.shutdown();
        if(pilot!=null){pilot.close();pilot=null;}
        if (web != null) {
            web.removeJavascriptInterface("GuidaAndroid");
            web.removeJavascriptInterface("GuidaNativeSync");
            frame.removeView(web);
            web.destroy(); web = null;
        }
        super.onDestroy();
    }
    private void tell(String text) {
        if (!isDestroyed()) Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }

    private static boolean local(Uri u) {
        return "https".equals(u.getScheme()) && HOST.equals(u.getAuthority());
    }
    private static WebResourceResponse error() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private static String mime(String filename) {
        if (filename.endsWith(".pdf")) return "application/pdf";
        if (filename.endsWith(".js")) return "application/javascript";
        if (filename.endsWith(".html")) return "text/html";
        if (filename.endsWith(".json")) return "application/json";
        if (filename.endsWith(".css")) return "text/css";
        if (filename.endsWith(".webp")) return "image/webp";
        if (filename.endsWith(".png")) return "image/png";
        if (filename.endsWith(".svg")) return "image/svg+xml";
        if (filename.endsWith(".woff2")) return "font/woff2";
        return "text/plain";
    }
    private final class LocalContent extends WebViewClient {
        @Override public boolean onRenderProcessGone(WebView view,android.webkit.RenderProcessGoneDetail detail) {
            if(view!=web)return true;
            loaded=false;
            if(pilot!=null){pilot.close();pilot=null;}
            pilotPrivate=false;updatePrivateFlags();
            frame.removeView(view);web=null;view.destroy();
            if(isFinishing()||isDestroyed()) return true;
            android.widget.LinearLayout panel=new android.widget.LinearLayout(MainActivity.this);
            panel.setOrientation(android.widget.LinearLayout.VERTICAL);
            panel.setGravity(android.view.Gravity.CENTER);
            panel.setBackgroundColor(Color.WHITE);
            android.widget.Button retry=new android.widget.Button(MainActivity.this);
            retry.setText("Android WebView stopped / WebView interrotto. Retry / Riprova");
            retry.setOnClickListener(v -> recreate());panel.addView(retry);
            if(prefs.contains(DATA)){
                android.widget.Button export=new android.widget.Button(MainActivity.this);
                export.setText("Study backup / Backup studio");
                export.setOnClickListener(v -> chooseFile(EXPORT,prefs.getString(DATA,"")));
                panel.addView(export);
            }
            frame.addView(panel,new FrameLayout.LayoutParams(-1,-1));return true;
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String path = url.getEncodedPath();
            if (!local(url) || !"GET".equals(request.getMethod()) || path == null || !path.startsWith(ASSETS)) return error();
            path = path.substring(ASSETS.length());
            if (!path.matches("(?:(?:data|assets|legal)/)?[A-Za-z0-9_-]+\\.[A-Za-z0-9]+")) return error();
            String type = mime(path);
            try {
                InputStream stream = getAssets().open(path);
                String charset = "application/pdf".equals(type) || type.startsWith("image/") || type.startsWith("font/") ? null : "UTF-8";
                HashMap<String,String> headers = new HashMap<>();
                headers.put("X-Content-Type-Options","nosniff");
                headers.put("Cache-Control","no-store");
                return new WebResourceResponse(type, charset, 200, "OK", headers, stream);
            } catch (IOException ex) { return error(); }
        }
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (ENTRY.equals(url.toString())) return false;
            if (request.isForMainFrame() && request.hasGesture() && LessonTarget.PLAYLIST.equals(url.toString())) {
                if (!LessonTarget.playlist().launch(false, links)) tell("Unable to open the YouTube playlist.");
                return true;
            }
            if (request.isForMainFrame() && request.hasGesture() && url.toString().matches("tel:[0-9+]{5,16}|mailto:[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+")) {
                try { startActivity(new Intent("tel".equals(url.getScheme())?Intent.ACTION_DIAL:Intent.ACTION_SENDTO,url)); }
                catch(ActivityNotFoundException ex){tell("No compatible app / Nessuna app compatibile");}
                return true;
            }
            if (request.isForMainFrame() && request.hasGesture() && "https".equals(url.getScheme()) &&
                ("github.com".equals(url.getAuthority()) || "www.ilportaledellautomobilista.it".equals(url.getAuthority()) ||
                 "creativecommons.org".equals(url.getAuthority()) || java.util.Arrays.asList("aci.gov.it", "commissionemedicalocale.asst-santipaolocarlo.it", "eur-lex.europa.eu", "mit.gov.it", "www.asst-fbf-sacco.it", "www.autoscuolaspagnoletto.it", "www.cosmilano.it", "www.dgtno.it", "www.gazzettaufficiale.it", "www.ilportaledellautomobilista.it", "www.mit.gov.it", "www.normattiva.it").contains(url.getAuthority()))) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE)); }
                catch (ActivityNotFoundException ex) { tell("Install a browser to open this reference."); }
            }
            return true;
        }
    }

    /** Only explicit user actions can open Android's save or open document chooser. */
    private void chooseFile(int code, String json) {
        if (pickerOpen || isDestroyed()) return;
        boolean pdf=code==FORM||code==PACK, write=pdf||code==EXPORT;
        Intent intent = new Intent(write ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(pdf?"application/pdf":code == EXPORT ? "application/json" : "*/*");
        if (write) {
            pendingExport = json;
            String date = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
            intent.putExtra(Intent.EXTRA_TITLE, pdf?(code==FORM?"TT2112-":"Guida-kit-")+date+".pdf":"Guida-" + date + ".json");
        }
        try {
            pickerOpen = true;
            startActivityForResult(intent, code);
        } catch (ActivityNotFoundException ex) {
            pickerOpen = false; pendingExport = null;
            tell("No document picker is available on this device.");
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent result) {
        super.onActivityResult(requestCode, resultCode, result);
        if (requestCode < EXPORT || requestCode > RULES) return;
        pickerOpen = false;
        String snapshot = pendingExport;
        pendingExport = null;
        if (resultCode != RESULT_OK || result == null) return;
        Uri uri = result.getData();
        if (uri == null || !"content".equals(uri.getScheme())) { tell("Please choose a document."); return; }
        worker.execute(() -> {
            try {
                if (requestCode == EXPORT || requestCode == FORM || requestCode == PACK) {
                    if (snapshot == null) throw new IOException("Session closed");
                    try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                        if (out == null) throw new IOException();
                        out.write(requestCode==EXPORT?snapshot.getBytes(StandardCharsets.UTF_8):android.util.Base64.decode(snapshot,android.util.Base64.NO_WRAP));
                    }
                    runOnUiThread(() -> tell(requestCode==EXPORT?"Guida progress exported.":"PDF saved / PDF salvato"));
                } else {
                    try (InputStream in = getContentResolver().openInputStream(uri);
                         ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                        if (in == null) throw new IOException();
                        byte[] chunk = new byte[16384];
                        int n;
                        while ((n = in.read(chunk)) != -1) {
                            if (bytes.size() + n > LIMIT) throw new IOException("Too large");
                            bytes.write(chunk, 0, n);
                        }
                        pendingImport = bytes.toString("UTF-8");
                    }
                    runOnUiThread(() -> js(requestCode==RULES?"Journey.importRules()":"guidaImport()"));
                }
            } catch (IOException | RuntimeException e) {
                runOnUiThread(() -> tell(requestCode>=FORM?"File error / Errore file":requestCode == IMPORT ?
                    "Could not read the backup. Choose a file under 15 MB." :
                    "Could not save this backup. Try a different location."));
            }
        });
    }

    private static boolean isItalianOffline(Voice v) {
        return v != null && v.getLocale() != null && "it".equals(v.getLocale().getLanguage())
            && !v.isNetworkConnectionRequired() && (v.getFeatures() == null ||
                !v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED));
    }
    private void speak(String text, float speed) {
        if (isDestroyed() || text == null || text.trim().isEmpty() || text.length() > 3500) return;
        requestedSpeech = text;
        requestedSpeed = Math.max(.55f, Math.min(1.3f, speed));
        if (speaker != null) { if (voiceReady) pronounce(); return; }
        speaker = new TextToSpeech(this, result -> frame.post(() -> {
            if (speaker == null || isDestroyed()) return;
            try {
                if (result == TextToSpeech.SUCCESS && speaker.setLanguage(Locale.ITALY) >= 0) {
                    if (isItalianOffline(speaker.getVoice())) { voiceReady = true; pronounce(); return; }
                    Set<Voice> voices = speaker.getVoices();
                    if (voices != null) for (Voice v : voices) {
                        if (isItalianOffline(v) && speaker.setVoice(v) == TextToSpeech.SUCCESS) {
                            voiceReady = true; pronounce(); return;
                        }
                    }
                    Voice current = speaker.getVoice();
                    if (isItalianOffline(current)) {
                        voiceReady = true; pronounce(); return;
                    }
                }
            } catch (RuntimeException ignored) { /* Device speech services vary. */ }
            speaker.shutdown(); speaker = null; requestedSpeech = null; voiceReady = false;
            tell("Install an offline Italian voice in Android’s text-to-speech settings.");
        }));
    }
    private void pronounce() {
        if (requestedSpeech == null) return;
        speaker.setSpeechRate(requestedSpeed);
        if (speaker.speak(requestedSpeech, TextToSpeech.QUEUE_FLUSH, null, "guida-it") == TextToSpeech.ERROR)
            tell("Check the Italian voice in Android’s text-to-speech settings.");
        requestedSpeech = null;
    }

    private void updatePrivateFlags(){
        if(journeyPrivate||pilotPrivate)getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }

    /** No arbitrary paths, URLs or JavaScript are accepted by this bridge. */
    public final class StudyBridge {
        private final JourneyStore vault=new JourneyStore(MainActivity.this);
        @JavascriptInterface public String getJourney(){return vault.read();}
        @JavascriptInterface public boolean saveJourney(String data){return vault.save(data);}
        @JavascriptInterface public boolean eraseJourney(){return vault.erase();}
        @JavascriptInterface public void readRules(){runOnUiThread(() -> chooseFile(RULES,null));}
        @JavascriptInterface public void savePdf(String pdf, boolean form){
            if(pdf!=null && pdf.length()<LIMIT && pdf.startsWith("JVBER"))
                runOnUiThread(() -> chooseFile(form?FORM:PACK,pdf));
            else runOnUiThread(() -> tell("PDF error / Errore PDF"));
        }
        @JavascriptInterface public void privateScreen(boolean secure) {
            runOnUiThread(() -> {
                journeyPrivate=secure;updatePrivateFlags();
            });
        }
        @JavascriptInterface public void pilotScreen(boolean secure) {
            if(pilot!=null)runOnUiThread(()->{pilotPrivate=secure;updatePrivateFlags();});
        }
        @JavascriptInterface public void remind(long when) {
            if(when<0 || when>7258118400000L)return;
            runOnUiThread(() -> {
                Intent i=new Intent(Intent.ACTION_INSERT,android.provider.CalendarContract.Events.CONTENT_URI);
                i.putExtra(android.provider.CalendarContract.EXTRA_EVENT_ALL_DAY,true);
                i.putExtra(android.provider.CalendarContract.EXTRA_EVENT_BEGIN_TIME,when);
                i.putExtra(android.provider.CalendarContract.EXTRA_EVENT_END_TIME,when+86400000L);
                i.putExtra(android.provider.CalendarContract.Events.TITLE,"Guida · Patente B");
                try { startActivity(i); }
                catch(ActivityNotFoundException ex){tell("No calendar app / Calendario non disponibile");}
            });
        }
        @JavascriptInterface public boolean openVideo(int lesson, int chapter, boolean browser, int token) {
            LessonTarget dest = links.target(lesson, chapter);
            if (dest == null) return false;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                if (!dest.launch(browser, links)) js("guidaVideoFailure(" + token + ")");
            });
            return true;
        }
        @JavascriptInterface public boolean openPlaylist(boolean browser) {
            runOnUiThread(() -> {
                if (!isFinishing() && !isDestroyed() && !LessonTarget.playlist().launch(browser, links))
                    tell(browser ? "No browser could open this playlist. Select YouTube." : "Unable to open YouTube.");
            });
            return true;
        }
        // Called only under MainActivity.class on the WebView bridge thread. apply()
        // updates the in-memory map before disk, so force-stop can lose an acknowledged
        // exam answer/navigation. A changed snapshot is acknowledged only after commit.
        private boolean persistStudy(String value) {
            String prior=prefs.getString(DATA, "");
            boolean hadPrior=prefs.contains(DATA);
            if(!studyStoreUncertain && hadPrior && value.equals(prior))return true;
            if(prefs.edit().putString(DATA,value).commit()){
                studyStoreUncertain=false;
                return true;
            }
            // commit can change the memory copy even if the disk write fails. Restore
            // the previous snapshot, report failure, and retry even unchanged data if
            // rollback also failed. JS retains its live state and offers export.
            SharedPreferences.Editor rollback=prefs.edit();
            if(hadPrior)rollback.putString(DATA,prior);else rollback.remove(DATA);
            studyStoreUncertain=!rollback.commit();
            return false;
        }
        @JavascriptInterface public String getProgress() { return prefs.getString(DATA, ""); }
        @JavascriptInterface public boolean saveProgress(String value) {
            if (value == null || value.length() > LIMIT) return false;
            synchronized(MainActivity.class){return persistStudy(value);}
        }
        @JavascriptInterface public boolean replaceProgressForSync(String expected,String value) {
            PilotBridge active=pilot;
            if(active==null||!active.isForeground()||expected==null||value==null||expected.length()>LIMIT||value.length()>LIMIT)return false;
            synchronized(MainActivity.class){
                if(!active.isForeground()||!expected.equals(prefs.getString(DATA,"")))return false;
                return persistStudy(value);
            }
        }
        @JavascriptInterface public void ready() {
            runOnUiThread(() -> { if (!isDestroyed()) { loaded = true; openShortcut(); } });
        }
        @JavascriptInterface public void screen(boolean dark, boolean timed) {
            runOnUiThread(() -> {
                if (isDestroyed()) return;
                if (prefs.getBoolean("dark", false) != dark) {
                    prefs.edit().putBoolean("dark", dark).apply();
                    colors(dark);
                }
                if (timed) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
        @JavascriptInterface public void sayItalian(String text, float rate) {
            runOnUiThread(() -> speak(text, rate));
        }
        @JavascriptInterface public void silence() {
            runOnUiThread(() -> { requestedSpeech = null; if (speaker != null) speaker.stop(); });
        }
        @JavascriptInterface public void exportProgress(String snapshot) {
            if (snapshot != null && snapshot.length() <= LIMIT) runOnUiThread(() -> chooseFile(EXPORT, snapshot));
        }
        @JavascriptInterface public void requestImport() { runOnUiThread(() -> chooseFile(IMPORT, null)); }
        @JavascriptInterface public String readImport() {
            String result = pendingImport; pendingImport = null; return result;
        }
    }
}

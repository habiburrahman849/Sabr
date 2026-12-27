package local.sabr.reset;

import android.app.*;
import android.content.*;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public class Main extends Activity {
    private WebView web;
    private SharedPreferences prefs;
    private boolean authenticating, locked;
    private FrameLayout root;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        prefs = getSharedPreferences("private", MODE_PRIVATE);
        root = new FrameLayout(this);
        root.setBackgroundColor(0xff104940);
        root.setOnApplyWindowInsetsListener((v,i) -> {
            v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),
                         i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
            return i;
        });
        setContentView(root);
        locked = prefs.getBoolean("lock",false);
        if (!locked) showApp();
        Reminders.schedule(this);
    }

    private void showApp() {
        locked = false;
        root.removeAllViews();
        if (web == null) {
            web = new WebView(this);
            web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
            WebSettings s = web.getSettings();
            s.setJavaScriptEnabled(true);
            s.setAllowFileAccess(false);
            s.setAllowContentAccess(false);
            s.setBlockNetworkLoads(true);
            s.setCacheMode(WebSettings.LOAD_NO_CACHE);
            // Serve only bundled assets. No external navigation or user HTML.
            web.setWebViewClient(new WebViewClient(){
                @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){return true;}
                @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r){
                    String path = r.getUrl().getPath();
                    if ("sabr.invalid".equals(r.getUrl().getHost()) && path != null &&
                        path.matches("/[a-z]+[.](html|css|js|svg)")) {
                        String type = path.endsWith("js")?"application/javascript":path.endsWith("svg")?
                            "image/svg+xml":path.endsWith("css")?"text/css":"text/html";
                        try { return new WebResourceResponse(type,"UTF-8",getAssets().open(path.substring(1))); }
                        catch(Exception ignored){}
                    }
                    return new WebResourceResponse("text/plain","UTF-8",null);
                }
            });
            web.addJavascriptInterface(new Bridge(),"Phone");
            web.loadUrl("https://sabr.invalid/index.html");
        }
        root.addView(web);
        web.onResume();
    }

    @Override protected void onResume(){
        super.onResume();
        if (locked && !authenticating) {
            Intent intent = getSystemService(KeyguardManager.class)
                .createConfirmDeviceCredentialIntent("Unlock Sabr","Confirm your device lock");
            if(intent == null){ finish(); return; }
            authenticating = true;
            startActivityForResult(intent,42);
        } else if (!locked && web != null) {
            web.onResume();
            web.evaluateJavascript("window.refreshDay && refreshDay()",null);
        }
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request == 42){
            authenticating = false;
            if(result == RESULT_OK) showApp(); else finish();
        }
    }
    @Override protected void onStop(){
        if(web != null) web.onPause();
        if(prefs.getBoolean("lock",false)){
            locked = true;
            root.removeAllViews();
        }
        super.onStop();
    }
    @Override public void onBackPressed(){
        if(locked || web == null) finish();
        else web.evaluateJavascript("window.backHome && backHome()",v->{if(!"true".equals(v)) finish();});
    }
    @Override protected void onDestroy(){
        root.removeAllViews();
        if(web!=null) web.destroy();
        super.onDestroy();
    }
    public class Bridge {
        @JavascriptInterface public String read(){
            try{return Vault.open(prefs.getString("recordsV2",prefs.getString("data","")));}
            catch(Exception ex){return "{\"unreadable\":true}";}
        }
        @JavascriptInterface public boolean dark(){
            return (getResources().getConfiguration().uiMode & 48)==32;
        }
        @JavascriptInterface public boolean isLocked(){return prefs.getBoolean("lock",false);}
        @JavascriptInterface public boolean setLock(boolean on){
            if(on && !getSystemService(KeyguardManager.class).isDeviceSecure()) return false;
            return prefs.edit().putBoolean("lock",on).commit();
        }
        @JavascriptInterface public boolean save(String data){
            try{
                JSONObject obj = new JSONObject(data);
                String timers = obj.getJSONObject("timers").toString();
                boolean changed = !timers.equals(prefs.getString("timers",""));
                // Verify the encrypted candidate before committing. Retire legacy data only after success.
                String sealed=Vault.seal(data);
                if(obj.getInt("version")!=2 || !data.equals(Vault.open(sealed)))return false;
                boolean blocked=obj.getJSONObject("profile").optBoolean("restricted");
                if(prefs.getBoolean("restricted",false) && !blocked)return false;
                boolean ok=prefs.edit().putString("recordsV2",sealed)
                    .putBoolean("restricted",blocked).putString("timers",timers).commit();
                if(!ok)return false;
                if(prefs.contains("data"))prefs.edit().remove("data").commit();
                if(obj.optString("badge").isEmpty()) prefs.edit().remove("seen").apply();
                if(changed || blocked) Reminders.schedule(Main.this);
                return ok;
            }catch(Exception e){return false;}
        }
        @JavascriptInterface public boolean enabled(){
            return getSystemService(NotificationManager.class).areNotificationsEnabled();
        }
        @JavascriptInterface public void allow(){
            runOnUiThread(()->{
                if(Build.VERSION.SDK_INT>=33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},7);
                else startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName()));
            });
        }
    }
}

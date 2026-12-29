package fr.conduite.ligne1;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/** Le jeu entier est dans assets/ et marche sans réseau. Les modules JavaScript refusent file:// : une adresse https locale les sert. */
public class MainActivity extends Activity {
    private static final String JEU = "conduite.invalid", THREE = "cdnjs.cloudflare.com";
    private WebView web;
    private long retour;

    @Override protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.setBackgroundColor(0xff000000);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest demande) {
                String hote = demande.getUrl().getHost(), chemin = demande.getUrl().getPath();
                if (JEU.equals(hote)) return fichier(chemin.substring(1));
                if (THREE.equals(hote)) return fichier("three/" + demande.getUrl().getLastPathSegment());
                return null;
            }
        });
        setContentView(web);
        web.loadUrl("https://" + JEU + "/index.html");
    }

    private WebResourceResponse fichier(String nom) {
        String type = nom.endsWith(".js") ? "text/javascript" : "text/html";
        try {
            return new WebResourceResponse(type, "utf-8", 200, "OK",
                Collections.singletonMap("Access-Control-Allow-Origin", "*"), getAssets().open(nom));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
    }

    @Override protected void onPause() { web.onPause(); web.pauseTimers(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.resumeTimers(); web.onResume(); }

    @Override public void onWindowFocusChanged(boolean actif) {
        super.onWindowFocusChanged(actif);
        if (actif) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override public void onBackPressed() {
        long maintenant = System.currentTimeMillis();
        if (web.canGoBack()) web.goBack();
        else if (maintenant - retour < 2500) finish();
        else { retour = maintenant; Toast.makeText(this, "Appuie encore pour quitter", Toast.LENGTH_SHORT).show(); }
    }
}

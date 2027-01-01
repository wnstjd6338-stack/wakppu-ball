package com.wakppu.ball;

import android.app.Activity;
import android.media.AudioManager;
import android.os.Bundle;
import android.view.View;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** 앱 안에 든 게임 파일을 웹뷰로 띄운다. 바깥으로 나가는 요청은 모두 막는다. */
public class MainActivity extends Activity {
  // 앱 안의 파일을 가리키는 가짜 주소. 실제로 접속하지 않는다
  private static final String HOST = "appassets.androidplatform.net";
  private WebView web;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    setVolumeControlStream(AudioManager.STREAM_MUSIC);
    web = new WebView(this);
    web.setBackgroundColor(0xff2a1830);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    s.setSupportZoom(false);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return serve(r); }
      @SuppressWarnings("deprecation")
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }
    });
    setContentView(web);
    web.loadUrl("https://" + HOST + "/index.html");
  }

  private WebResourceResponse serve(WebResourceRequest r) {
    String path = r.getUrl().getPath();
    if (HOST.equals(r.getUrl().getHost()) && path != null && path.length() > 1) {
      try {
        Map<String, String> h = new HashMap<String, String>();
        h.put("Cache-Control", "no-store");
        String type = mime(path);
        return new WebResourceResponse(type, type.startsWith("font/") ? null : "utf-8", 200, "OK", h, getAssets().open(path.substring(1)));
      } catch (IOException e) { /* 없는 파일이면 아래에서 404 */ }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
  }

  private static String mime(String p) {
    if (p.endsWith(".html")) return "text/html";
    if (p.endsWith(".css")) return "text/css";
    if (p.endsWith(".js")) return "text/javascript";
    if (p.endsWith(".woff2")) return "font/woff2";
    return "application/octet-stream";
  }

  @SuppressWarnings("deprecation")
  private void fullScreen() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
      | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) fullScreen(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); web.resumeTimers(); }
  // 화면을 벗어나면 게임이 저장하고 소리를 멈춘다
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  // 뒤로 가기: 열린 창을 닫고, 없으면 게임을 켜 둔 채 홈으로
  @Override public void onBackPressed() {
    web.evaluateJavascript("(function(){var d=document.querySelector('dialog[open]');if(d){d.close();return 1}return 0})()", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"1".equals(v)) moveTaskToBack(true); }
    });
  }
}

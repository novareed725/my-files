package com.novareed.malaffi;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.graphics.Color;
import android.Manifest;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.Settings;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

public class MainActivity extends Activity {

    private static final String HOST = "malaffi.local";
    private static final int REQ_OPEN = 1001;
    private static final int REQ_TREE = 1002;

    private WebView web;
    private final Map<String, Uri> tokens = new HashMap<>();
    private final Map<String, String> tokenNames = new HashMap<>();
    private String pendingUri = null;
    private boolean pendingScan = false;
    private SharedPreferences prefs;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("malaffi", MODE_PRIVATE);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        if (Build.VERSION.SDK_INT >= 21) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return intercept(request.getUrl());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                return intercept(Uri.parse(url));
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleNav(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleNav(Uri.parse(url));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                web.evaluateJavascript("window.__ready && window.__ready();", null);
            }
        });

        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "Native");

        setContentView(web);
        applyBars(!"light".equals(prefs.getString("theme", "dark")));
        web.loadUrl("https://" + HOST + "/assets/index.html");
        handleIntent(getIntent());
        ensureStorage();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleIntent(intent);
    }

    private void handleIntent(Intent intent) {
        if (intent == null) return;
        Uri data = null;
        String action = intent.getAction();
        if (Intent.ACTION_VIEW.equals(action)) {
            data = intent.getData();
        } else if (Intent.ACTION_SEND.equals(action)) {
            Object extra = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (extra instanceof Uri) data = (Uri) extra;
        }
        if (data == null) return;
        try {
            getContentResolver().takePersistableUriPermission(data, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (Exception ignored) {
        }
        pendingUri = data.toString();
    }

    private void applyBars(boolean dark) {
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor(dark ? "#0A0B10" : "#EEF1FB"));
        w.setNavigationBarColor(Color.parseColor(dark ? "#07080A" : "#FFFFFF"));
        if (Build.VERSION.SDK_INT >= 23) {
            View dv = w.getDecorView();
            int flags = dv.getSystemUiVisibility();
            if (dark) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            } else {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            }
            if (Build.VERSION.SDK_INT >= 26) {
                if (dark) {
                    flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                } else {
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
            }
            dv.setSystemUiVisibility(flags);
        }
    }

    private WebResourceResponse intercept(Uri u) {
        if (u == null || !HOST.equals(u.getHost())) return null;
        String path = u.getPath();
        if (path == null) return null;
        try {
            if (path.startsWith("/assets/")) {
                String name = path.substring("/assets/".length());
                InputStream in = getAssets().open(name);
                return response(mimeOf(name), in);
            }
            if (path.startsWith("/file/")) {
                String token = path.substring("/file/".length());
                Uri fu = tokens.get(token);
                if (fu == null) return null;
                InputStream in = getContentResolver().openInputStream(fu);
                String name = tokenNames.get(token);
                return response(mimeOf(name == null ? "" : name), in);
            }
        } catch (Exception e) {
            return null;
        }
        return null;
    }

    private WebResourceResponse response(String mime, InputStream in) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse(mime, null, 200, "OK", headers, in);
    }

    private boolean handleNav(Uri u) {
        if (u == null) return false;
        String scheme = u.getScheme() == null ? "" : u.getScheme();
        if (HOST.equals(u.getHost())) return false;
        if (scheme.equals("http") || scheme.equals("https") || scheme.equals("whatsapp")
                || scheme.equals("mailto") || scheme.equals("tel") || scheme.equals("sms")
                || scheme.equals("geo") || scheme.equals("intent")) {
            openExternal(u.toString());
            return true;
        }
        return true;
    }

    private void openExternal(String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            toast("مفيش تطبيق يفتح اللينك ده");
        }
    }

    private String mimeOf(String name) {
        String n = name == null ? "" : name.toLowerCase(Locale.US);
        int dot = n.lastIndexOf('.');
        String ext = dot >= 0 ? n.substring(dot + 1) : "";
        switch (ext) {
            case "html": case "htm": return "text/html";
            case "css": return "text/css";
            case "js": case "mjs": return "application/javascript";
            case "json": return "application/json";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "gif": return "image/gif";
            case "webp": return "image/webp";
            case "svg": return "image/svg+xml";
            case "bmp": return "image/bmp";
            case "heic": case "heif": return "image/heic";
            case "pdf": return "application/pdf";
            case "txt": case "md": return "text/plain";
            case "csv": return "text/csv";
            case "doc": return "application/msword";
            case "docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            case "xls": return "application/vnd.ms-excel";
            case "xlsx": return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            case "ttf": return "font/ttf";
            case "woff": return "font/woff";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }

    private void toast(final String msg) {
        runOnUiThread(new Runnable() {
            public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show();
            }
        });
    }

    private String nameOf(Uri uri) {
        String name = null;
        Cursor c = null;
        try {
            c = getContentResolver().query(uri, null, null, null, null);
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) name = c.getString(idx);
            }
        } catch (Exception ignored) {
        } finally {
            if (c != null) c.close();
        }
        if (name == null) {
            name = uri.getLastPathSegment();
            if (name == null) name = "file";
        }
        return name;
    }

    private long sizeOf(Uri uri) {
        long size = 0;
        Cursor c = null;
        try {
            c = getContentResolver().query(uri, null, null, null, null);
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.SIZE);
                if (idx >= 0 && !c.isNull(idx)) size = c.getLong(idx);
            }
        } catch (Exception ignored) {
        } finally {
            if (c != null) c.close();
        }
        return size;
    }

    /* ---------- صلاحيات الملفات والاستيراد التلقائي ---------- */

    private boolean hasStorage() {
        if (Build.VERSION.SDK_INT >= 30) {
            return Environment.isExternalStorageManager();
        }
        return checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
    }

    private void ensureStorage() {
        if (hasStorage()) return;
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                Intent i = new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION);
                i.setData(Uri.parse("package:" + getPackageName()));
                startActivity(i);
            } else if (Build.VERSION.SDK_INT >= 23) {
                requestPermissions(new String[]{Manifest.permission.READ_EXTERNAL_STORAGE}, 2001);
            }
        } catch (Exception e) {
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION));
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pendingScan && hasStorage()) {
            pendingScan = false;
            doScan();
        }
    }

    private void requestScan() {
        if (!hasStorage()) {
            pendingScan = true;
            eval("window.__scanDenied && window.__scanDenied();");
            ensureStorage();
            return;
        }
        doScan();
    }

    private void doScan() {
        new Thread(new Runnable() {
            public void run() {
                final String payload = scanDocuments();
                eval("window.__scanResult && window.__scanResult(" + JSONObject.quote(payload) + ");");
            }
        }).start();
    }

    private String scanDocuments() {
        JSONArray arr = new JSONArray();
        java.util.HashSet<String> seen = new java.util.HashSet<>();
        try {
            Uri files = MediaStore.Files.getContentUri("external");
            String[] proj = {
                    MediaStore.Files.FileColumns._ID,
                    MediaStore.Files.FileColumns.DISPLAY_NAME,
                    MediaStore.Files.FileColumns.SIZE,
                    MediaStore.Files.FileColumns.DATE_MODIFIED
            };
            String col = MediaStore.Files.FileColumns.DISPLAY_NAME;
            String sel = "(LOWER(" + col + ") LIKE '%.pdf' OR LOWER(" + col + ") LIKE '%.doc' OR LOWER(" + col + ") LIKE '%.docx')";
            Cursor cur = getContentResolver().query(files, proj, sel, null,
                    MediaStore.Files.FileColumns.DATE_MODIFIED + " DESC");
            if (cur != null) {
                while (cur.moveToNext() && arr.length() < 500) {
                    long id = cur.getLong(0);
                    String name = cur.getString(1);
                    long size = cur.getLong(2);
                    long mod = cur.getLong(3);
                    if (name == null || name.startsWith(".")) continue;
                    Uri u = ContentUris.withAppendedId(files, id);
                    if (seen.contains(u.toString())) continue;
                    seen.add(u.toString());
                    JSONObject o = new JSONObject();
                    o.put("uri", u.toString());
                    o.put("name", name);
                    o.put("size", size);
                    o.put("mime", mimeOf(name));
                    o.put("at", mod > 0 ? mod * 1000L : System.currentTimeMillis());
                    arr.put(o);
                }
                cur.close();
            }
        } catch (Exception ignored) {
        }
        if (arr.length() == 0) {
            try {
                File ext = Environment.getExternalStorageDirectory();
                walkForDocs(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), arr, seen, 0);
                walkForDocs(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS), arr, seen, 0);
                walkForDocs(new File(ext, "WhatsApp/Media/WhatsApp Documents"), arr, seen, 0);
                walkForDocs(new File(ext, "Telegram/Telegram Documents"), arr, seen, 0);
            } catch (Exception ignored) {
            }
        }
        return arr.toString();
    }

    private void walkForDocs(File dir, JSONArray arr, java.util.HashSet<String> seen, int depth) {
        if (dir == null || depth > 6 || arr.length() >= 500) return;
        File[] list = dir.listFiles();
        if (list == null) return;
        for (File f : list) {
            if (arr.length() >= 500) return;
            if (f.isDirectory()) {
                walkForDocs(f, arr, seen, depth + 1);
                continue;
            }
            String n = f.getName().toLowerCase(Locale.US);
            if (!(n.endsWith(".pdf") || n.endsWith(".doc") || n.endsWith(".docx"))) continue;
            String uri = Uri.fromFile(f).toString();
            if (seen.contains(uri)) continue;
            seen.add(uri);
            try {
                JSONObject o = new JSONObject();
                o.put("uri", uri);
                o.put("name", f.getName());
                o.put("size", f.length());
                o.put("mime", mimeOf(f.getName()));
                o.put("at", f.lastModified());
                arr.put(o);
            } catch (Exception ignored) {
            }
        }
    }

    private String register(Uri uri) {
        try {
            String token = UUID.randomUUID().toString().replace("-", "");
            String name = nameOf(uri);
            tokens.put(token, uri);
            tokenNames.put(token, name);
            JSONObject o = new JSONObject();
            o.put("id", token);
            o.put("name", name);
            o.put("size", sizeOf(uri));
            o.put("mime", mimeOf(name));
            o.put("uri", uri.toString());
            return o.toString();
        } catch (Exception e) {
            return "{\"error\":\"" + e.getMessage() + "\"}";
        }
    }

    private File libraryDir() {
        File d = new File(getFilesDir(), "library");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null) {
            if (requestCode == REQ_OPEN) eval("window.__onPick && window.__onPick(null);");
            return;
        }
        Uri uri = data.getData();
        if (uri == null) return;
        try {
            getContentResolver().takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (Exception ignored) {
        }
        if (requestCode == REQ_OPEN) {
            String json = register(uri);
            eval("window.__onPick && window.__onPick(" + json + ");");
        } else if (requestCode == REQ_TREE) {
            JSONObject o = new JSONObject();
            try {
                o.put("uri", uri.toString());
                o.put("name", uri.getLastPathSegment());
            } catch (Exception ignored) {
            }
            eval("window.__onPickFolder && window.__onPickFolder(" + o.toString() + ");");
        }
    }

    private void eval(final String js) {
        runOnUiThread(new Runnable() {
            public void run() {
                web.evaluateJavascript(js, null);
            }
        });
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(function(){ if(window.__back && window.__back()) return 'handled'; return 'exit'; })();",
                new android.webkit.ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (value == null || value.contains("exit")) {
                            finish();
                        }
                    }
                });
    }

    public class Bridge {

        @JavascriptInterface
        public void pickFile(String mime) {
            runOnUiThread(new Runnable() {
                public void run() {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try {
                        startActivityForResult(i, REQ_OPEN);
                    } catch (ActivityNotFoundException e) {
                        toast("مفيش مدير ملفات على الجهاز");
                    }
                }
            });
        }

        @JavascriptInterface
        public void startScan() {
            requestScan();
        }

        @JavascriptInterface
        public void pickFolder() {
            runOnUiThread(new Runnable() {
                public void run() {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try {
                        startActivityForResult(i, REQ_TREE);
                    } catch (ActivityNotFoundException e) {
                        toast("مفيش مدير ملفات على الجهاز");
                    }
                }
            });
        }

        @JavascriptInterface
        public String registerUri(String uriString) {
            try {
                Uri uri = Uri.parse(uriString);
                getContentResolver().takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } catch (Exception ignored) {
            }
            return register(Uri.parse(uriString));
        }

        @JavascriptInterface
        public String takePending() {
            String p = pendingUri;
            pendingUri = null;
            if (p == null) return "null";
            return register(Uri.parse(p));
        }

        @JavascriptInterface
        public String saveDownloads(String name, String mime, String b64) {
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download");
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    if (uri == null) return "err:insert";
                    OutputStream os = getContentResolver().openOutputStream(uri);
                    os.write(bytes);
                    os.flush();
                    os.close();
                    return "ok:" + uri.toString();
                } else {
                    File dir = new File(android.os.Environment.getExternalStorageDirectory(), "Download");
                    if (!dir.exists()) dir.mkdirs();
                    File f = new File(dir, name);
                    FileOutputStream fos = new FileOutputStream(f);
                    fos.write(bytes);
                    fos.flush();
                    fos.close();
                    return "ok:" + f.getAbsolutePath();
                }
            } catch (Exception e) {
                return "err:" + e.getMessage();
            }
        }

        @JavascriptInterface
        public String saveLibrary(String relPath, String b64) {
            try {
                File target = new File(libraryDir(), relPath);
                File parent = target.getParentFile();
                if (parent != null && !parent.exists()) parent.mkdirs();
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                FileOutputStream fos = new FileOutputStream(target);
                fos.write(bytes);
                fos.flush();
                fos.close();
                return "ok:" + relPath;
            } catch (Exception e) {
                return "err:" + e.getMessage();
            }
        }

        @JavascriptInterface
        public String readLibrary(String relPath) {
            try {
                File f = new File(libraryDir(), relPath);
                FileInputStream in = new FileInputStream(f);
                byte[] buf = new byte[(int) f.length()];
                int read = 0;
                while (read < buf.length) {
                    int n = in.read(buf, read, buf.length - read);
                    if (n < 0) break;
                    read += n;
                }
                in.close();
                return Base64.encodeToString(buf, Base64.NO_WRAP);
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public String listLibrary() {
            JSONArray arr = new JSONArray();
            walk(libraryDir(), "", arr);
            return arr.toString();
        }

        @JavascriptInterface
        public boolean deleteLibrary(String relPath) {
            File f = new File(libraryDir(), relPath);
            return deleteRec(f);
        }

        @JavascriptInterface
        public boolean mkdirLibrary(String relPath) {
            File f = new File(libraryDir(), relPath);
            return f.exists() || f.mkdirs();
        }

        @JavascriptInterface
        public void shareToken(String token) {
            Uri u = tokens.get(token);
            if (u == null) {
                toast("الملف مش متاح للمشاركة");
                return;
            }
            shareUri(u, tokenNames.get(token));
        }

        @JavascriptInterface
        public void shareLibrary(String relPath) {
            try {
                File f = new File(libraryDir(), relPath);
                byte[] bytes = new byte[(int) f.length()];
                FileInputStream in = new FileInputStream(f);
                int read = 0;
                while (read < bytes.length) {
                    int n = in.read(bytes, read, bytes.length - read);
                    if (n < 0) break;
                    read += n;
                }
                in.close();
                String name = f.getName();
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, mimeOf(name));
                if (Build.VERSION.SDK_INT >= 29) {
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download");
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    if (uri != null) {
                        OutputStream os = getContentResolver().openOutputStream(uri);
                        os.write(bytes);
                        os.flush();
                        os.close();
                        shareUri(uri, name);
                        return;
                    }
                }
                toast("مش قادر أشارك الملف ده");
            } catch (Exception e) {
                toast("مش قادر أشارك الملف ده");
            }
        }

        @JavascriptInterface
        public void openUrl(String url) {
            openExternal(url);
        }

        @JavascriptInterface
        public void setTheme(String mode) {
            boolean dark = !"light".equals(mode);
            prefs.edit().putString("theme", dark ? "dark" : "light").apply();
            runOnUiThread(new Runnable() {
                public void run() {
                    applyBars(dark);
                }
            });
        }

        @JavascriptInterface
        public void toastMsg(String msg) {
            toast(msg);
        }

        @JavascriptInterface
        public void printPage() {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        android.print.PrintManager pm = (android.print.PrintManager) getSystemService(PRINT_SERVICE);
                        String jobName = "Malaffi document";
                        android.print.PrintDocumentAdapter adapter = web.createPrintDocumentAdapter(jobName);
                        pm.print(jobName, adapter, new android.print.PrintAttributes.Builder().build());
                    } catch (Exception e) {
                        toast("مش قادر أفتح الطباعة");
                    }
                }
            });
        }

        @JavascriptInterface
        public String appVersion() {
            return "1.0.0";
        }

        @JavascriptInterface
        public void quitApp() {
            runOnUiThread(new Runnable() {
                public void run() {
                    finish();
                }
            });
        }
    }

    private void shareUri(Uri uri, String name) {
        try {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType(mimeOf(name == null ? "" : name));
            i.putExtra(Intent.EXTRA_STREAM, uri);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(i, "مشاركة الملف"));
        } catch (Exception e) {
            toast("مش قادر أشارك الملف ده");
        }
    }

    private void walk(File dir, String prefix, JSONArray out) {
        File[] list = dir.listFiles();
        if (list == null) return;
        for (File f : list) {
            String rel = prefix.isEmpty() ? f.getName() : prefix + "/" + f.getName();
            if (f.isDirectory()) {
                walk(f, rel, out);
            } else {
                try {
                    JSONObject o = new JSONObject();
                    o.put("path", rel);
                    o.put("name", f.getName());
                    o.put("size", f.length());
                    o.put("mime", mimeOf(f.getName()));
                    o.put("modified", f.lastModified());
                    out.put(o);
                } catch (Exception ignored) {
                }
            }
        }
    }

    private boolean deleteRec(File f) {
        if (f.isDirectory()) {
            File[] kids = f.listFiles();
            if (kids != null) {
                for (File k : kids) deleteRec(k);
            }
        }
        return f.delete();
    }
}

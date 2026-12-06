package com.bladeworks.mark;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "MarkUpdater")
public class MarkUpdaterPlugin extends Plugin {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile String readyApkPath = null;

    @PluginMethod
    public void canInstallPackages(PluginCall call) {
        Context ctx = getContext();
        boolean allowed = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            allowed = ctx.getPackageManager().canRequestPackageInstalls();
        }
        JSObject ret = new JSObject();
        ret.put("allowed", allowed);
        call.resolve(ret);
    }

    @PluginMethod
    public void openUnknownSourcesSettings(PluginCall call) {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent intent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + ctx.getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void downloadApk(PluginCall call) {
        final String urlStr = call.getString("url");
        final String expectedDigest = call.getString("digest", "");
        if (urlStr == null || urlStr.isEmpty()) {
            call.reject("Missing APK download URL");
            return;
        }

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                String currentUrl = urlStr;
                for (int i = 0; i < 6; i++) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(60000);
                    conn.setRequestProperty("User-Agent", "Mark-Android-Updater");
                    int code = conn.getResponseCode();
                    if (code >= 300 && code < 400) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null || loc.isEmpty()) {
                            throw new RuntimeException("Redirect without Location header");
                        }
                        currentUrl = loc;
                        continue;
                    }
                    break;
                }

                if (conn == null || conn.getResponseCode() != HttpURLConnection.HTTP_OK) {
                    int code = conn != null ? conn.getResponseCode() : 0;
                    throw new RuntimeException("Download failed with HTTP " + code);
                }

                int totalBytes = conn.getContentLength();
                File updatesDir = new File(getContext().getCacheDir(), "updates");
                if (!updatesDir.exists()) {
                    updatesDir.mkdirs();
                }
                File outFile = new File(updatesDir, "mark-update.apk");

                MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
                byte[] buffer = new byte[16384];
                long received = 0;
                int lastPct = -1;

                try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(outFile)) {
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        out.write(buffer, 0, read);
                        sha256.update(buffer, 0, read);
                        received += read;
                        if (totalBytes > 0) {
                            int pct = (int) Math.min(99, (received * 100L) / totalBytes);
                            if (pct != lastPct) {
                                lastPct = pct;
                                JSObject evt = new JSObject();
                                evt.put("progress", pct);
                                notifyListeners("downloadProgress", evt);
                            }
                        }
                    }
                }

                byte[] hashBytes = sha256.digest();
                StringBuilder hex = new StringBuilder();
                for (byte b : hashBytes) {
                    hex.append(String.format(Locale.US, "%02x", b));
                }
                String actualDigest = "sha256:" + hex.toString();

                if (expectedDigest != null && expectedDigest.toLowerCase(Locale.US).startsWith("sha256:")) {
                    if (!actualDigest.equalsIgnoreCase(expectedDigest)) {
                        outFile.delete();
                        throw new RuntimeException("Downloaded APK failed SHA-256 verification");
                    }
                }

                readyApkPath = outFile.getAbsolutePath();
                JSObject result = new JSObject();
                result.put("filePath", readyApkPath);
                result.put("digest", actualDigest);
                call.resolve(result);
            } catch (Exception ex) {
                call.reject(ex.getMessage() != null ? ex.getMessage() : "APK download failed");
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }

    @PluginMethod
    public void installDownloadedApk(PluginCall call) {
        if (readyApkPath == null) {
            call.reject("No verified APK downloaded");
            return;
        }
        File apkFile = new File(readyApkPath);
        if (!apkFile.exists()) {
            call.reject("Downloaded APK missing");
            return;
        }

        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.getPackageManager().canRequestPackageInstalls()) {
            JSObject ret = new JSObject();
            ret.put("started", false);
            ret.put("needsPermission", true);
            call.resolve(ret);
            return;
        }

        Uri contentUri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", apkFile);
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(contentUri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(intent);

        JSObject ret = new JSObject();
        ret.put("started", true);
        ret.put("needsPermission", false);
        call.resolve(ret);
    }
}

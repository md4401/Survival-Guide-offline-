package app.survival.offline;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.ServiceConnection;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.webkit.ProxyConfig;
import androidx.webkit.ProxyController;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.torproject.jni.TorService;

/**
 * Runs Tor inside the app and sends all web view traffic through it (SOCKS5 on localhost). The app itself is served from
 * localhost, which is kept out of the proxy. Started only when the user turns Tor on. Not verified on real phones yet.
 */
@CapacitorPlugin(name = "Tor")
public class TorPlugin extends Plugin {
    private TorService service;
    private boolean bound;
    private volatile boolean running;
    private String state = "off";
    private final Handler main = new Handler(Looper.getMainLooper());

    private final ServiceConnection conn = new ServiceConnection() {
        @Override
        public void onServiceConnected(ComponentName name, IBinder binder) {
            service = ((TorService.LocalBinder) binder).getService();
        }

        @Override
        public void onServiceDisconnected(ComponentName name) {
            service = null;
        }
    };

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE));
        r.put("state", state);
        call.resolve(r);
    }

    @PluginMethod
    public void start(final PluginCall call) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)) {
            call.reject("unsupported");
            return;
        }
        final Context c = getContext();
        if (running) {
            call.resolve();
            return;
        }
        running = true;
        state = "starting";
        emit();
        Intent i = new Intent(c, TorService.class);
        bound = c.bindService(i, conn, Context.BIND_AUTO_CREATE);
        new Thread(() -> {
            try {
                long end = System.currentTimeMillis() + 150000;
                int port = 0;
                while (running && System.currentTimeMillis() < end) {
                    TorService s = service;
                    if (s != null) {
                        try {
                            port = s.getSocksPort();
                            String ok = port > 0 ? s.getInfo("status/circuit-established") : null;
                            if (port > 0 && "1".equals(ok)) break;
                        } catch (Exception ignored) {
                            // control port not ready yet
                        }
                        port = 0;
                    }
                    Thread.sleep(700);
                }
                if (!running) {
                    call.reject("cancelled");
                    return;
                }
                if (port <= 0) {
                    fail(call, "timeout");
                    return;
                }
                final int p = port;
                ProxyConfig cfg = new ProxyConfig.Builder().addProxyRule("socks5://127.0.0.1:" + p).addBypassRule("localhost").addBypassRule("127.0.0.1").build();
                ProxyController.getInstance().setProxyOverride(cfg, Runnable::run, () -> main.post(() -> {
                    state = "on";
                    emit();
                    call.resolve();
                }));
            } catch (Exception e) {
                fail(call, "error");
            }
        }).start();
    }

    private void fail(PluginCall call, String why) {
        stopNow();
        call.reject(why);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        stopNow();
        call.resolve();
    }

    private void stopNow() {
        running = false;
        try {
            if (WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)) ProxyController.getInstance().clearProxyOverride(Runnable::run, () -> { });
        } catch (Exception ignored) {
            // nothing to clear
        }
        try {
            if (bound) getContext().unbindService(conn);
        } catch (Exception ignored) {
            // already unbound
        }
        bound = false;
        service = null;
        try {
            getContext().stopService(new Intent(getContext(), TorService.class));
        } catch (Exception ignored) {
            // not running
        }
        state = "off";
        emit();
    }

    private void emit() {
        JSObject o = new JSObject();
        o.put("state", state);
        notifyListeners("state", o);
    }

    @Override
    protected void handleOnDestroy() {
        stopNow();
    }
}

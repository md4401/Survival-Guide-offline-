package app.survival.offline;

import android.content.Context;
import android.content.Intent;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Starts and stops the foreground service that keeps sharing, Bluetooth and downloads alive while the app is in the background. */
@CapacitorPlugin(name = "Background")
public class BackgroundPlugin extends Plugin {
    @PluginMethod
    public void start(PluginCall call) {
        Context c = getContext();
        Intent i = new Intent(c, KeepAliveService.class).putExtra("title", call.getString("title", "Survival Guide")).putExtra("text", call.getString("text", ""));
        try {
            ContextCompat.startForegroundService(c, i);
            call.resolve();
        } catch (Exception e) {
            call.reject("denied");
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), KeepAliveService.class));
        call.resolve();
    }
}

package app.survival.offline;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.os.Build;
import android.telephony.SmsManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;
import java.util.UUID;

/**
 * Sends an SOS text message through the phone's SIM, without internet. The web layer keeps the queue and calls send again
 * when it fails (no service). Needs the SEND_SMS permission, asked only when the user queues a message. Not verified on phones.
 */
@CapacitorPlugin(name = "Sms", permissions = { @Permission(alias = "sms", strings = { Manifest.permission.SEND_SMS }) })
public class SmsPlugin extends Plugin {
    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_TELEPHONY));
        r.put("granted", getPermissionState("sms") == PermissionState.GRANTED);
        call.resolve(r);
    }

    @PluginMethod
    public void send(PluginCall call) {
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            requestPermissionForAlias("sms", call, "permResult");
            return;
        }
        doSend(call);
    }

    @PermissionCallback
    private void permResult(PluginCall call) {
        if (getPermissionState("sms") == PermissionState.GRANTED) doSend(call);
        else call.reject("denied");
    }

    private void doSend(final PluginCall call) {
        final String to = call.getString("to");
        final String body = call.getString("body");
        if (to == null || body == null || to.trim().isEmpty()) {
            call.reject("args");
            return;
        }
        final Context c = getContext();
        final String action = "app.survival.offline.SMS_SENT." + UUID.randomUUID();
        final BroadcastReceiver rx = new BroadcastReceiver() {
            @Override
            public void onReceive(Context ctx, Intent i) {
                try {
                    ctx.unregisterReceiver(this);
                } catch (Exception ignored) {
                    // already gone
                }
                if (getResultCode() == Activity.RESULT_OK) call.resolve();
                else call.reject("failed:" + getResultCode());
            }
        };
        ContextCompat.registerReceiver(c, rx, new IntentFilter(action), ContextCompat.RECEIVER_NOT_EXPORTED);
        try {
            SmsManager sm = Build.VERSION.SDK_INT >= 31 ? c.getSystemService(SmsManager.class) : SmsManager.getDefault();
            ArrayList<String> parts = sm.divideMessage(body);
            ArrayList<PendingIntent> sent = new ArrayList<>();
            for (int i = 0; i < parts.size(); i++) {
                sent.add(PendingIntent.getBroadcast(c, i, new Intent(action).setPackage(c.getPackageName()), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            }
            sm.sendMultipartTextMessage(to.trim(), null, parts, sent, null);
        } catch (Exception e) {
            try {
                c.unregisterReceiver(rx);
            } catch (Exception ignored) {
                // not registered
            }
            call.reject("error");
        }
    }
}

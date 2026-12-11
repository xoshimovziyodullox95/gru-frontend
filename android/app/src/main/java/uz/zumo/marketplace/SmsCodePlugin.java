package uz.zumo.marketplace;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Bundle;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.phone.SmsRetriever;
import com.google.android.gms.common.api.CommonStatusCodes;
import com.google.android.gms.common.api.Status;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * SMS User Consent API: kod kelganda Android "ZUMO shu xabarni o'qisinmi?" deb so'raydi,
 * foydalanuvchi ruxsat bersa — 6 xonali kod ilovaga beriladi. SMS o'qish ruxsati kerak emas,
 * SMS matnini ham o'zgartirish shart emas.
 */
@CapacitorPlugin(name = "SmsCode")
public class SmsCodePlugin extends Plugin {
    private static final Pattern CODE = Pattern.compile("(\\d{6})");
    private BroadcastReceiver receiver;
    private PluginCall pending;

    @PluginMethod(returnType = PluginMethod.RETURN_PROMISE)
    public void start(PluginCall call) {
        stopInternal();
        pending = call;
        call.setKeepAlive(true);
        Context ctx = getContext();
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (!SmsRetriever.SMS_RETRIEVED_ACTION.equals(intent.getAction())) return;
                Bundle extras = intent.getExtras();
                if (extras == null) return;
                Status status = (Status) extras.get(SmsRetriever.EXTRA_STATUS);
                if (status == null || status.getStatusCode() != CommonStatusCodes.SUCCESS) {
                    finish(null);
                    return;
                }
                Intent consent = extras.getParcelable(SmsRetriever.EXTRA_CONSENT_INTENT);
                if (consent == null || pending == null) {
                    finish(null);
                    return;
                }
                try {
                    startActivityForResult(pending, consent, "onConsent");
                } catch (Exception e) {
                    finish(null);
                }
            }
        };
        IntentFilter filter = new IntentFilter(SmsRetriever.SMS_RETRIEVED_ACTION);
        ContextCompat.registerReceiver(ctx, receiver, filter, SmsRetriever.SEND_PERMISSION, null, ContextCompat.RECEIVER_EXPORTED);
        SmsRetriever.getClient(ctx).startSmsUserConsent(null)
            .addOnFailureListener(e -> finish(null));
    }

    @ActivityCallback
    private void onConsent(PluginCall call, ActivityResult result) {
        String code = null;
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            String message = result.getData().getStringExtra(SmsRetriever.EXTRA_SMS_MESSAGE);
            if (message != null) {
                Matcher m = CODE.matcher(message);
                if (m.find()) code = m.group(1);
            }
        }
        finish(code);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (pending != null) {
            pending.reject("stopped");
            pending.setKeepAlive(false);
            pending = null;
        }
        stopInternal();
        call.resolve();
    }

    private void finish(String code) {
        PluginCall call = pending;
        pending = null;
        stopInternal();
        if (call == null) return;
        call.setKeepAlive(false);
        JSObject ret = new JSObject();
        ret.put("code", code);
        call.resolve(ret);
    }

    private void stopInternal() {
        if (receiver != null) {
            try {
                getContext().unregisterReceiver(receiver);
            } catch (Exception ignored) {
            }
            receiver = null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        stopInternal();
    }
}

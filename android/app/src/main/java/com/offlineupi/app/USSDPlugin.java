package com.offlineupi.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.TextUtils;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

@CapacitorPlugin(
    name = "USSDPlugin",
    permissions = {
        @Permission(strings = { Manifest.permission.CALL_PHONE }, alias = "phone")
    }
)
public class USSDPlugin extends Plugin {

    private static final String PREFS_NAME = "offlineupi_ussd";
    private static final int CALL_PHONE_REQUEST = 1001;

    /**
     * Dials *99# and stores payment data for the AccessibilityService to read.
     * After dialing, brings the app back to the foreground so the USSD runs behind the scenes.
     */
    @PluginMethod()
    public void dial(PluginCall call) {
        String vpa = call.getString("vpa", "");
        String amount = call.getString("amount", "0");
        String bank = call.getString("bank", "");
        int simSlot = call.getInt("simSlot", 0);

        if (vpa.isEmpty()) {
            call.reject("VPA is required");
            return;
        }

        // Check permission
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.CALL_PHONE)
                != PackageManager.PERMISSION_GRANTED) {
            call.reject("CALL_PHONE permission not granted");
            return;
        }

        // Store payment data in SharedPreferences for the AccessibilityService
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putString("vpa", vpa)
            .putString("amount", amount)
            .putString("bank", bank)
            .putInt("simSlot", simSlot)
            .putString("state", "DIALING")
            .putString("message", "")
            .putBoolean("active", true)
            .apply();

        // Dial *99#
        try {
            String ussdCode = "*99" + Uri.encode("#");
            Intent intent = new Intent(Intent.ACTION_CALL);
            intent.setData(Uri.parse("tel:" + ussdCode));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);

            // Bring the app back to the foreground quickly.
            // The AccessibilityService continues working on the USSD dialog
            // in the background using getWindows().
            new Handler(Looper.getMainLooper()).postDelayed(() -> {
                try {
                    Intent bringBack = new Intent(getContext(), MainActivity.class);
                    bringBack.addFlags(
                        Intent.FLAG_ACTIVITY_NEW_TASK |
                        Intent.FLAG_ACTIVITY_REORDER_TO_FRONT |
                        Intent.FLAG_ACTIVITY_SINGLE_TOP
                    );
                    getContext().startActivity(bringBack);
                } catch (Exception ignored) {}
            }, 600);

            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to dial: " + e.getMessage());
        }
    }

    /**
     * Returns the current USSD automation state from SharedPreferences.
     */
    @PluginMethod()
    public void getUssdState(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String state = prefs.getString("state", "IDLE");
        String message = prefs.getString("message", "");

        JSObject ret = new JSObject();
        ret.put("state", state);
        ret.put("message", message);
        call.resolve(ret);
    }

    /**
     * Resets the USSD state back to IDLE.
     * Must be called before starting a new transaction to clear stale state.
     */
    @PluginMethod()
    public void resetState(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putString("state", "IDLE")
            .putString("message", "")
            .putBoolean("active", false)
            .apply();
        call.resolve();
    }

    /**
     * Checks if the OfflineUPI AccessibilityService is enabled.
     */
    @PluginMethod()
    public void checkAccessibilityEnabled(PluginCall call) {
        boolean enabled = isAccessibilityServiceEnabled(getContext(),
                OfflineUPIAccessibilityService.class);

        JSObject ret = new JSObject();
        ret.put("enabled", enabled);
        call.resolve(ret);
    }

    /**
     * Opens system Accessibility Settings so user can enable the service.
     */
    @PluginMethod()
    public void openAccessibilitySettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Cannot open settings: " + e.getMessage());
        }
    }

    /**
     * Checks CALL_PHONE permission status.
     */
    @PluginMethod()
    public void checkCallPermission(PluginCall call) {
        boolean granted = ContextCompat.checkSelfPermission(getContext(),
                Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED;

        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    /**
     * Requests CALL_PHONE permission.
     */
    @PluginMethod()
    public void requestCallPermission(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.CALL_PHONE)
                == PackageManager.PERMISSION_GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }

        ActivityCompat.requestPermissions(getActivity(),
                new String[]{ Manifest.permission.CALL_PHONE }, CALL_PHONE_REQUEST);

        // After request, check again (simplified — in production use callback)
        getActivity().runOnUiThread(() -> {
            try {
                Thread.sleep(2000);
            } catch (InterruptedException ignored) {}

            boolean granted = ContextCompat.checkSelfPermission(getContext(),
                    Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED;

            JSObject ret = new JSObject();
            ret.put("granted", granted);
            call.resolve(ret);
        });
    }

    /**
     * Helper: Check if an AccessibilityService is enabled.
     */
    private static boolean isAccessibilityServiceEnabled(Context context, Class<?> serviceClass) {
        String expectedId = context.getPackageName() + "/" + serviceClass.getName();
        String enabledServices = Settings.Secure.getString(
                context.getContentResolver(),
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);

        if (TextUtils.isEmpty(enabledServices)) {
            return false;
        }

        TextUtils.SimpleStringSplitter splitter = new TextUtils.SimpleStringSplitter(':');
        splitter.setString(enabledServices);
        while (splitter.hasNext()) {
            String service = splitter.next();
            if (service.equalsIgnoreCase(expectedId)) {
                return true;
            }
        }
        return false;
    }
}

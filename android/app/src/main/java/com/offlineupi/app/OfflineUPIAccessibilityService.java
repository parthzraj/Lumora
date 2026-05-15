package com.offlineupi.app;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;

import java.util.List;

/**
 * OfflineUPI Accessibility Service
 *
 * Automates the multi-step USSD *99# dialog for UPI payments.
 * Uses getWindows() to find and interact with the USSD dialog even when
 * the OfflineUPI app is in the foreground (background USSD mode).
 *
 * USSD flow:
 *   *99# -> Menu(1=Send Money) -> SubMenu(3=UPI ID) -> VPA -> Amount -> Remark(1) -> PIN -> Result
 *
 * IMPORTANT: This service NEVER reads, captures, or stores the UPI PIN.
 */
public class OfflineUPIAccessibilityService extends AccessibilityService {

    private static final String TAG = "OfflineUPI_AS";
    private static final String PREFS_NAME = "offlineupi_ussd";

    private enum State {
        IDLE,
        WAITING_MAIN_MENU,
        WAITING_SUB_MENU,
        WAITING_VPA_INPUT,
        WAITING_AMOUNT_INPUT,
        WAITING_REMARK_INPUT,
        WAITING_PIN_INPUT,
        WAITING_RESULT,
        DONE
    }

    private State currentState = State.IDLE;
    private long lastEventTime = 0;
    // Reduced debounce for faster automation — 150ms is enough to avoid duplicate events
    private static final long DEBOUNCE_MS = 150;
    private Handler handler = new Handler(Looper.getMainLooper());

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null) return;

        int eventType = event.getEventType();
        if (eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED &&
            eventType != AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED) {
            return;
        }

        // Debounce
        long now = System.currentTimeMillis();
        if (now - lastEventTime < DEBOUNCE_MS) return;
        lastEventTime = now;

        // Check active payment
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean active = prefs.getBoolean("active", false);
        if (!active && currentState == State.IDLE) return;

        if (currentState == State.IDLE && active) {
            currentState = State.WAITING_MAIN_MENU;
            updateState("DIALING");
            Log.d(TAG, "Payment activated, scanning for USSD dialog");
        }

        // Find the USSD dialog root node — works even when our app is in front
        AccessibilityNodeInfo rootNode = findUssdDialogRoot();
        if (rootNode == null) {
            // Fallback to active window (in case USSD is the active window)
            rootNode = getRootInActiveWindow();
        }
        if (rootNode == null) return;

        try {
            String screenText = getAllText(rootNode);
            if (screenText.trim().isEmpty()) return;

            Log.d(TAG, "State: " + currentState + " | Text: " + screenText.substring(0, Math.min(150, screenText.length())));

            switch (currentState) {
                case WAITING_MAIN_MENU:
                    handleMainMenu(rootNode, screenText, prefs);
                    break;
                case WAITING_SUB_MENU:
                    handleSubMenu(rootNode, screenText, prefs);
                    break;
                case WAITING_VPA_INPUT:
                    handleVPAInput(rootNode, screenText, prefs);
                    break;
                case WAITING_AMOUNT_INPUT:
                    handleAmountInput(rootNode, screenText, prefs);
                    break;
                case WAITING_REMARK_INPUT:
                    handleRemarkInput(rootNode, screenText, prefs);
                    break;
                case WAITING_PIN_INPUT:
                    handlePINPrompt(rootNode, screenText, prefs);
                    break;
                case WAITING_RESULT:
                    handleResult(rootNode, screenText, prefs);
                    break;
                default:
                    break;
            }
        } catch (Exception e) {
            Log.e(TAG, "Error processing accessibility event", e);
        }
    }

    /**
     * Finds the USSD dialog window root node by scanning all windows.
     * This works even when our app is in the foreground.
     * Looks for windows belonging to the phone/dialer/USSD packages.
     */
    private AccessibilityNodeInfo findUssdDialogRoot() {
        try {
            List<AccessibilityWindowInfo> windows = getWindows();
            for (AccessibilityWindowInfo window : windows) {
                AccessibilityNodeInfo root = window.getRoot();
                if (root == null) continue;

                String pkg = root.getPackageName() != null ? root.getPackageName().toString() : "";

                // Match known USSD/phone dialog packages
                if (pkg.contains("com.android.phone") ||
                    pkg.contains("com.android.server.telecom") ||
                    pkg.contains("com.samsung.android.dialer") ||
                    pkg.contains("com.android.dialer") ||
                    pkg.contains("com.google.android.dialer") ||
                    pkg.contains("com.miui.phone") ||
                    pkg.contains("com.oneplus.dialer") ||
                    pkg.contains("com.coloros.phone") ||
                    pkg.contains("com.realme.phone")) {

                    // Verify it has a USSD-like structure (has an EditText or recognizable text)
                    String text = getAllText(root);
                    if (!text.trim().isEmpty()) {
                        Log.d(TAG, "Found USSD window: " + pkg);
                        return root;
                    }
                }

                root.recycle();
            }
        } catch (Exception e) {
            Log.w(TAG, "getWindows() failed, will fall back to active window", e);
        }
        return null;
    }

    // --- USSD Step Handlers ---

    private void handleMainMenu(AccessibilityNodeInfo root, String text, SharedPreferences prefs) {
        String lower = text.toLowerCase();
        if (lower.contains("send money") || lower.contains("1.send") || lower.contains("1. send")) {
            Log.d(TAG, "Main menu detected, selecting '1'");
            if (typeInInputAndSend(root, "1")) {
                currentState = State.WAITING_SUB_MENU;
                updateState("MENU_1");
            }
        }
    }

    private void handleSubMenu(AccessibilityNodeInfo root, String text, SharedPreferences prefs) {
        String lower = text.toLowerCase();
        if (lower.contains("mobile") || lower.contains("upi id") || lower.contains("upid id") ||
            lower.contains("ifsc") || lower.contains("3.")) {
            Log.d(TAG, "Sub-menu detected, selecting '3'");
            if (typeInInputAndSend(root, "3")) {
                currentState = State.WAITING_VPA_INPUT;
                updateState("SELECTING_UPI");
            }
        }
    }

    private void handleVPAInput(AccessibilityNodeInfo root, String text, SharedPreferences prefs) {
        String lower = text.toLowerCase();
        if (lower.contains("enter") || lower.contains("vpa") || lower.contains("upi id") ||
            lower.contains("beneficiary") || lower.contains("virtual")) {
            String vpa = prefs.getString("vpa", "");
            if (!vpa.isEmpty()) {
                Log.d(TAG, "Entering VPA: " + vpa);
                if (typeInInputAndSend(root, vpa)) {
                    currentState = State.WAITING_AMOUNT_INPUT;
                    updateState("ENTERING_VPA");
                }
            }
        }
    }

    private void handleAmountInput(AccessibilityNodeInfo root, String text, SharedPreferences prefs) {
        String lower = text.toLowerCase();
        if (lower.contains("amount") || lower.contains("rupee") || lower.contains("rs") ||
            lower.contains("enter amount") || lower.contains("how much")) {
            String amount = prefs.getString("amount", "0");
            Log.d(TAG, "Entering amount: " + amount);
            // Focus the EditText first before typing — fixes stuck on amount entry
            AccessibilityNodeInfo editText = findNodeByClass(root, "android.widget.EditText");
            if (editText != null) {
                editText.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
                editText.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                editText.recycle();
            }
            if (typeInInputAndSend(root, amount)) {
                currentState = State.WAITING_REMARK_INPUT;
                updateState("ENTERING_AMOUNT");
            }
        }
    }

    private void handleRemarkInput(AccessibilityNodeInfo root, String text, SharedPreferences prefs) {
        String lower = text.toLowerCase();
        if (lower.contains("remark") || lower.contains("comment") || lower.contains("note") ||
            lower.contains("narration") || lower.contains("message")) {
            Log.d(TAG, "Skipping remark");
            if (typeInInputAndSend(root, "1")) {
                currentState = State.WAITING_PIN_INPUT;
                updateState("ENTERING_REMARK");
            }
        }
    }

    /**
     * PIN prompt detected — DO NOT enter anything.
     * Just notify the app. User types PIN manually on the USSD dialog.
     */
    private void handlePINPrompt(AccessibilityNodeInfo root, String text, SharedPreferences prefs) {
        String lower = text.toLowerCase();
        if (lower.contains("pin") || lower.contains("upi pin") || lower.contains("enter pin") ||
            lower.contains("mpin") || lower.contains("passcode")) {
            Log.d(TAG, "PIN screen detected");
            updateState("PIN_SCREEN");
            currentState = State.WAITING_RESULT;
        }
    }

    /**
     * Check for result after PIN entry. Type "2" to dismiss USSD when done.
     */
    private void handleResult(AccessibilityNodeInfo root, String text, SharedPreferences prefs) {
        String lower = text.toLowerCase();

        if (lower.contains("successful") || lower.contains("success") ||
            lower.contains("transaction completed") || lower.contains("money sent") ||
            lower.contains("transferred") || lower.contains("credited") ||
            lower.contains("txn id") || lower.contains("transaction id") ||
            (lower.contains("rs") && lower.contains("sent"))) {
            Log.d(TAG, "SUCCESS detected");
            updateState("SUCCESS");
            finishPayment(prefs);
            typeInInputAndSend(root, "2");
        } else if (lower.contains("failed") || lower.contains("failure") ||
                   lower.contains("declined") || lower.contains("insufficient") ||
                   lower.contains("error") || lower.contains("unable") ||
                   lower.contains("incorrect pin") || lower.contains("wrong pin") ||
                   lower.contains("timed out") || lower.contains("timeout")) {
            Log.d(TAG, "FAILED detected");
            prefs.edit().putString("message", text.substring(0, Math.min(200, text.length()))).apply();
            updateState("FAILED");
            finishPayment(prefs);
            typeInInputAndSend(root, "2");
        }
    }

    // --- Helpers ---

    private boolean typeInInputAndSend(AccessibilityNodeInfo root, String textToType) {
        AccessibilityNodeInfo editText = findNodeByClass(root, "android.widget.EditText");
        if (editText == null) {
            Log.w(TAG, "No EditText found");
            return false;
        }

        // Focus and click first to ensure the field is active
        editText.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
        editText.performAction(AccessibilityNodeInfo.ACTION_CLICK);

        // Clear existing text
        Bundle clearArgs = new Bundle();
        clearArgs.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, "");
        editText.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, clearArgs);

        // Type new text
        Bundle args = new Bundle();
        args.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, textToType);
        boolean typed = editText.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args);
        Log.d(TAG, "Typed '" + textToType + "': " + typed);

        // Small delay to let the UI register the text, then click send
        boolean clicked = clickButton(root, "send", "ok", "reply");
        if (!clicked) clicked = clickButton(root, "submit", "next", "continue");
        Log.d(TAG, "Clicked send: " + clicked);

        editText.recycle();
        return typed;
    }

    private AccessibilityNodeInfo findNodeByClass(AccessibilityNodeInfo node, String className) {
        if (node == null) return null;
        if (className.equals(node.getClassName() != null ? node.getClassName().toString() : "")) {
            return node;
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                AccessibilityNodeInfo result = findNodeByClass(child, className);
                if (result != null) return result;
                child.recycle();
            }
        }
        return null;
    }

    private boolean clickButton(AccessibilityNodeInfo root, String... labels) {
        for (String label : labels) {
            List<AccessibilityNodeInfo> nodes = root.findAccessibilityNodeInfosByText(label);
            if (nodes != null) {
                for (AccessibilityNodeInfo node : nodes) {
                    if (node.isClickable()) {
                        boolean clicked = node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                        if (clicked) { node.recycle(); return true; }
                    }
                    AccessibilityNodeInfo parent = node.getParent();
                    if (parent != null && parent.isClickable()) {
                        boolean clicked = parent.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                        parent.recycle();
                        if (clicked) { node.recycle(); return true; }
                    }
                    node.recycle();
                }
            }
        }
        return false;
    }

    private String getAllText(AccessibilityNodeInfo node) {
        StringBuilder sb = new StringBuilder();
        getAllTextRecursive(node, sb);
        return sb.toString();
    }

    private void getAllTextRecursive(AccessibilityNodeInfo node, StringBuilder sb) {
        if (node == null) return;
        CharSequence text = node.getText();
        if (text != null && text.length() > 0) sb.append(text).append(" ");
        CharSequence desc = node.getContentDescription();
        if (desc != null && desc.length() > 0) sb.append(desc).append(" ");
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) { getAllTextRecursive(child, sb); child.recycle(); }
        }
    }

    private void updateState(String state) {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString("state", state).apply();
        Log.d(TAG, "State -> " + state);
    }

    private void finishPayment(SharedPreferences prefs) {
        prefs.edit().putBoolean("active", false).apply();
        currentState = State.DONE;
    }

    @Override
    public void onInterrupt() {
        Log.w(TAG, "Service interrupted");
        currentState = State.IDLE;
    }

    @Override
    public void onServiceConnected() {
        super.onServiceConnected();
        Log.d(TAG, "OfflineUPI Accessibility Service connected");
    }
}

package com.jahagir.mysmartschool;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/**
 * MY SMART SCHOOL — Capacitor MainActivity
 * Keeps Android status bar and gesture/3-button navigation bar visible with proper contrast,
 * applies display-cutout + system-bar + IME (keyboard) safe-area insets so content never overlaps
 * system indicators, bottom navigation, or the open soft keyboard.
 */
public class MainActivity extends BridgeActivity {
    private static final int BRAND_BAR_COLOR = Color.parseColor("#005F56");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        if (window != null) {
            // Never force immersive mode that hides system navigation controls
            window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.setStatusBarColor(BRAND_BAR_COLOR);
            window.setNavigationBarColor(BRAND_BAR_COLOR);

            WindowCompat.setDecorFitsSystemWindows(window, true);
            WindowInsetsControllerCompat controller =
                    WindowCompat.getInsetsController(window, window.getDecorView());
            if (controller != null) {
                // Dark emerald bar background -> crisp light/white status & navigation icons
                controller.setAppearanceLightStatusBars(false);
                controller.setAppearanceLightNavigationBars(false);
            }
        }

        View contentRoot = findViewById(android.R.id.content);
        if (contentRoot != null) {
            contentRoot.setBackgroundColor(BRAND_BAR_COLOR);
            ViewCompat.setOnApplyWindowInsetsListener(contentRoot, (view, windowInsets) -> {
                Insets systemAndCutout = windowInsets.getInsets(
                        WindowInsetsCompat.Type.systemBars()
                                | WindowInsetsCompat.Type.displayCutout());
                Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                int bottomInset = Math.max(systemAndCutout.bottom, ime.bottom);
                view.setPadding(
                        systemAndCutout.left,
                        systemAndCutout.top,
                        systemAndCutout.right,
                        bottomInset);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    return WindowInsetsCompat.CONSUMED;
                }
                return windowInsets;
            });
            ViewCompat.requestApplyInsets(contentRoot);
        }
    }
}

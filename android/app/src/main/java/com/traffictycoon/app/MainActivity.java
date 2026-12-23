package com.traffictycoon.app;

import android.content.res.Configuration;
import android.view.Window;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // The app is not restarted when the phone switches between light and dark,
    // so the areas behind the system bars are repainted here.
    @Override
    public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        Window window = getWindow();
        int color = ContextCompat.getColor(this, R.color.window);
        boolean light = getResources().getBoolean(R.bool.light_bars);
        window.setBackgroundDrawableResource(R.color.window);
        window.setStatusBarColor(color);
        window.setNavigationBarColor(color);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
        bars.setAppearanceLightStatusBars(light);
        bars.setAppearanceLightNavigationBars(light);
    }
}

package uz.zumo.marketplace;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Android ilovani fonda o'zi yopgan bo'lsa savedInstanceState bor —
        // web tomon oxirgi sahifani tiklaydi. Qatordan o'chirilsa — noldan boshlanadi.
        LaunchPlugin.restored = savedInstanceState != null;
        registerPlugin(LaunchPlugin.class);
        registerPlugin(BackgroundPlugin.class);
        registerPlugin(DownloadPlugin.class);
        registerPlugin(SmsCodePlugin.class);
        super.onCreate(savedInstanceState);
        limitTextZoom();
        OrderAlertChannel.ensure(this);
        SocialChannel.ensure(this);
        MessageChannel.ensure(this);
        ServiceChannel.ensure(this);
    }

    // Telefonda shrift juda katta qilingan bo'lsa (ko'pincha katta yoshdagilarda, 150–200%)
    // WebView butun matnni shuncha kattalashtirib, ekranlar buzilib ketardi.
    // Kattalashtirishni 130% bilan cheklaymiz: matn baribir kattaroq, lekin joyiga sig'adi.
    private static final int MAX_TEXT_ZOOM = 130;

    private void limitTextZoom() {
        try {
            float scale = getResources().getConfiguration().fontScale;
            int zoom = Math.round(scale * 100);
            int clamped = Math.max(100, Math.min(zoom, MAX_TEXT_ZOOM));
            getBridge().getWebView().getSettings().setTextZoom(clamped);
        } catch (Exception ignored) {
            // WebView hali tayyor bo'lmasa — standart holat qoladi
        }
    }
}

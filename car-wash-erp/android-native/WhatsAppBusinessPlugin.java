package __APP_PACKAGE__;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;

@CapacitorPlugin(name = "WhatsAppBusiness")
public class WhatsAppBusinessPlugin extends Plugin {
    private static final String WHATSAPP_BUSINESS_PACKAGE = "com.whatsapp.w4b";

    @PluginMethod
    public void openChat(PluginCall call) {
        String phone = call.getString("phone", "");
        String message = call.getString("message", "");
        if (!isValidPhone(phone)) {
            call.reject("A valid customer mobile number is required.");
            return;
        }
        if (message == null || message.trim().isEmpty()) {
            call.reject("The WhatsApp message is empty.");
            return;
        }
        try {
            Uri uri = Uri.parse("https://wa.me/" + phone + "?text=" + Uri.encode(message));
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.setPackage(WHATSAPP_BUSINESS_PACKAGE);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (intent.resolveActivity(getContext().getPackageManager()) == null) {
                call.reject("WhatsApp Business is not installed or cannot open customer chat links.");
                return;
            }
            getActivity().startActivity(intent);
            JSObject result = new JSObject();
            result.put("completed", true);
            result.put("destination", phone);
            result.put("packageName", WHATSAPP_BUSINESS_PACKAGE);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not launch WhatsApp Business for " + phone + ".", error);
        }
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String phone = call.getString("phone", "");
        String message = call.getString("message", "");
        String filename = call.getString("filename", "Prime-Auto-Care-Invoice.pdf");
        String contentType = call.getString("contentType", "application/pdf");
        String dataUrl = call.getString("base64Data", "");
        if (!isValidPhone(phone)) {
            call.reject("A valid customer mobile number is required.");
            return;
        }
        if (message == null || message.trim().isEmpty()) {
            call.reject("The WhatsApp caption is empty.");
            return;
        }
        if (!"application/pdf".equalsIgnoreCase(contentType)) {
            call.reject("Only PDF files are supported.");
            return;
        }
        if (dataUrl == null || !dataUrl.startsWith("data:application/pdf;base64,")) {
            call.reject("The PDF content is missing or invalid.");
            return;
        }
        try {
            String encoded = dataUrl.substring(dataUrl.indexOf(',') + 1).replaceAll("\\s", "");
            if (encoded.length() > 24 * 1024 * 1024) {
                call.reject("The PDF is too large to share through WhatsApp.");
                return;
            }
            byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
            if (bytes.length == 0) {
                call.reject("The generated PDF is empty.");
                return;
            }
            File folder = new File(getContext().getCacheDir(), "whatsapp");
            if (!folder.exists() && !folder.mkdirs()) {
                call.reject("Could not prepare the PDF for WhatsApp.");
                return;
            }
            String safeName = filename == null ? "Prime-Auto-Care.pdf" : filename.replaceAll("[^A-Za-z0-9._-]", "_");
            if (!safeName.toLowerCase().endsWith(".pdf")) safeName += ".pdf";
            File output = new File(folder, System.currentTimeMillis() + "-" + safeName);
            try (FileOutputStream stream = new FileOutputStream(output)) {
                stream.write(bytes);
                stream.flush();
            }
            String authority = getContext().getPackageName() + ".primeautocare.fileprovider";
            Uri fileUri = FileProvider.getUriForFile(getContext(), authority, output);
            Intent intent = new Intent(Intent.ACTION_SEND);
            intent.setType("application/pdf");
            intent.putExtra(Intent.EXTRA_STREAM, fileUri);
            intent.putExtra(Intent.EXTRA_TEXT, message);
            // WhatsApp Android's share receiver may use this JID hint to preselect an existing chat.
            intent.putExtra("jid", phone + "@s.whatsapp.net");
            intent.setPackage(WHATSAPP_BUSINESS_PACKAGE);
            intent.setClipData(ClipData.newUri(getContext().getContentResolver(), safeName, fileUri));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            if (intent.resolveActivity(getContext().getPackageManager()) == null) {
                call.reject("WhatsApp Business cannot receive PDF attachments on this device.");
                return;
            }
            getActivity().startActivity(intent);
            JSObject result = new JSObject();
            result.put("completed", true);
            result.put("destination", phone);
            result.put("filename", safeName);
            result.put("packageName", WHATSAPP_BUSINESS_PACKAGE);
            result.put("attachment", true);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not open the PDF in WhatsApp Business. The app keeps the saved copy in Downloads.", error);
        }
    }

    private boolean isValidPhone(String phone) {
        if (phone == null) return false;
        String digits = phone.replaceAll("[^0-9]", "");
        return digits.length() >= 11 && digits.length() <= 15;
    }
}

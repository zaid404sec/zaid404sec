package __APP_PACKAGE__;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.util.Log;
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
    private static final String TAG = "PACWhatsAppShare";
    private static final String WHATSAPP_BUSINESS_PACKAGE = "com.whatsapp.w4b";
    private static final String FILE_PROVIDER_SUFFIX = ".primeautocare.whatsapp.fileprovider";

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
            Log.e(TAG, "Could not open WhatsApp Business chat for " + phone, error);
            call.reject("Could not launch WhatsApp Business for " + phone + ": " +
                    error.getClass().getSimpleName() + " " + String.valueOf(error.getMessage()), error);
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

        String stage = "decode generated PDF";
        File output = null;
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

            stage = "write temporary PDF";
            File folder = new File(getContext().getCacheDir(), "whatsapp");
            if (!folder.exists() && !folder.mkdirs()) {
                call.reject("Could not prepare the PDF cache folder for WhatsApp.");
                return;
            }
            String safeName = filename == null ? "Prime-Auto-Care.pdf" : filename.replaceAll("[^A-Za-z0-9._-]", "_");
            if (!safeName.toLowerCase().endsWith(".pdf")) safeName += ".pdf";
            output = new File(folder, System.currentTimeMillis() + "-" + safeName);
            try (FileOutputStream stream = new FileOutputStream(output)) {
                stream.write(bytes);
                stream.flush();
                stream.getFD().sync();
            }

            stage = "create dedicated WhatsApp FileProvider URI";
            String authority = getContext().getPackageName() + FILE_PROVIDER_SUFFIX;
            Uri fileUri = FileProvider.getUriForFile(getContext(), authority, output);
            if (fileUri == null || !"content".equalsIgnoreCase(fileUri.getScheme()) ||
                    !authority.equals(fileUri.getAuthority())) {
                throw new IllegalStateException("The dedicated WhatsApp FileProvider returned an unexpected URI.");
            }

            // Validate that this app can read the URI before handing it to another package.
            stage = "verify PDF content URI";
            try (android.os.ParcelFileDescriptor descriptor =
                         getContext().getContentResolver().openFileDescriptor(fileUri, "r")) {
                if (descriptor == null) throw new IllegalStateException("The PDF content URI could not be opened by the app.");
            }

            stage = "grant WhatsApp Business temporary PDF access";
            getContext().grantUriPermission(WHATSAPP_BUSINESS_PACKAGE, fileUri, Intent.FLAG_GRANT_READ_URI_PERMISSION);

            stage = "open WhatsApp Business PDF composer (direct customer)";
            Intent directIntent = buildPdfShareIntent(fileUri, safeName, message, phone, true, true);
            try {
                getActivity().startActivity(directIntent);
                resolvePdfShare(call, phone, safeName, authority, "direct-customer-hint");
                return;
            } catch (android.content.ActivityNotFoundException | SecurityException directError) {
                Log.w(TAG, "Direct WhatsApp Business PDF handoff failed; retrying without JID hint.", directError);
            }

            stage = "open WhatsApp Business PDF composer (without recipient hint)";
            Intent packageIntent = buildPdfShareIntent(fileUri, safeName, message, phone, false, true);
            try {
                getActivity().startActivity(packageIntent);
                resolvePdfShare(call, phone, safeName, authority, "whatsapp-business-share");
                return;
            } catch (android.content.ActivityNotFoundException | SecurityException packageError) {
                Log.w(TAG, "Package-restricted WhatsApp Business PDF handoff failed; opening Android share chooser.", packageError);
            }

            stage = "open Android PDF share chooser fallback";
            Intent chooserTarget = buildPdfShareIntent(fileUri, safeName, message, phone, false, false);
            Intent chooser = Intent.createChooser(chooserTarget, "Select WhatsApp Business to share the PDF");
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            chooser.setClipData(ClipData.newUri(getContext().getContentResolver(), safeName, fileUri));
            getActivity().startActivity(chooser);
            resolvePdfShare(call, phone, safeName, authority, "android-share-chooser-fallback");
        } catch (Exception error) {
            Log.e(TAG, "WhatsApp PDF share failed at stage [" + stage + "] for customer " + phone, error);
            String detail = error.getClass().getSimpleName() + ": " + String.valueOf(error.getMessage());
            call.reject("WhatsApp PDF share failed at stage [" + stage + "]. " + detail +
                    ". The PDF is still saved in Downloads.", error);
        }
    }

    private boolean isValidPhone(String phone) {
        if (phone == null) return false;
        String digits = phone.replaceAll("[^0-9]", "");
        return digits.length() >= 11 && digits.length() <= 15;
    }
    private Intent buildPdfShareIntent(Uri fileUri, String filename, String message,
                                       String phone, boolean includeJid, boolean restrictToBusiness) {
        Intent intent = new Intent(Intent.ACTION_SEND);
        intent.setType("application/pdf");
        intent.putExtra(Intent.EXTRA_STREAM, fileUri);
        intent.putExtra(Intent.EXTRA_TEXT, message);
        if (includeJid) intent.putExtra("jid", phone + "@s.whatsapp.net");
        if (restrictToBusiness) intent.setPackage(WHATSAPP_BUSINESS_PACKAGE);
        intent.setClipData(ClipData.newUri(getContext().getContentResolver(), filename, fileUri));
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        return intent;
    }

    private void resolvePdfShare(PluginCall call, String phone, String filename,
                                 String authority, String strategy) {
        JSObject result = new JSObject();
        result.put("completed", true);
        result.put("destination", phone);
        result.put("filename", filename);
        result.put("packageName", WHATSAPP_BUSINESS_PACKAGE);
        result.put("attachment", true);
        result.put("fileProviderAuthority", authority);
        result.put("strategy", strategy);
        call.resolve(result);
    }

}
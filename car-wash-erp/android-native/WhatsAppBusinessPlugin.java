package __APP_PACKAGE__;

import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.graphics.pdf.PdfDocument;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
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
import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import org.json.JSONArray;
import org.json.JSONObject;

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

            stage = "open WhatsApp Business PDF composer for the saved customer";
            Intent directIntent = buildPdfShareIntent(fileUri, safeName, message, phone, true, true);
            getActivity().startActivity(directIntent);
            resolvePdfShare(call, phone, safeName, authority, "whatsapp-business-direct-customer-jid");
        } catch (Exception error) {
            Log.e(TAG, "WhatsApp PDF share failed at stage [" + stage + "] for customer " + phone, error);
            String detail = error.getClass().getSimpleName() + ": " + String.valueOf(error.getMessage());
            call.reject("WhatsApp PDF share failed at stage [" + stage + "]. " + detail +
                    ". The PDF is still saved in Downloads.", error);
        }
    }


    @PluginMethod
    public void saveOutstandingStatement(PluginCall call) {
        try {
            JSONObject statement = call.getObject("statement");
            if (statement == null) throw new IllegalArgumentException("Outstanding statement data is missing.");
            byte[] pdf = createOutstandingPdf(statement);
            String filename = safePdfFilename(statement.optString("filename", "Prime-Auto-Care-Outstanding.pdf"));
            String uri = savePdfToDownloads(pdf, filename, "Customer Statements");
            JSObject result = new JSObject();
            result.put("saved", true);
            result.put("uri", uri);
            result.put("filename", filename);
            result.put("sizeBytes", pdf.length);
            result.put("generator", "android-pdfdocument");
            call.resolve(result);
        } catch (Exception error) {
            Log.e(TAG, "Native outstanding PDF download failed", error);
            call.reject("Outstanding PDF download failed: " + error.getClass().getSimpleName() + ": " + String.valueOf(error.getMessage()), error);
        }
    }

    @PluginMethod
    public void shareOutstandingStatement(PluginCall call) {
        try {
            JSONObject statement = call.getObject("statement");
            if (statement == null) throw new IllegalArgumentException("Outstanding statement data is missing.");
            String phone = statement.optString("phone", "");
            String message = statement.optString("message", "");
            if (!isValidPhone(phone)) throw new IllegalArgumentException("A valid customer mobile number is required.");
            if (message.trim().isEmpty()) throw new IllegalArgumentException("The outstanding WhatsApp caption is empty.");
            byte[] pdf = createOutstandingPdf(statement);
            String filename = safePdfFilename(statement.optString("filename", "Prime-Auto-Care-Outstanding.pdf"));
            JSObject result = shareGeneratedPdf(pdf, filename, phone, message);
            result.put("generator", "android-pdfdocument");
            call.resolve(result);
        } catch (Exception error) {
            Log.e(TAG, "Native outstanding PDF share failed", error);
            call.reject("Outstanding PDF WhatsApp handoff failed: " + error.getClass().getSimpleName() + ": " + String.valueOf(error.getMessage()), error);
        }
    }

    @PluginMethod
    public void createInvoicePdfAndShare(PluginCall call) {
        try {
            JSONObject invoice = call.getObject("invoice");
            JSONObject customer = call.getObject("customer");
            JSONObject business = call.getObject("business");
            JSONArray lines = call.getArray("lines");
            JSONArray payments = call.getArray("payments");
            String phone = call.getString("phone", "");
            String message = call.getString("message", "");
            String filename = safePdfFilename(call.getString("filename", "Prime-Auto-Care-Invoice.pdf"));
            if (invoice == null) throw new IllegalArgumentException("Invoice data is missing.");
            if (!isValidPhone(phone)) throw new IllegalArgumentException("A valid saved customer mobile number is required.");
            if (message.trim().isEmpty()) throw new IllegalArgumentException("The invoice WhatsApp caption is empty.");
            byte[] pdf = createInvoicePdf(invoice, customer == null ? new JSONObject() : customer,
                    business == null ? new JSONObject() : business,
                    lines == null ? new JSONArray() : lines,
                    payments == null ? new JSONArray() : payments);
            String savedUri = "";
            String saveError = "";
            try {
                savedUri = savePdfToDownloads(pdf, filename, "Invoices");
            } catch (Exception localSaveError) {
                saveError = localSaveError.getClass().getSimpleName() + ": " + String.valueOf(localSaveError.getMessage());
                Log.w(TAG, "Invoice PDF local copy could not be saved; continuing with WhatsApp attachment handoff.", localSaveError);
            }
            JSObject result = shareGeneratedPdf(pdf, filename, phone, message);
            result.put("saved", !savedUri.isEmpty());
            if (!savedUri.isEmpty()) result.put("savedUri", savedUri);
            if (!saveError.isEmpty()) result.put("saveError", saveError);
            result.put("sizeBytes", pdf.length);
            result.put("generator", "android-pdfdocument");
            call.resolve(result);
        } catch (Exception error) {
            Log.e(TAG, "Native invoice PDF generation/share failed", error);
            call.reject("Invoice PDF / WhatsApp handoff failed: " + error.getClass().getSimpleName() + ": " + String.valueOf(error.getMessage()), error);
        }
    }

    private String safePdfFilename(String value) {
        String name = value == null ? "Prime-Auto-Care.pdf" : value.replaceAll("[^A-Za-z0-9._-]", "_");
        if (!name.toLowerCase().endsWith(".pdf")) name += ".pdf";
        return name;
    }

    private String savePdfToDownloads(byte[] bytes, String filename, String folderName) throws Exception {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, filename);
            values.put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf");
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Prime Auto Care/" + folderName);
            values.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri uri = getContext().getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new IllegalStateException("Android MediaStore did not create a Downloads entry.");
            try (OutputStream output = getContext().getContentResolver().openOutputStream(uri, "w")) {
                if (output == null) throw new IllegalStateException("Android could not open the Downloads output stream.");
                output.write(bytes);
                output.flush();
            } catch (Exception error) {
                getContext().getContentResolver().delete(uri, null, null);
                throw error;
            }
            ContentValues ready = new ContentValues();
            ready.put(MediaStore.MediaColumns.IS_PENDING, 0);
            getContext().getContentResolver().update(uri, ready, null, null);
            return uri.toString();
        }
        File downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
        File folder = new File(downloads, "Prime Auto Care/" + folderName);
        if (!folder.exists() && !folder.mkdirs()) throw new IllegalStateException("Could not create the public Downloads folder.");
        File output = new File(folder, filename);
        try (FileOutputStream stream = new FileOutputStream(output)) {
            stream.write(bytes);
            stream.flush();
            stream.getFD().sync();
        }
        return Uri.fromFile(output).toString();
    }

    private JSObject shareGeneratedPdf(byte[] bytes, String filename, String phone, String message) throws Exception {
        File folder = new File(getContext().getCacheDir(), "whatsapp");
        if (!folder.exists() && !folder.mkdirs()) throw new IllegalStateException("Could not create the temporary PDF share folder.");
        File output = new File(folder, System.currentTimeMillis() + "-" + filename);
        try (FileOutputStream stream = new FileOutputStream(output)) {
            stream.write(bytes);
            stream.flush();
            stream.getFD().sync();
        }
        String authority = getContext().getPackageName() + FILE_PROVIDER_SUFFIX;
        Uri fileUri = FileProvider.getUriForFile(getContext(), authority, output);
        if (fileUri == null || !"content".equalsIgnoreCase(fileUri.getScheme())) {
            throw new IllegalStateException("Android could not create a readable PDF content URI.");
        }
        try (android.os.ParcelFileDescriptor descriptor =
                     getContext().getContentResolver().openFileDescriptor(fileUri, "r")) {
            if (descriptor == null) throw new IllegalStateException("The generated PDF could not be reopened.");
        }
        getContext().grantUriPermission(WHATSAPP_BUSINESS_PACKAGE, fileUri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        String strategy = "whatsapp-business-direct-customer-jid";
        try {
            Intent direct = buildPdfShareIntent(fileUri, filename, message, phone, true, true);
            if (direct.resolveActivity(getContext().getPackageManager()) == null) {
                throw new IllegalStateException("WhatsApp Business is not installed.");
            }
            getActivity().startActivity(direct);
        } catch (Exception directError) {
            Log.w(TAG, "Direct WhatsApp Business recipient handoff failed; opening attachment chooser.", directError);
            Intent chooserIntent = buildPdfShareIntent(fileUri, filename, message, phone, false, false);
            getActivity().startActivity(Intent.createChooser(chooserIntent, "Share with WhatsApp Business"));
            strategy = "android-share-sheet-fallback";
        }
        JSObject result = new JSObject();
        result.put("completed", true);
        result.put("destination", phone);
        result.put("filename", filename);
        result.put("packageName", WHATSAPP_BUSINESS_PACKAGE);
        result.put("attachment", true);
        result.put("fileProviderAuthority", authority);
        result.put("strategy", strategy);
        result.put("fallback", strategy.equals("android-share-sheet-fallback") ? "android-share-sheet" : "");
        result.put("sizeBytes", bytes.length);
        result.put("uri", fileUri.toString());
        return result;
    }

    private byte[] createOutstandingPdf(JSONObject statement) throws Exception {
        JSONObject customer = statement.optJSONObject("customer");
        JSONObject business = statement.optJSONObject("business");
        JSONArray rows = statement.optJSONArray("rows");
        if (customer == null) customer = new JSONObject();
        if (business == null) business = new JSONObject();
        if (rows == null) rows = new JSONArray();
        PdfDocument document = new PdfDocument();
        int pageNumber = 1;
        PdfDocument.Page page = document.startPage(new PdfDocument.PageInfo.Builder(595, 842, pageNumber).create());
        Canvas canvas = page.getCanvas();
        float y = drawStatementHeader(canvas, customer, business, statement, false);
        y = drawOutstandingTableHeader(canvas, y);
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            if (row == null) continue;
            if (y > 735) {
                document.finishPage(page);
                pageNumber++;
                page = document.startPage(new PdfDocument.PageInfo.Builder(595, 842, pageNumber).create());
                canvas = page.getCanvas();
                y = drawStatementHeader(canvas, customer, business, statement, true);
                y = drawOutstandingTableHeader(canvas, y);
            }
            drawOutstandingRow(canvas, row, y, i);
            y += 43;
        }
        if (y > 740) {
            document.finishPage(page);
            pageNumber++;
            page = document.startPage(new PdfDocument.PageInfo.Builder(595, 842, pageNumber).create());
            canvas = page.getCanvas();
            y = drawStatementHeader(canvas, customer, business, statement, true);
        }
        drawTotalBand(canvas, y + 8, statement.optString("total", "₹0.00"), "TOTAL OUTSTANDING");
        drawText(canvas, "If you have already paid, please share your UPI / bank reference so we can update the account.", 32, y + 72, 8, 0xff536071, false);
        drawText(canvas, "Thank you for choosing Prime Auto Care.", 32, y + 90, 9, 0xff936d2b, true);
        drawText(canvas, "Prepared " + statement.optString("preparedOn", ""), 32, 812, 7, 0xff87909d, false);
        document.finishPage(page);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        document.writeTo(output);
        document.close();
        byte[] bytes = output.toByteArray();
        if (bytes.length < 500 || bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F') {
            throw new IllegalStateException("Android PDF renderer returned an invalid statement.");
        }
        return bytes;
    }

    private float drawStatementHeader(Canvas canvas, JSONObject customer, JSONObject business, JSONObject statement, boolean continued) {
        canvas.drawColor(Color.WHITE);
        Paint navy = paint(0xff1d2938, true);
        canvas.drawRect(0, 0, 595, 112, navy);
        drawText(canvas, business.optString("name", "PRIME AUTO CARE").toUpperCase(), 32, 42, 21, Color.WHITE, true);
        drawText(canvas, "CUSTOMER ACCOUNT · OUTSTANDING STATEMENT" + (continued ? " · CONTINUED" : ""), 32, 64, 9, 0xffe8c98b, true);
        drawText(canvas, business.optString("phone", "+91 77779 70261") + "  ·  " + business.optString("address", "Surat, Gujarat"), 32, 88, 8, 0xffe1e6ed, false);
        drawText(canvas, "CUSTOMER", 32, 139, 7, 0xff9a7438, true);
        drawText(canvas, customer.optString("name", "Customer"), 32, 161, 14, 0xff202a36, true);
        drawText(canvas, "Mobile: " + customer.optString("phone", "—"), 32, 180, 8, 0xff536071, false);
        String vehicles = customer.optString("vehicles", "—");
        drawWrapped(canvas, "Vehicles: " + vehicles, 32, 199, 520, 8, 11, 2, 0xff536071, false);
        drawText(canvas, "BILLS WITH PENDING BALANCES", 32, 238, 10, 0xff263548, true);
        drawText(canvas, "Review the bill number, date, vehicle, payments and due amount below.", 32, 254, 7, 0xff697587, false);
        return 276;
    }

    private float drawOutstandingTableHeader(Canvas canvas, float y) {
        int[] widths = new int[]{72, 58, 104, 60, 60, 105, 68};
        String[] labels = new String[]{"Invoice", "Date", "Vehicle", "Bill", "Paid", "Reference / UTR", "Due"};
        float x = 30;
        Paint fill = paint(0xff263548, true);
        canvas.drawRect(30, y, 565, y + 28, fill);
        for (int i = 0; i < labels.length; i++) {
            drawWrapped(canvas, labels[i], x + 4, y + 11, widths[i] - 7, 7, 8, 2, Color.WHITE, true);
            x += widths[i];
        }
        return y + 31;
    }

    private void drawOutstandingRow(Canvas canvas, JSONObject row, float y, int index) {
        int[] widths = new int[]{72, 58, 104, 60, 60, 105, 68};
        String[] values = new String[]{
            row.optString("invoice", "—"), row.optString("date", "—"), row.optString("vehicle", "—"),
            row.optString("bill", "—"), row.optString("paid", "—"), row.optString("reference", "—"), row.optString("due", "—")
        };
        if (index % 2 == 0) {
            Paint shade = paint(0xfff1f4f7, false);
            canvas.drawRect(30, y, 565, y + 42, shade);
        }
        Paint line = paint(0xffd8dee7, false);
        canvas.drawLine(30, y + 42, 565, y + 42, line);
        float x = 30;
        for (int i = 0; i < values.length; i++) {
            drawWrapped(canvas, values[i], x + 4, y + 13, widths[i] - 7, 7, 9, 3, 0xff27313d, i == 0 || i == 6);
            x += widths[i];
        }
    }

    private byte[] createInvoicePdf(JSONObject invoice, JSONObject customer, JSONObject business, JSONArray lines, JSONArray payments) throws Exception {
        PdfDocument document = new PdfDocument();
        int pageNumber = 1;
        PdfDocument.Page page = document.startPage(new PdfDocument.PageInfo.Builder(595, 842, pageNumber).create());
        Canvas canvas = page.getCanvas();
        canvas.drawColor(Color.WHITE);
        Paint navy = paint(0xff1d2938, true);
        canvas.drawRect(0, 0, 595, 105, navy);
        drawText(canvas, business.optString("name", "PRIME AUTO CARE").toUpperCase(), 32, 42, 22, Color.WHITE, true);
        drawText(canvas, "INVOICE / VEHICLE SERVICE BILL", 32, 65, 9, 0xffe8c98b, true);
        drawText(canvas, business.optString("phone", "+91 77779 70261") + " · " + business.optString("address", "Surat, Gujarat"), 32, 87, 8, 0xffe1e6ed, false);
        drawText(canvas, "INVOICE NO. " + invoice.optString("number", "—"), 32, 133, 12, 0xff202a36, true);
        drawText(canvas, "DATE " + invoice.optString("date", "—"), 390, 133, 10, 0xff536071, true);
        drawText(canvas, "BILL TO", 32, 169, 7, 0xff9a7438, true);
        drawText(canvas, customer.optString("name", "Customer"), 32, 188, 13, 0xff202a36, true);
        drawText(canvas, customer.optString("phone", "—"), 32, 205, 8, 0xff536071, false);
        drawText(canvas, "VEHICLE", 315, 169, 7, 0xff9a7438, true);
        drawText(canvas, invoice.optString("vehicleNumber", "—"), 315, 188, 13, 0xff202a36, true);
        drawText(canvas, invoice.optString("vehicleName", "") + " · " + invoice.optString("vehicleType", ""), 315, 205, 8, 0xff536071, false);
        float y = 236;
        int[] widths = new int[]{235, 48, 76, 76, 100};
        String[] headers = new String[]{"DESCRIPTION", "QTY", "RATE", "DISCOUNT", "AMOUNT"};
        float x = 30;
        Paint headerFill = paint(0xff263548, true);
        canvas.drawRect(30, y, 565, y + 26, headerFill);
        for (int i = 0; i < headers.length; i++) {
            drawWrapped(canvas, headers[i], x + 4, y + 11, widths[i] - 7, 7, 8, 2, Color.WHITE, true);
            x += widths[i];
        }
        y += 29;
        for (int index = 0; index < lines.length(); index++) {
            JSONObject row = lines.optJSONObject(index);
            if (row == null) continue;
            if (y > 710) {
                document.finishPage(page);
                pageNumber++;
                page = document.startPage(new PdfDocument.PageInfo.Builder(595, 842, pageNumber).create());
                canvas = page.getCanvas();
                canvas.drawColor(Color.WHITE);
                drawText(canvas, "PRIME AUTO CARE · INVOICE " + invoice.optString("number", ""), 32, 42, 12, 0xff202a36, true);
                y = 70;
            }
            if (index % 2 == 0) canvas.drawRect(30, y, 565, y + 38, paint(0xfff1f4f7, false));
            String[] values = new String[]{row.optString("name", "Service"), row.optString("qty", "1"), row.optString("rate", "—"), row.optString("discount", "₹0.00"), row.optString("amount", "—")};
            x = 30;
            for (int col = 0; col < values.length; col++) {
                drawWrapped(canvas, values[col], x + 4, y + 13, widths[col] - 7, 8, 10, 3, 0xff27313d, col == 0 || col == 4);
                x += widths[col];
            }
            y += 39;
        }
        if (y > 500) {
            document.finishPage(page);
            pageNumber++;
            page = document.startPage(new PdfDocument.PageInfo.Builder(595, 842, pageNumber).create());
            canvas = page.getCanvas();
            canvas.drawColor(Color.WHITE);
            y = 65;
        }
        drawText(canvas, "SUBTOTAL  " + invoice.optString("subtotal", "—"), 340, y + 26, 9, 0xff536071, false);
        drawText(canvas, "DISCOUNT  " + invoice.optString("discount", "₹0.00"), 340, y + 44, 9, 0xff536071, false);
        drawText(canvas, "TAX / GST  " + invoice.optString("tax", "₹0.00"), 340, y + 62, 9, 0xff536071, false);
        drawTotalBand(canvas, y + 76, invoice.optString("grandTotal", "—"), "GRAND TOTAL");
        float paidY = y + 136;
        drawText(canvas, "PAYMENTS", 32, paidY, 9, 0xff263548, true);
        for (int p = 0; p < payments.length(); p++) {
            JSONObject payment = payments.optJSONObject(p);
            if (payment == null) continue;
            String detail = payment.optString("date", "—") + " · " + payment.optString("mode", "—") + " · " + payment.optString("amount", "—");
            String reference = payment.optString("reference", "");
            if (!reference.isEmpty()) detail += " · UTR " + reference;
            drawText(canvas, detail, 32, paidY + 17 + (p * 14), 8, 0xff536071, false);
        }
        float received = paidY + 25 + (payments.length() * 14);
        drawText(canvas, "TOTAL RECEIVED  " + invoice.optString("paid", "₹0.00"), 32, received, 9, 0xff236a4f, true);
        drawText(canvas, "BALANCE DUE  " + invoice.optString("balance", "₹0.00"), 32, received + 18, 10, 0xff9a352a, true);
        drawText(canvas, "Thank you for choosing Prime Auto Care.", 32, received + 52, 11, 0xff936d2b, true);
        drawText(canvas, business.optString("terms", "Please retain this invoice for your records. Drive safe!"), 32, received + 69, 8, 0xff536071, false);
        document.finishPage(page);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        document.writeTo(output);
        document.close();
        byte[] bytes = output.toByteArray();
        if (bytes.length < 500 || bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F') throw new IllegalStateException("Android invoice renderer returned an invalid PDF.");
        return bytes;
    }

    private void drawTotalBand(Canvas canvas, float y, String total, String label) {
        Paint navy = paint(0xff263548, true);
        canvas.drawRoundRect(30, y, 565, y + 48, 8, 8, navy);
        drawText(canvas, label, 44, y + 20, 8, Color.WHITE, true);
        drawText(canvas, total, 390, y + 30, 16, 0xffffdda0, true);
    }

    private Paint paint(int color, boolean bold) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(color);
        p.setTypeface(bold ? Typeface.create(Typeface.DEFAULT, Typeface.BOLD) : Typeface.create(Typeface.DEFAULT, Typeface.NORMAL));
        return p;
    }

    private void drawText(Canvas canvas, String value, float x, float y, float size, int color, boolean bold) {
        Paint p = paint(color, bold);
        p.setTextSize(size);
        canvas.drawText(value == null ? "" : value, x, y, p);
    }

    private void drawWrapped(Canvas canvas, String value, float x, float y, float width, float size, float lineHeight, int maxLines, int color, boolean bold) {
        Paint p = paint(color, bold);
        p.setTextSize(size);
        String text = value == null ? "" : value.replace('\n', ' ').trim();
        if (text.isEmpty()) text = "—";
        String[] words = text.split("\\s+");
        StringBuilder line = new StringBuilder();
        int lineCount = 0;
        for (String word : words) {
            String candidate = line.length() == 0 ? word : line + " " + word;
            if (p.measureText(candidate) > width && line.length() > 0) {
                canvas.drawText(line.toString(), x, y + (lineCount * lineHeight), p);
                lineCount++;
                line.setLength(0);
                line.append(word);
                if (lineCount >= maxLines - 1) break;
            } else {
                line.setLength(0);
                line.append(candidate);
            }
        }
        if (lineCount < maxLines) {
            String last = line.toString();
            while (p.measureText(last) > width && last.length() > 1) last = last.substring(0, last.length() - 1);
            canvas.drawText(last, x, y + (lineCount * lineHeight), p);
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
        intent.putExtra(Intent.EXTRA_TITLE, "Prime Auto Care · " + filename);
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
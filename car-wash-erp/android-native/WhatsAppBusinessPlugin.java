package __APP_PACKAGE__;

import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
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
        String filename = safePdfFilename(call.getString("filename", "Prime-Auto-Care-Invoice.pdf"));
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
            // Reuse the same tested FileProvider + direct-intent + chooser-fallback
            // path used by invoice and outstanding PDFs. Avoid a second, weaker
            // direct-only implementation that fails when WhatsApp rejects JID routing.
            JSObject result = shareGeneratedPdf(bytes, filename, phone, message);
            result.put("generator", "provided-pdf");
            call.resolve(result);
        } catch (Exception error) {
            Log.e(TAG, "WhatsApp PDF share failed for customer " + phone, error);
            call.reject("WhatsApp PDF share failed: " + error.getClass().getSimpleName() +
                    ": " + String.valueOf(error.getMessage()), error);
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
        JSONObject lastPayment = statement.optJSONObject("lastPayment");
        JSONArray rows = statement.optJSONArray("rows");
        if (customer == null) customer = new JSONObject();
        if (business == null) business = new JSONObject();
        if (lastPayment == null) lastPayment = new JSONObject();
        if (rows == null) rows = new JSONArray();
        PdfDocument document = new PdfDocument();
        int pageNumber = 1;
        PdfDocument.Page page = document.startPage(new PdfDocument.PageInfo.Builder(595, 842, pageNumber).create());
        Canvas canvas = page.getCanvas();
        float y = drawStatementHeader(canvas, customer, business, statement, false);

        // Summary cards use the same order and labels as the supplied statement sample.
        String[] summaryLabels = new String[]{"TOTAL INVOICED", "TOTAL PAID", "OUTSTANDING DUE"};
        String[] summaryValues = new String[]{
                statement.optString("totalInvoiced", "—"),
                statement.optString("totalPaid", "—"),
                statement.optString("total", "—")
        };
        int[] summaryX = new int[]{30, 211, 392};
        for (int i = 0; i < summaryLabels.length; i++) {
            Paint card = paint(i == 2 ? 0xff101113 : 0xfff3f3f1, true);
            canvas.drawRoundRect(summaryX[i], y, summaryX[i] + 173, y + 52, 8, 8, card);
            drawText(canvas, summaryLabels[i], summaryX[i] + 10, y + 17, 7, i == 2 ? 0xffe6c36e : 0xff686868, true);
            drawText(canvas, summaryValues[i], summaryX[i] + 10, y + 39, 13, i == 2 ? Color.WHITE : 0xff171717, true);
        }
        y += 63;
        y = drawOutstandingTableHeader(canvas, y);
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            if (row == null) continue;
            if (y > 620) {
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
        if (y > 620) {
            document.finishPage(page);
            pageNumber++;
            page = document.startPage(new PdfDocument.PageInfo.Builder(595, 842, pageNumber).create());
            canvas = page.getCanvas();
            y = drawStatementHeader(canvas, customer, business, statement, true);
        }
        drawTotalBand(canvas, y + 8, statement.optString("total", "₹0.00"), "TOTAL OUTSTANDING AMOUNT");
        drawText(canvas, "PAYMENT UPDATE / NOTES", 32, y + 76, 8, 0xff171717, true);
        drawWrapped(canvas, "LAST PAYMENT: " + lastPayment.optString("date", "—") +
                "  |  PAYMENT MODE / REFERENCE: " + lastPayment.optString("mode", "—") +
                " / " + lastPayment.optString("reference", "—"),
                32, y + 94, 530, 7, 9, 2, 0xff555555, false);
        drawWrapped(canvas, "Please clear the outstanding amount. If payment has already been made, contact us with the transaction reference so we can update the account.",
                32, y + 119, 530, 7, 9, 3, 0xff686868, false);
        float signY = y + 160;
        canvas.drawLine(32, signY, 260, signY, paint(0xffd8d2c5, false));
        canvas.drawLine(330, signY, 563, signY, paint(0xffd8d2c5, false));
        drawText(canvas, "CUSTOMER ACKNOWLEDGEMENT", 32, signY + 15, 7, 0xff686868, true);
        drawText(canvas, "PRIME AUTO CARE AUTHORISED SIGNATURE", 330, signY + 15, 7, 0xff686868, true);
        drawText(canvas, "Prepared " + statement.optString("preparedOn", ""), 32, 812, 7, 0xff777777, false);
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
        Paint black = paint(0xff101113, true);
        Paint gold = paint(0xffc99a35, true);
        Paint line = paint(0xffded8c9, false);
        canvas.drawRect(0, 0, 595, 108, black);
        drawPageFrame(canvas);
        drawBrandLogo(canvas, 28, 16, 82, 76);
        drawText(canvas, business.optString("name", "PRIME AUTO CARE").toUpperCase(), 122, 38, 22, 0xfff0cf7b, true);
        drawText(canvas, "CAR WASH & CLEANING", 122, 57, 9, Color.WHITE, true);
        drawText(canvas, "Prime Care for a Perfect Shine", 122, 72, 8, 0xffe5c36d, false);
        drawWrapped(canvas, business.optString("phone", "+91 9712033444") + "  |  WHATSAPP " +
                business.optString("whatsapp", "+91 7777970261") + "  |  " +
                business.optString("address", "Fulwadi, Surat, Gujarat 395004"),
                390, 28, 176, 7, 9, 5, 0xfff1e6c9, true);
        drawText(canvas, "OPEN DAILY " + business.optString("openingTime", "08:30") + " - " +
                business.optString("closingTime", "19:30"), 390, 91, 6.5f, Color.WHITE, false);

        canvas.drawRect(30, 112, 565, 145, paint(0xfff7f7f5, false));
        canvas.drawRect(30, 112, 565, 115, gold);
        drawText(canvas, "OUTSTANDING STATEMENT" + (continued ? " · CONTINUED" : ""), 32, 137, 17, 0xff111113, true);
        drawText(canvas, "STATEMENT NO.", 32, 164, 7, 0xff686868, true);
        drawText(canvas, statement.optString("statementNumber", "—"), 32, 181, 9, 0xff171717, true);
        drawText(canvas, "STATEMENT DATE", 224, 164, 7, 0xff686868, true);
        drawText(canvas, statement.optString("preparedOn", "—"), 224, 181, 9, 0xff171717, true);
        drawText(canvas, "PAYMENT DUE BY", 400, 164, 7, 0xff686868, true);
        drawText(canvas, statement.optString("paymentDueBy", "—"), 400, 181, 9, 0xff171717, true);

        canvas.drawRect(30, 193, 565, 216, gold);
        drawText(canvas, "CUSTOMER & VEHICLE DETAILS", 40, 208, 9, Color.BLACK, true);
        drawText(canvas, "CUSTOMER NAME", 42, 237, 7, 0xff686868, true);
        drawWrapped(canvas, customer.optString("name", "Customer"), 42, 254, 260, 10, 12, 2, 0xff171717, true);
        drawText(canvas, "MOBILE NUMBER", 320, 237, 7, 0xff686868, true);
        drawWrapped(canvas, customer.optString("phone", "—"), 320, 254, 238, 9, 11, 2, 0xff171717, true);
        drawText(canvas, "VEHICLES / ACCOUNT PERIOD", 42, 272, 7, 0xff686868, true);
        drawWrapped(canvas, customer.optString("vehicles", "—") + "  |  " +
                statement.optString("accountPeriod", "—"), 42, 287, 516, 8, 10, 2, 0xff555555, false);
        canvas.drawLine(30, 299, 565, 299, line);
        return 307;
    }

    private float drawOutstandingTableHeader(Canvas canvas, float y) {
        int[] widths = new int[]{72, 190, 78, 82, 103};
        String[] labels = new String[]{"INVOICE / DATE", "SERVICE / VEHICLE", "INVOICE (Rs.)", "PAID (Rs.)", "BALANCE (Rs.)"};
        float x = 30;
        Paint fill = paint(0xff101113, true);
        canvas.drawRoundRect(30, y, 565, y + 28, 5, 5, fill);
        for (int i = 0; i < labels.length; i++) {
            drawWrapped(canvas, labels[i], x + 4, y + 11, widths[i] - 7, 6.7f, 8, 2, 0xffefcf82, true);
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
        drawPageFrame(canvas);

        Paint black = paint(0xff101113, true);
        Paint gold = paint(0xffc99a35, true);
        Paint pale = paint(0xfff4f4f2, false);
        Paint line = paint(0xffded8c9, false);
        canvas.drawRect(0, 0, 595, 108, black);
        drawBrandLogo(canvas, 28, 16, 82, 76);
        drawText(canvas, business.optString("name", "PRIME AUTO CARE").toUpperCase(), 122, 38, 22, 0xfff0cf7b, true);
        drawText(canvas, "CAR WASH & CLEANING", 122, 57, 9, Color.WHITE, true);
        drawText(canvas, "Prime Care for a Perfect Shine", 122, 72, 8, 0xffe5c36d, false);
        drawWrapped(canvas, "CAR WASH  |  FOAM WASH  |  INTERIOR CLEANING  |  ENGINE CLEANING  |  CUTTING / RUBBING POLISH",
                122, 89, 286, 6.5f, 8, 2, Color.WHITE, false);
        drawWrapped(canvas, "CALL " + business.optString("phone", "+91 9712033444") +
                "  WHATSAPP " + business.optString("whatsapp", "+91 7777970261") +
                "  " + business.optString("address", "Fulwadi, Surat, Gujarat 395004"),
                418, 29, 148, 7, 9, 5, 0xfff1e6c9, true);
        drawText(canvas, "OPEN DAILY " + business.optString("openingTime", "08:30") + " - " +
                business.optString("closingTime", "19:30"), 418, 91, 6.5f, Color.WHITE, false);

        canvas.drawRect(30, 112, 565, 145, paint(0xfff7f7f5, false));
        canvas.drawRect(30, 112, 565, 115, gold);
        drawText(canvas, invoice.optBoolean("gstRegistered", false) ? "TAX / SERVICE INVOICE" : "SERVICE INVOICE",
                32, 137, 18, 0xff111113, true);
        drawText(canvas, "INVOICE NO.", 32, 165, 7, 0xff686868, true);
        drawText(canvas, invoice.optString("number", "—"), 32, 183, 10, 0xff171717, true);
        drawText(canvas, "INVOICE DATE", 224, 165, 7, 0xff686868, true);
        drawText(canvas, invoice.optString("date", "—"), 224, 183, 10, 0xff171717, true);
        drawText(canvas, "SERVICE / DELIVERY TIME", 400, 165, 7, 0xff686868, true);
        drawText(canvas, invoice.optString("serviceTime", "—"), 400, 183, 10, 0xff171717, true);
        canvas.drawLine(30, 193, 565, 193, line);

        canvas.drawRect(30, 202, 565, 225, gold);
        drawText(canvas, "CUSTOMER & VEHICLE DETAILS", 40, 217, 9, Color.BLACK, true);
        drawText(canvas, "CUSTOMER NAME", 42, 244, 7, 0xff686868, true);
        drawWrapped(canvas, customer.optString("name", "Customer"), 42, 261, 235, 10, 12, 2, 0xff171717, true);
        drawText(canvas, "MOBILE NUMBER", 292, 244, 7, 0xff686868, true);
        drawWrapped(canvas, customer.optString("phone", "—"), 292, 261, 118, 9, 11, 2, 0xff171717, true);
        drawText(canvas, "VEHICLE MODEL", 425, 244, 7, 0xff686868, true);
        drawWrapped(canvas, invoice.optString("vehicleName", invoice.optString("vehicleType", "—")), 425, 261, 132, 9, 11, 2, 0xff171717, true);
        drawText(canvas, "VEHICLE REGISTRATION NUMBER", 42, 286, 7, 0xff686868, true);
        drawWrapped(canvas, invoice.optString("vehicleNumber", "—"), 42, 302, 235, 9, 11, 2, 0xff171717, true);
        drawText(canvas, "KM / ODOMETER (OPTIONAL)", 292, 286, 7, 0xff686868, true);
        drawText(canvas, invoice.optString("odometer", "—"), 292, 302, 9, 0xff171717, true);
        drawText(canvas, "SERVICE TEAM", 425, 286, 7, 0xff686868, true);
        drawWrapped(canvas, invoice.optString("serviceTeam", "—"), 425, 302, 132, 8, 10, 2, 0xff171717, true);

        float y = 322;
        int[] widths = new int[]{238, 112, 86, 99};
        String[] headers = new String[]{"SERVICE / WORK DESCRIPTION", "VEHICLE / QTY", "RATE (Rs.)", "AMOUNT (Rs.)"};
        canvas.drawRoundRect(30, y, 565, y + 28, 5, 5, black);
        float x = 30;
        for (int col = 0; col < headers.length; col++) {
            drawWrapped(canvas, headers[col], x + 5, y + 17, widths[col] - 9, 7, 8, 2, 0xffefcf82, true);
            x += widths[col];
        }
        y += 30;
        for (int index = 0; index < lines.length(); index++) {
            JSONObject row = lines.optJSONObject(index);
            if (row == null) continue;
            if (y > 610) {
                document.finishPage(page);
                pageNumber++;
                page = document.startPage(new PdfDocument.PageInfo.Builder(595, 842, pageNumber).create());
                canvas = page.getCanvas();
                canvas.drawColor(Color.WHITE);
                drawPageFrame(canvas);
                canvas.drawRect(0, 0, 595, 66, black);
                drawBrandLogo(canvas, 28, 9, 48, 48);
                drawText(canvas, "PRIME AUTO CARE · INVOICE " + invoice.optString("number", ""), 88, 38, 12, 0xfff0cf7b, true);
                y = 82;
                canvas.drawRoundRect(30, y, 565, y + 28, 5, 5, black);
                x = 30;
                for (int col = 0; col < headers.length; col++) {
                    drawWrapped(canvas, headers[col], x + 5, y + 17, widths[col] - 9, 7, 8, 2, 0xffefcf82, true);
                    x += widths[col];
                }
                y += 30;
            }
            if (index % 2 == 0) canvas.drawRect(30, y, 565, y + 38, pale);
            canvas.drawLine(30, y + 38, 565, y + 38, line);
            String service = row.optString("name", "Service");
            String description = row.optString("description", "");
            drawWrapped(canvas, service + (description.isEmpty() ? "" : " · " + description), 35, y + 13, widths[0] - 10, 7.5f, 9, 3, 0xff202020, true);
            drawWrapped(canvas, invoice.optString("vehicleType", "Vehicle") + " / " +
                    row.optString("qty", "1") + " " + row.optString("unit", ""), 273, y + 13, widths[1] - 10, 7.5f, 9, 3, 0xff202020, false);
            drawWrapped(canvas, row.optString("rate", "—"), 385, y + 13, widths[2] - 10, 7.5f, 9, 3, 0xff202020, false);
            drawWrapped(canvas, row.optString("amount", "—"), 471, y + 13, widths[3] - 10, 7.5f, 9, 3, 0xff202020, true);
            y += 39;
        }
        if (y > 450) {
            document.finishPage(page);
            pageNumber++;
            page = document.startPage(new PdfDocument.PageInfo.Builder(595, 842, pageNumber).create());
            canvas = page.getCanvas();
            canvas.drawColor(Color.WHITE);
            drawPageFrame(canvas);
            canvas.drawRect(0, 0, 595, 66, black);
            drawBrandLogo(canvas, 28, 9, 48, 48);
            drawText(canvas, "PRIME AUTO CARE · INVOICE " + invoice.optString("number", ""), 88, 38, 12, 0xfff0cf7b, true);
            y = 88;
        }
        float notesTop = y + 12;
        drawText(canvas, "WORK NOTES / CUSTOMER REQUEST", 32, notesTop + 10, 8, 0xff171717, true);
        drawWrapped(canvas, invoice.optString("notes", "No additional customer request recorded."), 32, notesTop + 28, 270, 7.5f, 10, 4, 0xff555555, false);
        float summaryX = 340;
        drawText(canvas, "SUBTOTAL", summaryX, notesTop + 10, 8, 0xff686868, true);
        drawText(canvas, invoice.optString("subtotal", "—"), 485, notesTop + 10, 8, 0xff171717, true);
        drawText(canvas, "DISCOUNT", summaryX, notesTop + 28, 8, 0xff686868, true);
        drawText(canvas, invoice.optString("discount", "₹0.00"), 485, notesTop + 28, 8, 0xff171717, true);
        if (invoice.optBoolean("gstRegistered", false)) {
            drawText(canvas, "GST / TAX", summaryX, notesTop + 46, 8, 0xff686868, true);
            drawText(canvas, invoice.optString("tax", "₹0.00"), 485, notesTop + 46, 8, 0xff171717, true);
        }
        drawTotalBand(canvas, notesTop + 58, invoice.optString("grandTotal", "—"), "GRAND TOTAL");

        float paymentY = notesTop + 122;
        canvas.drawRect(30, paymentY, 565, paymentY + 22, gold);
        drawText(canvas, "PAYMENT DETAILS", 40, paymentY + 15, 8, Color.BLACK, true);
        String paymentMode = payments.length() == 1 ? payments.optJSONObject(0).optString("mode", "—") : (payments.length() > 1 ? "Multiple" : "Not recorded");
        drawText(canvas, "PAYMENT MODE", 42, paymentY + 40, 7, 0xff686868, true);
        drawWrapped(canvas, paymentMode, 42, paymentY + 56, 118, 8, 10, 2, 0xff171717, true);
        drawText(canvas, "AMOUNT RECEIVED (Rs.)", 176, paymentY + 40, 7, 0xff686868, true);
        drawText(canvas, invoice.optString("paid", "₹0.00"), 176, paymentY + 56, 8, 0xff171717, true);
        drawText(canvas, "BALANCE DUE (Rs.)", 350, paymentY + 40, 7, 0xff686868, true);
        drawText(canvas, invoice.optString("balance", "₹0.00"), 350, paymentY + 56, 8, 0xff171717, true);
        drawText(canvas, "PAYMENT STATUS", 462, paymentY + 40, 7, 0xff686868, true);
        String status = invoice.optString("balance", "₹0.00").contains("0.00") ? "PAID" : "DUE";
        drawText(canvas, status, 462, paymentY + 56, 8, status.equals("PAID") ? 0xff236a4f : 0xff9a352a, true);

        float detailY = paymentY + 75;
        int paymentLimit = Math.min(payments.length(), 3);
        for (int p = 0; p < paymentLimit; p++) {
            JSONObject payment = payments.optJSONObject(p);
            if (payment == null) continue;
            String detail = payment.optString("date", "—") + " · " + payment.optString("mode", "—") +
                    " · " + payment.optString("amount", "—");
            String reference = payment.optString("reference", "");
            if (!reference.isEmpty()) detail += " · UTR " + reference;
            drawWrapped(canvas, detail, 32, detailY, 530, 7, 9, 2, 0xff666666, false);
            detailY += 12;
        }
        if (payments.length() > paymentLimit) {
            drawText(canvas, (payments.length() - paymentLimit) + " additional payment receipt(s) recorded.", 32, detailY, 7, 0xff666666, false);
            detailY += 12;
        }
        float footerY = Math.max(detailY + 18, 730);
        drawText(canvas, "THANK YOU FOR CHOOSING PRIME AUTO CARE!", 32, footerY, 9, 0xff171717, true);
        drawWrapped(canvas, "Please check your vehicle and services before leaving. Keep this invoice for your records.", 32, footerY + 16, 530, 7, 9, 2, 0xff686868, false);
        canvas.drawLine(32, footerY + 55, 270, footerY + 55, line);
        canvas.drawLine(325, footerY + 55, 563, footerY + 55, line);
        drawText(canvas, "CUSTOMER SIGNATURE", 32, footerY + 70, 7, 0xff686868, true);
        drawText(canvas, "AUTHORISED SIGNATURE", 325, footerY + 70, 7, 0xff686868, true);
        drawText(canvas, "For PRIME AUTO CARE", 325, footerY + 84, 7, 0xff936d2b, true);

        document.finishPage(page);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        document.writeTo(output);
        document.close();
        byte[] bytes = output.toByteArray();
        if (bytes.length < 500 || bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F') throw new IllegalStateException("Android invoice renderer returned an invalid PDF.");
        return bytes;
    }

    private void drawPageFrame(Canvas canvas) {
        Paint frame = paint(0xffc6a15b, false);
        frame.setStyle(Paint.Style.STROKE);
        frame.setStrokeWidth(1.1f);
        canvas.drawRect(12, 12, 583, 830, frame);
    }

    private void drawBrandLogo(Canvas canvas, float left, float top, float maxWidth, float maxHeight) {
        int resource = getContext().getResources().getIdentifier("prime_auto_care_logo", "drawable", getContext().getPackageName());
        if (resource == 0) return;
        Bitmap bitmap = BitmapFactory.decodeResource(getContext().getResources(), resource);
        if (bitmap == null) return;
        try {
            float scale = Math.min(maxWidth / bitmap.getWidth(), maxHeight / bitmap.getHeight());
            float width = bitmap.getWidth() * scale;
            float height = bitmap.getHeight() * scale;
            float x = left + (maxWidth - width) / 2f;
            float y = top + (maxHeight - height) / 2f;
            Paint imagePaint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
            canvas.drawBitmap(bitmap, null, new RectF(x, y, x + width, y + height), imagePaint);
        } finally {
            bitmap.recycle();
        }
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
        return digits.length() >= 8 && digits.length() <= 15 && !digits.startsWith("0");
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
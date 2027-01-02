import { build } from 'esbuild';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pdfMakeSource = path.join(root, 'node_modules', 'pdfmake', 'build', 'pdfmake.min.js');
const pdfMakeFontsSource = path.join(root, 'node_modules', 'pdfmake', 'build', 'vfs_fonts.js');
const pdfMakeTarget = path.join(root, 'pdfmake.bundle.min.js');
const pdfMakeFontsTarget = path.join(root, 'pdfmake-vfs.js');
const excelJsSource = path.join(root, 'node_modules', '@andreeewill', 'exceljs', 'dist', 'exceljs.min.js');
const excelJsTarget = path.join(root, 'exceljs.bundle.min.js');
const nativeBundleTarget = path.join(root, 'invoice-native.bundle.js');
const reportBundleTarget = path.join(root, 'report-export.bundle.js');
const cloudBundleTarget = path.join(root, 'cloud-sync.bundle.js');
const aiDraftBundleTarget = path.join(root, 'ai-drafts.bundle.js');
const notificationsBundleTarget = path.join(root, 'notifications-native.bundle.js');
const communicationsBundleTarget = path.join(root, 'communications.bundle.js');
const nativeLinksBundleTarget = path.join(root, 'native-links.bundle.js');
const bookingsBundleTarget = path.join(root, 'bookings.bundle.js');
const vehicleScannerBundleTarget = path.join(root, 'vehicle-scanner.bundle.js');
const additionalWorkBundleTarget = path.join(root, 'additional-work.bundle.js');
const marketingCrmBundleTarget = path.join(root, 'marketing-crm.bundle.js');
const purchaseModelBundleTarget = path.join(root, 'purchase-model.bundle.js');
const serviceModelBundleTarget = path.join(root, 'service-model.bundle.js');
const attendanceMessageModelBundleTarget = path.join(root, 'staff-attendance-message-model.bundle.js');

await copyFile(pdfMakeSource, pdfMakeTarget);
const pdfMakeFonts = await readFile(pdfMakeFontsSource, 'utf8');
if (!pdfMakeFonts.includes('addVirtualFileSystem(vfs)')) {
  throw new Error('The bundled PDFMake VFS font file is not compatible with the installed PDFMake runtime.');
}
// pdfmake 0.2.23 installs font data with addVirtualFileSystem(); it does not
// expose the legacy pdfMake.vfs object. Set a readiness marker only after the
// VFS script has executed successfully in the app's WebView.
await writeFile(
  pdfMakeFontsTarget,
  pdfMakeFonts + '\n;window.__primeAutoCarePdfFontsReady = !!(window.pdfMake && typeof window.pdfMake.createPdf === \'function\' && typeof window.pdfMake.addVirtualFileSystem === \'function\');\n',
  'utf8'
);
await copyFile(excelJsSource, excelJsTarget);
await build({
  entryPoints: [path.join(root, 'src', 'invoice-native.js')],
  outfile: nativeBundleTarget,
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2020'],
  minify: true,
  legalComments: 'none',
});

await build({ entryPoints: [path.join(root, 'src', 'report-export.js')], outfile: reportBundleTarget, bundle: true, platform: 'browser', format: 'iife', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'cloud-sync.js')], outfile: cloudBundleTarget, bundle: true, platform: 'browser', format: 'iife', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'ai-drafts.js')], outfile: aiDraftBundleTarget, bundle: true, platform: 'browser', format: 'iife', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'local-notifications.js')], outfile: notificationsBundleTarget, bundle: true, platform: 'browser', format: 'iife', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'communications.js')], outfile: communicationsBundleTarget, bundle: true, platform: 'browser', format: 'iife', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'native-links.js')], outfile: nativeLinksBundleTarget, bundle: true, platform: 'browser', format: 'iife', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'bookings.js')], outfile: bookingsBundleTarget, bundle: true, platform: 'browser', format: 'iife', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'vehicle-scanner.js')], outfile: vehicleScannerBundleTarget, bundle: true, platform: 'browser', format: 'iife', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'additional-work.js')], outfile: additionalWorkBundleTarget, bundle: true, platform: 'browser', format: 'iife', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'marketing-crm.js')], outfile: marketingCrmBundleTarget, bundle: true, platform: 'browser', format: 'iife', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'purchase-model.mjs')], outfile: purchaseModelBundleTarget, bundle: true, platform: 'browser', format: 'iife', globalName: 'PrimeAutoCarePurchaseModel', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'service-model.mjs')], outfile: serviceModelBundleTarget, bundle: true, platform: 'browser', format: 'iife', globalName: 'PrimeAutoCareServiceModel', target: ['es2020'], minify: true, legalComments: 'none' });
await build({ entryPoints: [path.join(root, 'src', 'staff-attendance-message-model.mjs')], outfile: attendanceMessageModelBundleTarget, bundle: true, platform: 'browser', format: 'iife', globalName: 'PrimeAutoCareAttendanceMessages', target: ['es2020'], minify: true, legalComments: 'none' });
console.log('Prepared native PDFMake invoices, native file sharing, local notifications, secure Excel export, cloud sync, authenticated AI drafts and queued communications native SMS composer, Bookings, Android vehicle scanner and Additional Work eligibility and New Bill service-validation and local staff attendance message bundles.');

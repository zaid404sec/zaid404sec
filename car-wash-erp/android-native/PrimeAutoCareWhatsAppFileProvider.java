package __APP_PACKAGE__;

import androidx.core.content.FileProvider;

/**
 * Dedicated provider for WhatsApp Business PDF sharing.
 *
 * Do not register androidx.core.content.FileProvider directly here:
 * Capacitor and other plugins may register that same provider class under
 * their own authorities. A dedicated subclass prevents manifest-merger
 * collisions and keeps this URI namespace isolated.
 */
public final class PrimeAutoCareWhatsAppFileProvider extends FileProvider {
}

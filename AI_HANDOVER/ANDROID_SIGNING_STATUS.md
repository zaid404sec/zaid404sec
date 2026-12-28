# Current candidate signing status — 28 December 2026

## Part 1 development candidate 2.22.9
- Android package `com.washdesk.carwash.v53`, versionName `2.22.9`, versionCode `22209`.
- APK artifact 18047341802; SHA-256 `fc1a0ff6e560d8524b09610f35897b8a34c64867e17eebbdab5f971c4efe71f6`.
- APK certificate subject/issuer `CN=Android Debug, O=Android, C=US`; certificate SHA-256 `3e06b79eb49df4aa0f3911a00b3596d2455893eeee68695181d19980272c0a1c`. This is not the original production signer; no in-place production update compatibility is claimed.
- Windows installer `Prime-Auto-Care-Setup-2.22.9-x64.exe`, SHA-256 `0f17ed48be4a5ce3c4759fad5f27c9e60458bbe60e22973416ac5160abd3bef5`; publisher Authenticode signature not verified in the available environment.
- Production signing is blocked pending the original key or an Owner-approved application identity/data migration decision.

---

# Android signing status — 20 November 2026

## Verified APK certificate comparison
- Existing 2.11.0 APK certificate SHA-256: `dcc0d72b55241ae6ef20de36ddcff3c95b7a44c0ff0b17a61acb0da15d2704ce`.
- Final 2.13.1 APK from run #445972 certificate SHA-256: `aabb892f62856c530540c950524f6176769b4da6228862862b7a0779c0504a8c`.
- These do not match. The 2.13.1 build is debug-signed on a fresh GitHub runner; each runner may generate a different certificate, so there is no stable release identity.
- Android will reject the tested 2.13.1 APK as an in-place update over the existing 2.11.0/v24 installation, despite the same package ID `com.washdesk.carwash.v24` and a higher version code.

## Signing-key availability
- No original Android `.jks` / `.keystore` or signing password was found in the current conversation files or Library search.
- The CI currently builds `assembleDebug` on a fresh GitHub runner, which generates/uses that runner's debug key. It is a test APK, not a production-signed upgrade.
- The private signing key cannot be recovered from the APK certificate. Do not claim the new APK is installable as an update.

## Safe release procedure
1. If the original signing keystore still exists, configure it as GitHub Actions secrets (for example, base64 keystore, keystore password, key alias and key password). Never commit the keystore or paste its passwords into chat.
2. Configure the Android release signing block in Gradle and build `assembleRelease` using that original key.
3. Compare the release APK certificate fingerprint against the installed app's original fingerprint before distributing it.
4. If the original key is permanently lost, a new key requires an explicit migration decision: export/backup app data, plan a clean uninstall/reinstall or a new application ID, and re-pair devices. Do not silently replace the installed app.

The current 2.13.1 APK is suitable for testing on a spare device. Do not install it over the current v24 app.

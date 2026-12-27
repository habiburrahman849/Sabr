# Sabr — Daily Reset

Sabr is an offline Android habit-support project by **Habib ur Rahman**. I built it around a private daily check-in, a journal and simple ways to pause during difficult moments. There are no accounts or online services; Islamic reflections are optional.

**Source status:** this repository combines the archived v1.1 project with the original safety classifier JavaScript recovered from the delivered v1.1 Safety APK. The six other packaged assets match exactly. Native build equivalence and on-device behavior have not been verified. The classifier can miss danger or misinterpret text; this is a development project, not a medical or emergency service.

Android 9+ (API 28), target 35. Use a current Android System WebView. All UI code, the icon, the English support classifier and spiritual readings are packaged in the APK. No online service, account, tracking SDK or internet permission. The app is a personal habit aid. It cannot diagnose, provide clinical treatment or summon emergency help.

## Version 1.1

New and returning users answer a neutral age question once. Only an eligible age group or a restricted flag is saved. Under 13, the main app stays unavailable and help remains available. Other questions are optional. Skipping guidance keeps it off. Change it in More. Selecting a time does not enable notifications. Existing reminder settings are preserved for eligible users.

Daily starts at 2 days, weekly at 3, less often or skipped at 7. The total streak targets are 2, 3, 7, 14, 20, 28, 30, 60 and 90. A setback restarts the goal. Old records and earned 21-day badges are retained during conversion.

## Install on your phone

1. Transfer your locally built Sabr.apk to your phone by USB or download it there.
2. Open Files, select the package, and review the installer. If prompted, allow installation from this source for that app only. Restore the setting afterwards. Keep Play Protect enabled.
3. Open Sabr. Choose a personal goal and mark a day Clean after meeting it. Setback restarts the run. Unknown days earn no credit. Use the check-in date to correct or fill a day.
4. Open More to choose a theme, enable device authentication and schedule reminders. Grant notification access if desired. Each category starts off. Weekly means Mondays. Android can defer alarms and force-stopping the app can suspend them until reopening.
5. Tap Need help now? for the immediate exercise. Chat replies come from a small English intent classifier. Use Clear chat before sharing your phone.

## Rebuild offline on this PC

1. Extract the source archive to a writable directory. Open PowerShell there. Keep the project files together.
2. Run `node tests/check.js`, `node tests/screens.js`, `node tests/onboarding.js` and `node tests/safety.js` with Node 18 or later. These are logic and mock interface tests, independent of Android.
3. Run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\build.ps1` after reviewing the script. It defaults to the AndroidPlayer installation in Unity 6000.6.11f1. To change it, append `-AndroidRoot "C:\path\to\AndroidPlayer"`. That directory must contain OpenJDK 17 and SDK with platform 36 and build-tools 36.0.0.
4. The script compiles with aapt2, javac and D8, aligns and signs the APK, verifies the signature and prints package metadata. Locate `build\Sabr.apk`. The generated `build\test.jks` is a private test key. Keep it outside version control. Never publish using a test key.
5. For compatible updates, keep the same signing key and increase the version code in both build.ps1 and app/build.gradle. A fresh extraction generates a different key. Android will reject a differently signed replacement. Uninstalling erases records. Keep the original build folder for future personal test updates.

## Alternate Android Studio build

Open the extracted project root. Use JDK 17, Gradle 8.9 and Android SDK platform 35, with internet for first dependency resolution. With Gradle on PATH run `gradle :app:assembleDebug`. The result is `app/build/outputs/apk/debug/app-debug.apk`. The optional GitHub Actions workflow builds a debug APK on push. No wrapper or private keys are bundled. Use your own release signing credentials before distribution.

## Project map

- settings.gradle, app/build.gradle and .github/workflows/android.yml configure alternate builds.
- build.ps1 is the tested direct Windows build path.
- app/src/main/AndroidManifest.xml declares the launcher, reminder receiver and two permissions.
- app/src/main/java/local/sabr/reset/
  - Main.java hosts a restricted WebView, local bridge, screen privacy and device authentication.
  - Vault.java encrypts the data payload using AES-GCM with an Android Keystore key.
  - Reminders.java handles alarm scheduling, restarts, clock changes and notifications.
- app/src/main/res/ contains drawable/mark.xml, drawable/sun.xml and xml/privacy.xml.
- app/src/main/assets/
  - index.html, style.css, mark.svg and app.js implement the responsive interface.
  - core.js counts local calendar days and computes rolling summaries.
  - coach.js trains a small naive Bayes classifier from embedded examples. The model selects prepared messages and cannot reliably interpret every situation.
  - wisdom.js holds the rotating readings. Add a source, checked English paraphrase and original reflection to the array. Rebuild for updates.
- tests/check.js and tests/screens.js run with Node.

## Privacy and limitations

Records are encrypted in app-private preferences. Scheduling times, lock state and last notified award identifier are local metadata outside the encrypted payload. Chat is kept in process memory. The optional lock uses Android's device credential prompt and supported biometrics. There is no separate app PIN. Screen capture protection is requested, and cloud backup and device transfer are excluded. A compromised device or keyboard can defeat privacy. There is no remote recovery. Clearing storage, losing the device key or uninstalling can permanently remove all records.

Reminders use discreet text. The milestone category announces the latest newly earned award once at its next scheduled time. Guidance about third-party DNS or blockers is optional and does not change system settings. Those services have separate privacy practices.

## Device acceptance checks before public release

Test launch and persistence in airplane mode, screen rotation, Android back, background and unlock cancellation, notification denial and regrant, reboot, timezone changes, missed days, all nine awards and legacy badges, large fonts, TalkBack, night mode and deletion. Test on API 28 and current Android. The desktop simulation cannot confirm phone behavior.

## Reading and implementation references

- https://quran.com/2/153 and https://quran.com/39/53
- https://quran.com/24/30 and https://quran.com/24/31
- https://quran.com/91/9 and https://quran.com/91/10
- https://sunnah.com/bukhari:6114 and https://sunnah.com/bukhari:6464
- https://sunnah.com/muslim:2564c
- https://www.mirecc.va.gov/MIRECC/visn5/EBT/CBT-SUD/Urge-Surfing.asp
- https://developers.cloudflare.com/1.1.1.1/setup/android/
- https://support.google.com/android/answer/9346420
- https://support.google.com/chrome/answer/2765944
- https://developer.android.com/develop/background-work/services/alarms
- https://developer.android.com/develop/ui/views/notifications/notification-permission

## Roadmap

Version 2 could add Urdu and Pashto, reviewed Arabic text, a searchable journal, optional audio, encrypted user-controlled backups and accessibility improvements. Version 3 could offer a larger offline language model after evaluation, personalized coping plans and optional on-device pattern detection.

## Author

Habib ur Rahman — Future Wala. This repository shares the source for viewing and study; no additional license is granted by this README.

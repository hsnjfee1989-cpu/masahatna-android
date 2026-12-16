// كل شي خاص بتطبيق الأندرويد: الإعلانات الحقيقية (AdMob) والبصمة من نظام التلفون
import { Capacitor } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();

// أرقام AdMob الحقيقية. الأدمن (صاحب التطبيق) بيشوف إعلانات تجربة بس،
// لأن Google بتسكّر الحساب إذا صاحبه كبس على إعلاناته الحقيقية
export const ADMOB = {
  rewarded: 'ca-app-pub-1357887371974292/9012390393',
  test: 'ca-app-pub-3940256099942544/5224354917',
};

let admobReady = null;
async function admob() {
  const { AdMob } = await import('@capacitor-community/admob');
  if (!admobReady) admobReady = AdMob.initialize({ initializeForTesting: false }).then(() => AdMob);
  return admobReady;
}

// إعلان بمكافأة: بيرجّع true إذا الشخص كمّل الإعلان، null إذا ما في إعلان متوفّر
export async function showRewarded(testMode) {
  const AdMob = await admob();
  const { RewardAdPluginEvents } = await import('@capacitor-community/admob');
  return new Promise(async (resolve) => {
    let got = false; const hs = [];
    const done = (v) => { hs.forEach((h) => h.remove()); resolve(v); };
    hs.push(await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => { got = true; }));
    hs.push(await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => done(got)));
    hs.push(await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => done(null)));
    try { await AdMob.prepareRewardVideoAd({ adId: testMode ? ADMOB.test : ADMOB.rewarded, isTesting: !!testMode }); await AdMob.showRewardVideoAd(); }
    catch { done(null); }
  });
}

// البصمة/الوجه من نظام التلفون
export async function nativeBioAvailable() {
  try { const { NativeBiometric } = await import('@capgo/capacitor-native-biometric'); const r = await NativeBiometric.isAvailable(); return !!r.isAvailable; } catch { return false; }
}
export async function nativeBioVerify(reason) {
  const { NativeBiometric } = await import('@capgo/capacitor-native-biometric');
  await NativeBiometric.verifyIdentity({ reason: reason || 'Masahatna', title: 'مساحتنا' });
  return true;
}

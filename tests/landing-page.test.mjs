import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..');
const html = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, 'index.html must contain one inline application script');
new vm.Script(scriptMatch[1], { filename: 'index.inline.js' });

const bootMarker = "document.getElementById('copyButton').addEventListener";
const bootIndex = scriptMatch[1].indexOf(bootMarker);
assert.ok(bootIndex > 0, 'application boot marker must be present');
const functionSource = scriptMatch[1].slice(0, bootIndex);

const context = vm.createContext({
    navigator: { languages: ['en-US'], language: 'en-US', userAgent: '', platform: '', maxTouchPoints: 0 },
    window: {},
    document: {},
    console
});
vm.runInContext(functionSource, context, { filename: 'index.inline.js' });

const detectLanguage = context.detectLanguage;
const detectPlatform = context.detectPlatform;
const detectInAppBrowser = context.detectInAppBrowser;

assert.equal(detectLanguage(['de-DE']), 'de');
assert.equal(detectLanguage(['en-AT']), 'en');
assert.equal(detectLanguage(['fr-CH']), 'fr');
assert.equal(detectLanguage(['en-SE']), 'en');
assert.equal(detectLanguage(['sv-FI']), 'sv');
assert.equal(detectLanguage(['fr-CA']), 'fr');
assert.equal(detectLanguage(['es-ES']), 'es');
assert.equal(detectLanguage(['it-IT']), 'it');
assert.equal(detectLanguage(['es-DE']), 'es');
assert.equal(detectLanguage(['pt-BR', 'de-DE']), 'en');
assert.equal(detectLanguage(['SV_fi']), 'sv');
assert.equal(detectLanguage(['constructor']), 'en');
assert.equal(detectLanguage(null), 'en');
assert.equal(detectLanguage([]), 'en');

const platformFixtures = [
    {
        name: 'Mac Chrome',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36',
        platform: 'MacIntel',
        touchPoints: 0,
        expected: 'mac'
    },
    {
        name: 'Mac Safari',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
        platform: 'MacIntel',
        touchPoints: 0,
        expected: 'mac'
    },
    {
        name: 'Mac Firefox',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.6; rv:129.0) Gecko/20100101 Firefox/129.0',
        platform: 'MacIntel',
        touchPoints: 0,
        expected: 'mac'
    },
    {
        name: 'iPad desktop mode',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',
        platform: 'MacIntel',
        touchPoints: 5,
        expected: 'ios'
    },
    {
        name: 'iPhone Chrome',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/128.0.0.0 Mobile/15E148 Safari/604.1',
        platform: 'iPhone',
        touchPoints: 5,
        expected: 'ios'
    },
    {
        name: 'Android',
        userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel Tablet)',
        platform: 'Linux armv8l',
        touchPoints: 10,
        expected: 'android'
    },
    {
        name: 'Windows',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        platform: 'Win32',
        touchPoints: 0,
        expected: 'other'
    },
    {
        name: 'Linux',
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Firefox/129.0',
        platform: 'Linux x86_64',
        touchPoints: 0,
        expected: 'other'
    }
];

for (const fixture of platformFixtures) {
    assert.equal(
        detectPlatform(fixture.userAgent, fixture.platform, fixture.touchPoints),
        fixture.expected,
        `${fixture.name} platform routing`
    );
}
assert.equal(detectPlatform('Mozilla/5.0 AppleWebKit/537.36', 'MacIntel', 0), 'mac', 'Mac-like platform must be sufficient');
assert.equal(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6)', '', 0), 'mac', 'Mac user-agent tokens must be sufficient');

assert.equal(detectInAppBrowser('Mozilla/5.0 TikTok 38.1.0'), 'tiktok');
assert.equal(detectInAppBrowser('Mozilla/5.0 musical_ly'), 'tiktok');
assert.equal(detectInAppBrowser('Mozilla/5.0 musical.ly'), 'tiktok');
assert.equal(detectInAppBrowser('Mozilla/5.0 com.ss.android.ugc.aweme'), 'tiktok');
assert.equal(detectInAppBrowser('Mozilla/5.0 ByteDance'), 'tiktok');
assert.equal(detectInAppBrowser('Mozilla/5.0 Instagram 348.0'), 'inApp');
assert.equal(detectInAppBrowser('Mozilla/5.0 FBAV/500.0'), 'inApp');
assert.equal(detectInAppBrowser('Mozilla/5.0 Version/18.0 Mobile Safari/604.1'), null);

const localeKeys = vm.runInContext('Object.fromEntries(Object.entries(translations).map(([locale, value]) => [locale, Object.keys(value).sort()]))', context);
assert.deepEqual(Object.keys(localeKeys).sort(), ['de', 'en', 'es', 'fr', 'it', 'sv']);
for (const locale of ['de', 'es', 'fr', 'it', 'sv']) {
    assert.deepEqual(Array.from(localeKeys[locale]), Array.from(localeKeys.en), `${locale} must have the same copy keys as English`);
}
const localizedCopy = JSON.parse(vm.runInContext('JSON.stringify(translations)', context));
const appNames = {
    en: 'Amen - Bible Chat',
    de: 'Amen - Bibel Chat',
    es: 'Amen - Chat bíblico',
    fr: 'Amen - Chat biblique',
    it: 'Amen - Chat biblico',
    sv: 'Amen - Bibelchatt'
};
for (const [locale, appName] of Object.entries(appNames)) {
    assert.equal(localizedCopy[locale].appName, appName, `${locale}: the app name must describe Bible chat`);
}
assert.match(html, /<span class="brand-name" id="brandName">Amen - Bible Chat<\/span>/, 'no-script branding must fall back to the English app name');
assert.doesNotMatch(html, /Prayer · Faith|Gebet · Glaube|Prière · Foi|Bön · Tro|Oración · Fe|Preghiera · Fede|brandTagline/);
for (const [locale, copy] of Object.entries(localizedCopy)) {
    for (const [key, value] of Object.entries(copy)) {
        assert.doesNotMatch(value, /(?:^|[.!?]\s+)amen\b/, `${locale}/${key}: capitalize Amen at sentence and heading starts`);
    }
}

const openingStoreTitles = JSON.parse(vm.runInContext(
    'JSON.stringify(Object.fromEntries(Object.entries(translations).map(([locale, value]) => [locale, value.openingStore])))',
    context
));
assert.deepEqual(openingStoreTitles, {
    de: 'App Store wird geladen',
    fr: 'Chargement de l’App Store',
    sv: 'Laddar App Store',
    es: 'Cargando el App Store',
    it: 'Caricamento dell’App Store',
    en: 'Loading the App Store'
}, 'the external-iOS loading headline must use the approved localized titles without ellipses');

const iosOpeningSource = functionSource.match(/if \(platform === 'ios'\) \{[\s\S]*?\n            \}/)?.[0] ?? '';
assert.match(iosOpeningSource, /setText\('headline', copy\.openingStore\)/, 'external iOS must use openingStore as the headline');
assert.match(iosOpeningSource, /\blead\.hidden = true;/, 'external iOS must hide the lead with the native hidden property');
const androidOpeningSource = functionSource.match(/if \(platform === 'android'\) \{\n\s*\/\/ Android browser[\s\S]*?\n            \}/)?.[0] ?? '';
assert.match(androidOpeningSource, /setText\('headline', copy\.openingPlay\)/, 'external Android must use openingPlay as the headline');
assert.match(androidOpeningSource, /\blead\.hidden = true;/, 'external Android must hide the lead with the native hidden property');
assert.equal((functionSource.match(/\blead\.hidden\s*=\s*true/g) ?? []).length, 2, 'only the external iOS and Android branches may hide the lead');

const openingPlayTitles = JSON.parse(vm.runInContext(
    'JSON.stringify(Object.fromEntries(Object.entries(translations).map(([locale, value]) => [locale, value.openingPlay])))',
    context
));
assert.deepEqual(openingPlayTitles, {
    de: 'Google Play wird geladen',
    fr: 'Chargement de Google Play',
    sv: 'Laddar Google Play',
    es: 'Cargando Google Play',
    it: 'Caricamento di Google Play',
    en: 'Loading Google Play'
}, 'the external-Android loading headline must be localized without ellipses');

const sharedSpecialHeadlineSelector = 'body.is-tiktok h1,\n        body.is-opening-store h1 {';
const sharedSpecialHeadlineIndex = html.indexOf(sharedSpecialHeadlineSelector);
assert.ok(sharedSpecialHeadlineIndex >= 0, 'TikTok and opening-store must retain their shared headline rule');
const cssAfterSharedHeadlineRule = html.slice(sharedSpecialHeadlineIndex + sharedSpecialHeadlineSelector.length);
const openingStoreHeadlineStyles = cssAfterSharedHeadlineRule.match(/body\.is-opening-store h1 \{([\s\S]*?)\n        \}/)?.[1] ?? '';
assert.match(openingStoreHeadlineStyles, /font-size: clamp\(1\.45rem, 6vw, 1\.5rem\);/, 'opening-store needs a later scoped 23–24px headline override');
assert.match(html, /body\.is-tiktok h1,\s*body\.is-opening-store h1 \{[\s\S]*?font-size: clamp\(1\.375rem, 4vw, 1\.5rem\);/, 'TikTok and opening-store use the shared compact utility title role');

const iosAppStoreUrl = 'https://apps.apple.com/app/id6744241928';
assert.match(html, /https:\/\/apps\.apple\.com\/app\/id6744241928/);
assert.doesNotMatch(html, /itms-apps:|macappstore:/, 'Apple routing must never trigger a custom-scheme inter-app prompt');

const openIosAppStoreSource = functionSource.match(/function openIosAppStore\(\) \{[\s\S]*?\n        \}/)?.[0] ?? '';
assert.match(openIosAppStoreSource, /window\.location\.replace\(IOS_APP_STORE_URL\)/);
assert.doesNotMatch(openIosAppStoreSource, /setTimeout|IOS_APP_STORE_NATIVE_URL/, 'the App Store attempt must use HTTPS once');

const googlePlayUrl = 'https://play.google.com/store/apps/details?id=app.amen.android';
assert.match(html, /<a class="store-link" id="playLink" href="https:\/\/play\.google\.com\/store\/apps\/details\?id=app\.amen\.android" rel="noopener">/, 'the Google Play button must link to the Amen listing');
assert.match(functionSource, /const GOOGLE_PLAY_URL = 'https:\/\/play\.google\.com\/store\/apps\/details\?id=app\.amen\.android';/);
assert.doesNotMatch(html, /market:|intent:/, 'Android routing must use the HTTPS listing, never a custom scheme');

const openGooglePlaySource = functionSource.match(/function openGooglePlay\(\) \{[\s\S]*?\n        \}/)?.[0] ?? '';
assert.match(openGooglePlaySource, /window\.location\.replace\(GOOGLE_PLAY_URL\)/);
assert.doesNotMatch(openGooglePlaySource, /setTimeout/, 'the Google Play attempt must use HTTPS once');

const macOpeningSource = functionSource.match(/if \(platform === 'mac'\) \{[\s\S]*?\n            \}/)?.[0] ?? '';
assert.match(macOpeningSource, /openIosAppStore\(\);\s*return;/, 'normal macOS must navigate immediately and return');
assert.doesNotMatch(macOpeningSource, /is-opening-store|setTimeout/, 'macOS must not enter the iOS loading state');
assert.ok(
    functionSource.indexOf("if (isRestricted) {") < functionSource.indexOf("if (platform === 'mac') {"),
    'restricted in-app routing must take precedence over macOS navigation'
);

function createClassList() {
    const names = new Set();
    return {
        add(...values) {
            for (const value of values) names.add(value);
        },
        contains(value) {
            return names.has(value);
        }
    };
}

function runInitialization(fixture) {
    const attemptedUrls = [];
    const pendingTimers = new Map();
    let nextTimer = 1;
    const elementIds = [
        'brandName', 'stepOne', 'stepTwo', 'copyButtonLabel', 'fallbackHint',
        'storeLinkLabel', 'playLinkLabel', 'privacyLink', 'termsLink', 'supportLink', 'imprintLink',
        'statusPill', 'steps', 'storeLink', 'playLink', 'copyButton', 'lead', 'headline',
        'storeHint', 'storeHintApple', 'storeHintPlay', 'storeHintLabel'
    ];
    const elements = Object.fromEntries(elementIds.map((id) => [id, {
        textContent: id === 'headline' ? 'initial headline' : '',
        hidden: id === 'copyButton',
        href: '',
        classList: createClassList(),
        setAttribute(name, value) {
            this[name] = value;
        }
    }]));
    const actions = { hidden: false, classList: createClassList() };
    const description = {
        setAttribute(name, value) {
            this[name] = value;
        }
    };
    const body = { classList: createClassList() };
    const document = {
        title: '',
        documentElement: { lang: '' },
        body,
        getElementById: (id) => elements[id] ?? null,
        querySelector(selector) {
            if (selector === '.actions') return actions;
            if (selector === 'meta[name="description"]') return description;
            return null;
        }
    };
    const fixtureContext = vm.createContext({
        navigator: {
            languages: fixture.languages ?? ['en-US'],
            language: 'en-US',
            userAgent: fixture.userAgent,
            platform: fixture.platform,
            maxTouchPoints: fixture.touchPoints
        },
        window: {
            location: { replace: (url) => attemptedUrls.push(url) },
            setTimeout(callback) {
                const timer = nextTimer++;
                pendingTimers.set(timer, callback);
                return timer;
            },
            clearTimeout: (timer) => pendingTimers.delete(timer)
        },
        document,
        console
    });
    vm.runInContext(functionSource, fixtureContext, { filename: 'index.inline.js' });
    fixtureContext.initializePage();
    return { actions, attemptedUrls, body, elements, pendingTimers };
}

for (const language of ['en', 'de', 'es', 'fr', 'it', 'sv']) {
    const result = runInitialization({ ...platformFixtures.find(({ expected }) => expected === 'android'), languages: [language + '-CH'] });
    assert.equal(result.elements.brandName.textContent, appNames[language], 'the visible brand must use the browser language');
    for (const document of ['privacy', 'terms', 'support', 'imprint']) {
        assert.equal(result.elements[document + 'Link'].href, '/legal/' + language + '/' + document + '/', 'landing navigation must use the selected language and clean URL');
    }
}

for (const fixture of platformFixtures.filter(({ expected }) => expected === 'mac')) {
    const result = runInitialization(fixture);
    assert.deepEqual(result.attemptedUrls, [iosAppStoreUrl], `${fixture.name} must make exactly one immediate HTTPS navigation`);
    assert.equal(result.pendingTimers.size, 0, `${fixture.name} must not schedule the iOS loading timer`);
    assert.equal(result.body.classList.contains('is-opening-store'), false, `${fixture.name} must not enter the iOS loading state`);
    assert.equal(result.elements.headline.textContent, 'initial headline', `${fixture.name} must return before the desktop fallback`);
    assert.equal(result.elements.lead.textContent, '', `${fixture.name} must return before the desktop text`);
}

for (const [marker, stateClass] of [
    ['TikTok 38.1.0', 'is-tiktok'],
    ['Instagram 348.0', 'is-restricted']
]) {
    const result = runInitialization({
        ...platformFixtures[0],
        userAgent: `${platformFixtures[0].userAgent} ${marker}`
    });
    assert.deepEqual(result.attemptedUrls, [], `${marker} on Mac must not navigate automatically`);
    assert.equal(result.pendingTimers.size, 0, `${marker} on Mac must not schedule a store attempt`);
    assert.equal(result.body.classList.contains(stateClass), true, `${marker} on Mac must retain its restricted recovery state`);
}

for (const language of Object.keys(appNames)) {
    for (const fixture of platformFixtures) {
        for (const marker of ['TikTok 38.1.0', 'musical_ly', 'musical.ly', 'ByteDance', 'aweme']) {
            const result = runInitialization({
                ...fixture,
                languages: [language],
                userAgent: `${fixture.userAgent} ${marker}`
            });
            const name = `${language}/${fixture.name}/${marker}`;
            assert.deepEqual(result.attemptedUrls, [], `${name}: TikTok must not attempt an App Store navigation`);
            assert.equal(result.pendingTimers.size, 0, `${name}: TikTok must not schedule an App Store navigation`);
            assert.equal(result.body.classList.contains('is-tiktok'), true, `${name}: show the browser tutorial on every platform`);
            assert.equal(result.elements.headline.textContent, localizedCopy[language].restrictedHeadline, `${name}: use the localized browser headline`);
            const explanation = fixture.expected === 'android' ? localizedCopy[language].androidRestrictedExplanation : localizedCopy[language].restrictedExplanation;
            assert.equal(result.elements.lead.textContent, explanation, `${name}: use the localized explanation for the device`);
            assert.equal(result.elements.steps.classList.contains('is-visible'), true, `${name}: show both tutorial steps`);
            assert.equal(result.elements.stepOne.textContent, localizedCopy[language].stepOne, `${name}: show the TikTok menu step`);
            assert.equal(result.elements.stepTwo.textContent, localizedCopy[language].stepTwo, `${name}: show the external-browser step`);
            assert.equal(result.actions.hidden, true, `${name}: hide every download action`);
            assert.equal(result.elements.storeLink.hidden, true, `${name}: hide the App Store link`);
            assert.equal(result.elements.copyButton.hidden, true, `${name}: hide the copy button`);
            assert.equal(result.elements.playLink.hidden, true, `${name}: hide the Google Play link`);
            // The small store marker under the app icon names the store this device will get.
            if (fixture.expected === 'other') {
                assert.equal(result.elements.storeHint.classList.contains('is-visible'), false, `${name}: no store marker on an unknown device`);
            } else {
                const usesGooglePlay = fixture.expected === 'android';
                assert.equal(result.elements.storeHint.classList.contains('is-visible'), true, `${name}: show the small store marker`);
                assert.equal(result.elements.storeHintLabel.textContent, usesGooglePlay ? 'Google Play' : 'App Store', `${name}: name the store for the device`);
                assert.equal(result.elements.storeHintPlay.hidden, !usesGooglePlay, `${name}: Google Play icon only on Android`);
                assert.equal(result.elements.storeHintApple.hidden, usesGooglePlay, `${name}: Apple icon only on Apple devices`);
            }
        }
    }

    // Android browser outside TikTok: loading state, then one handoff to Google Play.
    const externalAndroid = runInitialization({
        ...platformFixtures.find(({ expected }) => expected === 'android'),
        languages: [language]
    });
    assert.equal(externalAndroid.elements.headline.textContent, localizedCopy[language].openingPlay, `${language}: an Android browser must show the Google Play loading state`);
    assert.equal(externalAndroid.body.classList.contains('is-tiktok'), false, `${language}: an Android browser must not show the TikTok tutorial`);
    assert.equal(externalAndroid.body.classList.contains('is-opening-store'), true, `${language}: external Android enters the loading state`);
    assert.equal(externalAndroid.elements.lead.hidden, true, `${language}: external Android keeps the title-only loading state`);
    assert.equal(externalAndroid.elements.storeHint.classList.contains('is-visible'), false, `${language}: the store marker is for TikTok only`);
    assert.equal(externalAndroid.actions.hidden, false, `${language}: external Android keeps the retry action visible`);
    assert.equal(externalAndroid.elements.playLink.hidden, false, `${language}: external Android shows the Google Play retry link`);
    assert.equal(externalAndroid.elements.playLinkLabel.textContent, localizedCopy[language].retryPlayButton, `${language}: the Android retry link is localized`);
    assert.equal(externalAndroid.elements.storeLink.hidden, true, `${language}: external Android hides the App Store link`);
    assert.equal(externalAndroid.elements.copyButton.hidden, true, `${language}: external Android hides the copy button`);
    assert.deepEqual(externalAndroid.attemptedUrls, [], `${language}: external Android waits for its delayed handoff`);
    assert.equal(externalAndroid.pendingTimers.size, 1, `${language}: external Android schedules one handoff`);
    for (const callback of Array.from(externalAndroid.pendingTimers.values())) callback();
    assert.deepEqual(externalAndroid.attemptedUrls, [googlePlayUrl], `${language}: the handoff must open the Amen listing on Google Play once`);

    // Android inside Instagram or Facebook: no automatic navigation, only the Google Play button.
    const androidFixture = platformFixtures.find(({ expected }) => expected === 'android');
    const inAppAndroid = runInitialization({
        ...androidFixture,
        languages: [language],
        userAgent: `${androidFixture.userAgent} Instagram 348.0`
    });
    assert.deepEqual(inAppAndroid.attemptedUrls, [], `${language}: Android in an app must not navigate automatically`);
    assert.equal(inAppAndroid.pendingTimers.size, 0, `${language}: Android in an app must not schedule a store attempt`);
    assert.equal(inAppAndroid.body.classList.contains('is-restricted'), true, `${language}: Android in an app shows the browser recovery state`);
    assert.equal(inAppAndroid.elements.lead.textContent, localizedCopy[language].androidInAppExplanation, `${language}: Android in an app names Google Play`);
    assert.equal(inAppAndroid.elements.fallbackHint.textContent, localizedCopy[language].androidFallbackHint, `${language}: Android in an app names Chrome`);
    assert.equal(inAppAndroid.elements.playLink.hidden, false, `${language}: Android in an app shows the Google Play link`);
    assert.equal(inAppAndroid.elements.storeLink.hidden, true, `${language}: Android in an app hides the App Store link`);
    assert.equal(inAppAndroid.elements.copyButton.hidden, false, `${language}: Android in an app offers the copy button`);
    const external = runInitialization({
        ...platformFixtures.find(({ name }) => name === 'iPhone Chrome'),
        languages: [language]
    });
    assert.equal(external.elements.headline.textContent, localizedCopy[language].openingStore, `${language}: leaving TikTok must show the App Store loading state`);
    assert.equal(external.body.classList.contains('is-tiktok'), false, `${language}: leaving TikTok must not keep its tutorial`);
    assert.equal(external.body.classList.contains('is-opening-store'), true, `${language}: external iOS enters the loading state`);
    assert.equal(external.pendingTimers.size, 1, `${language}: external iOS schedules one handoff`);
    for (const callback of Array.from(external.pendingTimers.values())) callback();
    assert.deepEqual(external.attemptedUrls, [iosAppStoreUrl], `${language}: the handoff must use the correct App Store listing once`);
}

for (const fixture of platformFixtures.filter(({ expected }) => expected === 'ios')) {
    const result = runInitialization(fixture);
    assert.deepEqual(result.attemptedUrls, [], `${fixture.name} must retain its delayed iOS navigation`);
    assert.equal(result.pendingTimers.size, 1, `${fixture.name} must retain one iOS loading timer`);
    assert.equal(result.body.classList.contains('is-opening-store'), true, `${fixture.name} must retain the iOS loading state`);
    assert.equal(result.elements.lead.hidden, true, `${fixture.name} must retain the title-only iOS loading state`);
    assert.equal(result.elements.playLink.hidden, true, `${fixture.name} must not show the Google Play link`);
}

// Instagram or Facebook on an Apple device keeps the App Store button only.
{
    const iphone = platformFixtures.find(({ name }) => name === 'iPhone Chrome');
    const result = runInitialization({ ...iphone, userAgent: `${iphone.userAgent} Instagram 348.0` });
    assert.equal(result.body.classList.contains('is-restricted'), true, 'iPhone in an app shows the browser recovery state');
    assert.equal(result.elements.storeLink.hidden, false, 'iPhone in an app keeps the App Store link');
    assert.equal(result.elements.playLink.hidden, true, 'iPhone in an app hides the Google Play link');
    assert.equal(result.elements.lead.textContent, localizedCopy.en.inAppExplanation, 'iPhone in an app keeps the App Store explanation');
}

for (const fixture of platformFixtures.filter(({ expected }) => expected === 'other')) {
    const result = runInitialization(fixture);
    assert.deepEqual(result.attemptedUrls, [], `${fixture.name} desktop must not navigate automatically`);
    assert.equal(result.pendingTimers.size, 0, `${fixture.name} desktop must not schedule a store attempt`);
    assert.equal(result.elements.headline.textContent, 'Download the Amen app', `${fixture.name} must retain the desktop fallback`);
    assert.equal(result.elements.lead.textContent, 'Amen is available on the App Store and on Google Play.', `${fixture.name} must name both stores`);
    assert.equal(result.actions.hidden, false, `${fixture.name} must keep the download actions visible`);
    assert.equal(result.elements.storeLink.hidden, false, `${fixture.name} must show the App Store link`);
    assert.equal(result.elements.playLink.hidden, false, `${fixture.name} must show the Google Play link`);
    assert.equal(result.elements.playLinkLabel.textContent, 'Get it on Google Play', `${fixture.name} must label the Google Play link`);
}

const attemptedStoreUrls = [];
const pendingStoreTimers = new Map();
let nextStoreTimer = 1;
context.window.location = { replace: (url) => attemptedStoreUrls.push(url) };
context.window.setTimeout = (callback) => {
    const timer = nextStoreTimer++;
    pendingStoreTimers.set(timer, callback);
    return timer;
};
context.window.clearTimeout = (timer) => pendingStoreTimers.delete(timer);

const importantRegressionFailures = [];
try {
    vm.runInContext('iosStoreTimer = window.setTimeout(openIosAppStore, 150); openIosAppStore();', context);
    for (const callback of pendingStoreTimers.values()) callback();
    assert.deepEqual(Array.from(attemptedStoreUrls), [iosAppStoreUrl], 'an iOS click before 150ms must cancel the automatic attempt');
} catch (error) {
    importantRegressionFailures.push(`early iOS retry: ${error.message}`);
}

const storeLinkClickSource = scriptMatch[1].match(/document\.getElementById\('storeLink'\)\.addEventListener\('click',[\s\S]*?\n        \}\);/)?.[0] ?? '';
try {
    assert.match(storeLinkClickSource, /if \(!document\.body\.classList\.contains\('is-opening-store'\)\) return;[\s\S]*?event\.preventDefault\(\);/, 'non-iOS clicks must retain default anchor navigation');
} catch (error) {
    importantRegressionFailures.push(`non-iOS store link: ${error.message}`);
}
assert.deepEqual(importantRegressionFailures, [], `independent-review regressions:\n${importantRegressionFailures.join('\n')}`);

attemptedStoreUrls.length = 0;
context.openIosAppStore();
assert.deepEqual(Array.from(attemptedStoreUrls), [iosAppStoreUrl], 'an App Store attempt must make one HTTPS navigation');

assert.match(html, /if \(platform === 'ios'\) \{[\s\S]*?setText\('storeLinkLabel', copy\.retryStoreButton\)[\s\S]*?actions\.hidden = false;[\s\S]*?storeLink\.hidden = false;[\s\S]*?copyButton\.hidden = true;[\s\S]*?iosStoreTimer = window\.setTimeout\(openIosAppStore, 150\)/, 'iOS opening state must expose only the localized App Store retry action');
assert.match(storeLinkClickSource, /event\.preventDefault\(\);[\s\S]*?openIosAppStore\(\);/, 'the retry button must repeat the HTTPS App Store attempt');
assert.doesNotMatch(html, /body\.is-opening-store \.actions,/, 'iOS opening-state actions must remain visible');
assert.match(html, /if \(platform === 'android'\) \{\n\s*\/\/ Android browser[\s\S]*?setText\('playLinkLabel', copy\.retryPlayButton\)[\s\S]*?actions\.hidden = false;[\s\S]*?storeLink\.hidden = true;[\s\S]*?playLink\.hidden = false;[\s\S]*?copyButton\.hidden = true;[\s\S]*?playStoreTimer = window\.setTimeout\(openGooglePlay, 150\)/, 'Android opening state must expose only the localized Google Play retry action');
const playLinkClickSource = scriptMatch[1].match(/document\.getElementById\('playLink'\)\.addEventListener\('click',[\s\S]*?\n        \}\);/)?.[0] ?? '';
assert.match(playLinkClickSource, /window\.clearTimeout\(playStoreTimer\)/, 'a tap on the Google Play link must cancel the automatic attempt');
assert.doesNotMatch(playLinkClickSource, /preventDefault/, 'the Google Play link must keep its default anchor navigation');
assert.doesNotMatch(html, /window\.location\.href\s*=/);
// The Android app is live on Google Play: no "coming soon" wording may remain in any language.
assert.doesNotMatch(html, /coming soon|check back|kommt bald|demnächst|noch nicht|bientôt|pas encore|kommer snart|\bsnart\b|inte på Google Play|llegará pronto|próximamente|aún no|arriverà presto|non è ancora|coming-soon|comingSoon|androidBadge|androidBody|androidHeadline/i);

const browserCue = html.match(/<div class="browser-cue"[\s\S]*?<\/div>/)?.[0] ?? '';
assert.match(browserCue, /<svg[\s\S]*?<\/svg>/, 'TikTok cue should be one drawn arrow');
assert.match(browserCue, /<svg viewBox="0 0 40 48"/);
assert.match(browserCue, /<path d="M20 43V8M11 17L20 8L29 17"/, 'TikTok arrow must point straight up');
assert.doesNotMatch(browserCue, /•••|\.\.\./, 'TikTok cue must not duplicate TikTok’s three-dot menu');
const browserCueStyles = html.match(/\.browser-cue \{([\s\S]*?)\n        \}/)?.[1] ?? '';
assert.match(browserCueStyles, /right: max\(2px, calc\(env\(safe-area-inset-right\) \+ 2px\)\);/, 'TikTok arrow must sit at the far-right safe-area edge');
assert.match(browserCueStyles, /width: 40px;[\s\S]*?height: 48px;/);
assert.match(html, /document\.body\.classList\.add\('is-tiktok'\)/);
assert.match(html, /body\.is-tiktok \.brand-copy,\s*body\.is-opening-store \.brand-copy\s*\{\s*display:\s*none;/);
assert.match(html, /body\.is-tiktok \.actions[\s\S]*?body\.is-tiktok \.fallback-hint[\s\S]*?display:\s*none(?:\s*!important)?;/);
assert.doesNotMatch(html, /tiktokStatus|In TikTok geöffnet|Opened in TikTok|Ouvert dans TikTok|Öppnad i TikTok/);
assert.match(html, /body\.is-tiktok \.store-hint\.is-visible \{\s*display: flex;/, 'the store marker may only appear inside TikTok');
assert.match(html, /<span class="store-hint-icon" id="storeHintPlay" aria-hidden="true" hidden>/, 'without JavaScript the Google Play marker icon stays hidden');

for (const requiredCopy of [
    'Tippe oben rechts auf das Drei-Punkte-Menü.',
    'Appuie sur le menu à trois points en haut à droite.',
    'Tryck på menyn med tre punkter uppe till höger.',
    'Tap the three-dot menu in the top right.',
    'Tippe oben rechts auf „Teilen“ oder auf das Drei-Punkte-Menü.',
    'En haut à droite, appuie sur « Partager » ou sur le menu à trois points.',
    'Tryck på ”Dela” eller menyn med tre punkter uppe till höger.',
    'Tap Share or the three-dot menu in the top right.'
]) {
    assert.match(html, new RegExp(requiredCopy.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
}
assert.match(html, /if \(isRestricted\)[\s\S]*?setText\('stepOne', copy\.inAppStepOne\)/);
assert.match(html, /<link rel="canonical" href="https:\/\/amen-app\.com\/">/);
assert.match(html, /<meta property="og:image" content="https:\/\/amen-app\.com\/og-image\.png">/);
assert.match(html, /<meta name="theme-color" content="#ffffff" media="\(prefers-color-scheme: light\)">/);
assert.match(html, /min-height: 100dvh/);
assert.match(html, /overflow-y: auto/);
assert.match(html, /prefers-reduced-motion: reduce/);
assert.match(html, /env\(safe-area-inset-top\)/);
assert.doesNotMatch(html, /fonts\.googleapis\.com/);

const iconPath = path.join(repoRoot, 'amen-app-icon.webp');
const socialImagePath = path.join(repoRoot, 'og-image.png');
assert.ok(fs.existsSync(iconPath), 'optimized app icon must exist');
assert.ok(fs.statSync(iconPath).size < 20_000, 'optimized app icon should remain under 20 KB');
assert.ok(fs.existsSync(socialImagePath), 'Open Graph image must exist');
assert.ok(fs.statSync(socialImagePath).size < 200_000, 'Open Graph image should remain under 200 KB');

for (const legalFile of ['privacy.html', 'datenschutz.html']) {
    const source = fs.readFileSync(path.join(repoRoot, legalFile), 'utf8');
    assert.match(source, /amen-app\.com/);
    assert.doesNotMatch(source, /amenbible\.app|SwiperJS|Font Awesome|fonts\.googleapis\.com/);
}

for (const htmlFile of fs.readdirSync(repoRoot).filter((name) => name.endsWith('.html'))) {
    const source = fs.readFileSync(path.join(repoRoot, htmlFile), 'utf8');
    assert.doesNotMatch(source, /fonts\.googleapis\.com/, `${htmlFile} should not load third-party web fonts`);
    assert.doesNotMatch(source, /amen \(1\)\.png/, `${htmlFile} should use the optimized icon`);
}

const blockedPage = fs.readFileSync(path.join(repoRoot, 'appstore_blocked.html'), 'utf8');
assert.match(blockedPage, /<style>\s*\*\s*\{\s*margin:\s*0;/, 'the existing blocked-store page retains its reset');
assert.match(blockedPage, /<html lang="en">/, 'the older blocked URL must provide an English no-script fallback');
assert.match(blockedPage, /Open in your browser/);
assert.doesNotMatch(blockedPage, /Bible Study|germanCountries/, 'the older URL must not retain stale branding or separate language rules');
const blockedScript = blockedPage.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(blockedScript, 'the older URL must forward to the main redirect flow');
for (const [search, hash] of [['', ''], ['?lang=de&source=tiktok', '#download']]) {
    const attemptedUrls = [];
    vm.runInNewContext(blockedScript, { window: { location: { search, hash, replace: (url) => attemptedUrls.push(url) } } });
    assert.deepEqual(attemptedUrls, ['/' + search + hash], 'the older URL must forward once to the main page and preserve URL details');
}
for (const legalPage of ['datenschutz.html', 'nutzungsbedingungen.html', 'privacy.html', 'support.html', 'terms.html']) {
    const source = fs.readFileSync(path.join(repoRoot, legalPage), 'utf8');
    assert.match(source, /href="\/assets\/legal.css\?v=[a-f0-9]{12}"/, legalPage + ' must use the current shared legal stylesheet');
}

console.log('Amen landing-page checks passed.');

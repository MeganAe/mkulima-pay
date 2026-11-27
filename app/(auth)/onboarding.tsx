import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { FONTS, useAppTheme } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { useT } from '../../src/i18n';
import { M3Button } from '../../src/components/M3Button';
import { SegmentedButtonGroup } from '../../src/components/SegmentedButtonGroup';
import { BrandLogo } from '../../src/components/BrandLogo';

function PageIllustration({ index }: { index: number }) {
  switch (index) {
    case 0:
      return <BrandLogo size={108} />;
    case 1:
      return (
        <Svg width={120} height={120} viewBox="0 0 120 120" fill="none">
          <Rect x="22" y="16" width="76" height="88" rx="22" stroke="#16C94A" strokeWidth="4" />
          <Circle cx="60" cy="48" r="16" stroke="#E6B832" strokeWidth="4" />
          <Path d="M36 86C40 72 80 72 84 86" stroke="#16C94A" strokeWidth="4" strokeLinecap="round" />
        </Svg>
      );
    case 2:
      return (
        <Svg width={120} height={120} viewBox="0 0 120 120" fill="none">
          <Path d="M20 88H100" stroke="#243C2E" strokeWidth="4" strokeLinecap="round" />
          <Path d="M26 74L48 56L68 62L94 30" stroke="#16C94A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="94" cy="30" r="10" fill="#E6B832" />
        </Svg>
      );
    default:
      return (
        <Svg width={120} height={120} viewBox="0 0 120 120" fill="none">
          <Path
            d="M60 16L94 30V58C94 80 78 96 60 104C42 96 26 80 26 58V30L60 16Z"
            stroke="#16C94A"
            strokeWidth="4.5"
            fill="#13251B"
          />
          <Path d="M46 60L56 70L76 48" stroke="#E6B832" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
  }
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const pageWidth = Math.min(width, 560);
  const { colors, scale } = useAppTheme();
  const { t, lang } = useT();
  const setLanguage = useAppStore((s) => s.setLanguage);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [page, setPage] = useState(0);
  const [consent, setConsent] = useState(false);

  const pages = [
    { title: t.onboarding.page1Title, body: t.onboarding.page1Body },
    { title: t.onboarding.page2Title, body: t.onboarding.page2Body },
    { title: t.onboarding.page3Title, body: t.onboarding.page3Body },
    { title: t.onboarding.page4Title, body: t.onboarding.page4Body },
  ];

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    if (idx >= 0 && idx < pages.length) {
      setPage(idx);
    }
  };

  const goToPage = (target: number) => {
    scrollRef.current?.scrollTo({ x: target * pageWidth, animated: true });
    setPage(target);
  };

  const handleFinish = () => {
    if (!consent) return;
    completeOnboarding(true);
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.wrapper}>
        {/* Top bar: Language switcher + Skip */}
        <View style={styles.topRow}>
          <View style={styles.langBox}>
            <SegmentedButtonGroup<'fr' | 'sw'>
              value={lang}
              onChange={setLanguage}
              options={[
                { value: 'fr', label: 'FR' },
                { value: 'sw', label: 'SW' },
              ]}
            />
          </View>
          {page < 3 && (
            <Pressable
              onPress={() => goToPage(3)}
              accessibilityRole="button"
              style={styles.skipBtn}
            >
              <Text style={[styles.skipText, { color: colors.textSecondary, fontSize: Math.round(14 * scale) }]}>
                {t.common.skip}
              </Text>
            </Pressable>
          )}
        </View>

        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          style={styles.pager}
        >
          {pages.map((item, idx) => (
            <View key={item.title} style={[styles.page, { width: pageWidth }]}>
              <View style={styles.illustrationSlot}>
                <PageIllustration index={idx} />
              </View>

              <Text
                style={[
                  styles.title,
                  { color: colors.text, fontSize: Math.round(30 * scale) },
                ]}
              >
                {item.title}
              </Text>
              <Text
                style={[
                  styles.body,
                  { color: colors.textSecondary, fontSize: Math.round(16 * scale) },
                ]}
              >
                {item.body}
              </Text>

              {idx === 3 && (
                <Pressable
                  onPress={() => setConsent((prev) => !prev)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: consent }}
                  style={[
                    styles.consentRow,
                    {
                      backgroundColor: colors.card,
                      borderColor: consent ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={consent ? 'checkbox-marked' : 'checkbox-blank-outline'}
                    size={24}
                    color={consent ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.consentText,
                      { color: colors.text, fontSize: Math.round(13.5 * scale) },
                    ]}
                  >
                    {t.onboarding.consentLabel}
                  </Text>
                </Pressable>
              )}
            </View>
          ))}
        </ScrollView>

        {/* Pagination dots & primary CTA */}
        <View style={styles.footer}>
          <View style={styles.dots}>
            {pages.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.dot,
                  {
                    width: page === idx ? 26 : 8,
                    backgroundColor: page === idx ? colors.primary : colors.border,
                  },
                ]}
              />
            ))}
          </View>

          {page < 3 ? (
            <M3Button
              label={t.common.next}
              onPress={() => goToPage(page + 1)}
            />
          ) : (
            <M3Button
              label={t.onboarding.startButton}
              disabled={!consent}
              onPress={handleFinish}
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  wrapper: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  langBox: {
    width: 130,
  },
  skipBtn: {
    minHeight: 44,
    minWidth: 64,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  skipText: {
    fontFamily: FONTS.bodySemiBold,
  },
  pager: {
    flex: 1,
  },
  page: {
    paddingHorizontal: 24,
    justifyContent: 'center',
    gap: 16,
  },
  illustrationSlot: {
    marginBottom: 8,
  },
  title: {
    fontFamily: FONTS.displayExtraBold,
    lineHeight: 38,
  },
  body: {
    fontFamily: FONTS.bodyRegular,
    lineHeight: 24,
  },
  consentRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  consentText: {
    flex: 1,
    fontFamily: FONTS.bodyMedium,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 18,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
});

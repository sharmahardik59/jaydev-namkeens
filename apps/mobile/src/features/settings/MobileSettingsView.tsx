import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ACCENT_PRESETS, type AccentPresetId, type ThemeMode } from '@jaydev/design-tokens';
import type { SupportedLocale, TranslationDictionary } from '@jaydev/i18n';

interface MobileSettingsViewProps {
  t: TranslationDictionary;
  mode: ThemeMode;
  accentId: AccentPresetId;
  locale: SupportedLocale;
  colors: {
    background: string;
    surfaceLowest: string;
    surfaceLow: string;
    surfaceHigh: string;
    primary: string;
    onPrimary: string;
    onSurface: string;
    onSurfaceVariant: string;
    outlineVariant: string;
    error: string;
    errorContainer: string;
    success: string;
    successContainer: string;
  };
  userName: string;
  userRoleLabel: string;
  userContact: string;
  biometricLabel: string;
  biometricEnabled: boolean;
  onSetMode: (mode: ThemeMode) => void;
  onSetAccent: (accent: AccentPresetId) => void;
  onSetLocale: (locale: SupportedLocale) => void;
  onToggleBiometric: () => void;
  onRequestSignOut: () => void;
}

const LOCALES: Array<{ id: SupportedLocale; label: string; native: string }> = [
  { id: 'en', label: 'English', native: 'English' },
  { id: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
  { id: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { id: 'mr', label: 'Marathi', native: 'मराठी' },
];

export const MobileSettingsView: React.FC<MobileSettingsViewProps> = ({
  t,
  mode,
  accentId,
  locale,
  colors,
  userName,
  userRoleLabel,
  userContact,
  biometricLabel,
  biometricEnabled,
  onSetMode,
  onSetAccent,
  onSetLocale,
  onToggleBiometric,
  onRequestSignOut,
}) => {
  const presets = Object.values(ACCENT_PRESETS);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      {/* Account Summary Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceLowest, borderColor: colors.outlineVariant },
        ]}
      >
        <Text style={[styles.sectionKicker, { color: colors.primary }]}>ACCOUNT</Text>
        <Text style={[styles.accountName, { color: colors.onSurface }]}>{userName}</Text>
        <Text style={[styles.accountMeta, { color: colors.onSurfaceVariant }]}>
          {userRoleLabel} • {userContact}
        </Text>
      </View>

      {/* Appearance & Theme Mode */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceLowest, borderColor: colors.outlineVariant },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.onSurface }]}>
          {t.themeSectionTitle}
        </Text>
        <Text style={[styles.cardSub, { color: colors.onSurfaceVariant }]}>
          Warm Spice Linen (Light) or Roasted Espresso (Dark)
        </Text>
        <View style={styles.modeRow}>
          {(['light', 'dark'] as ThemeMode[]).map((item) => {
            const active = mode === item;
            return (
              <Pressable
                key={item}
                onPress={() => onSetMode(item)}
                style={[
                  styles.modeBtn,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceLow,
                    borderColor: active ? colors.primary : colors.outlineVariant,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    { color: active ? colors.onPrimary : colors.onSurface },
                  ]}
                >
                  {item === 'light' ? 'Light Mode' : 'Dark Mode'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.subLabel, { color: colors.onSurfaceVariant }]}>
          Accent Color Preset
        </Text>
        <View style={styles.accentGrid}>
          {presets.map((preset) => {
            const active = accentId === preset.id;
            return (
              <Pressable
                key={preset.id}
                onPress={() => onSetAccent(preset.id)}
                style={[
                  styles.accentChip,
                  {
                    backgroundColor: active ? colors.surfaceHigh : colors.surfaceLow,
                    borderColor: active ? preset.swatch : colors.outlineVariant,
                    borderWidth: active ? 2 : 1,
                  },
                ]}
              >
                <View style={[styles.swatchDot, { backgroundColor: preset.swatch }]} />
                <Text style={[styles.accentLabel, { color: colors.onSurface }]}>
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* App Language */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceLowest, borderColor: colors.outlineVariant },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.onSurface }]}>
          {t.languageSectionTitle}
        </Text>
        <View style={styles.localeGrid}>
          {LOCALES.map((item) => {
            const active = locale === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => onSetLocale(item.id)}
                style={[
                  styles.localeBtn,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceLow,
                    borderColor: active ? colors.primary : colors.outlineVariant,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.localeNative,
                    { color: active ? colors.onPrimary : colors.onSurface },
                  ]}
                >
                  {item.native}
                </Text>
                <Text
                  style={[
                    styles.localeEn,
                    { color: active ? colors.onPrimary : colors.onSurfaceVariant },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Quick Unlock / Biometrics */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceLowest, borderColor: colors.outlineVariant },
        ]}
      >
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.cardTitle, { color: colors.onSurface }]}>Quick Unlock</Text>
            <Text style={[styles.cardSub, { color: colors.onSurfaceVariant }]}>
              Use {biometricLabel} to open Jaydev Namkeens faster.
            </Text>
          </View>
          <Pressable
            onPress={onToggleBiometric}
            style={[
              styles.statusPill,
              {
                backgroundColor: biometricEnabled
                  ? colors.successContainer
                  : colors.surfaceHigh,
              },
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                { color: biometricEnabled ? colors.success : colors.onSurfaceVariant },
              ]}
            >
              {biometricEnabled ? 'Enabled' : 'Enable'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Hub Info & Sign Out */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceLowest, borderColor: colors.outlineVariant },
        ]}
      >
        <Text style={[styles.cardSub, { color: colors.onSurfaceVariant, marginBottom: 12 }]}>
          Jaydev Namkeens Wholesale Hub • Sihunj Chowkdi, Gujarat • App v1.0.0
        </Text>
        <Pressable
          onPress={onRequestSignOut}
          style={[styles.signOutBtn, { backgroundColor: colors.errorContainer }]}
        >
          <Text style={[styles.signOutText, { color: colors.error }]}>{t.signOutConfirm}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  card: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
  },
  sectionKicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 4 },
  accountName: { fontSize: 18, fontWeight: '800' },
  accountMeta: { fontSize: 13, marginTop: 2 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  cardSub: { fontSize: 12, marginTop: 3 },
  modeRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modeBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  modeBtnText: { fontSize: 13, fontWeight: '700' },
  subLabel: { fontSize: 12, fontWeight: '700', marginTop: 14, marginBottom: 8 },
  accentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  accentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  swatchDot: { width: 14, height: 14, borderRadius: 7 },
  accentLabel: { fontSize: 12, fontWeight: '700' },
  localeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  localeBtn: {
    width: '48%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  localeNative: { fontSize: 14, fontWeight: '800' },
  localeEn: { fontSize: 11, marginTop: 2 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  statusPillText: { fontSize: 12, fontWeight: '800' },
  signOutBtn: { paddingVertical: 13, borderRadius: 10, alignItems: 'center' },
  signOutText: { fontSize: 14, fontWeight: '800' },
});

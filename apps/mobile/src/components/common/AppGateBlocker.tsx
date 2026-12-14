import React from 'react';
import { Linking, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import type { AppGateDecision } from '@jaydev/domain';

interface BlockerProps {
  decision: AppGateDecision;
  checking: boolean;
  primaryColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  onRefresh: () => void;
}

export const AppGateBlocker: React.FC<BlockerProps> = ({
  decision,
  checking,
  primaryColor,
  backgroundColor,
  surfaceColor,
  textColor,
  onRefresh,
}) => {
  const isMaintenance = decision.decision === 'block_maintenance';
  const isComingSoon = decision.decision === 'block_coming_soon';
  const isForceUpdate = decision.decision === 'block_force_update';

  const badgeLabel = isMaintenance
    ? 'Scheduled Maintenance'
    : isComingSoon
      ? 'Launching Soon'
      : 'Update Required';

  const handleAction = () => {
    if (isForceUpdate && decision.storeUrl) {
      void Linking.openURL(decision.storeUrl);
      return;
    }
    onRefresh();
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor }]}>
      <View style={[styles.card, { backgroundColor: surfaceColor }]}>
        <View style={[styles.badge, { backgroundColor: primaryColor }]}>
          <Text style={styles.badgeText}>{badgeLabel}</Text>
        </View>

        <Text style={[styles.brand, { color: textColor }]}>
          JAYDEV NAMKEENS · SIHUNJ CHOWKDI
        </Text>
        <Text style={[styles.title, { color: textColor }]}>{decision.title}</Text>
        <Text style={[styles.message, { color: textColor }]}>{decision.message}</Text>

        {Boolean(decision.expectedReturnText) && (
          <View style={styles.infoBox}>
            <Text style={[styles.infoText, { color: textColor }]}>
              Expected availability: {decision.expectedReturnText}
            </Text>
          </View>
        )}

        {isForceUpdate && decision.currentVersion && decision.targetVersion && (
          <View style={styles.infoBox}>
            <Text style={[styles.infoText, { color: textColor }]}>
              Installed: v{decision.currentVersion} · Required: v{decision.targetVersion}
            </Text>
          </View>
        )}

        <Pressable
          onPress={handleAction}
          disabled={checking}
          style={[styles.button, { backgroundColor: primaryColor, opacity: checking ? 0.65 : 1 }]}
        >
          <Text style={styles.buttonText}>
            {isForceUpdate ? 'Update Now' : checking ? 'Checking...' : 'Check Again'}
          </Text>
        </Pressable>

        {Boolean(decision.supportPhone) && (
          <Pressable onPress={() => void Linking.openURL(`tel:${decision.supportPhone}`)}>
            <Text style={[styles.support, { color: textColor }]}>
              Wholesale Support: {decision.supportPhone}
            </Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
};

interface SoftUpdateProps {
  decision: AppGateDecision;
  primaryColor: string;
  onDismiss: () => void;
}

export const SoftUpdateBanner: React.FC<SoftUpdateProps> = ({
  decision,
  primaryColor,
  onDismiss,
}) => (
  <View style={[styles.banner, { backgroundColor: primaryColor }]}>
    <Text style={styles.bannerText} numberOfLines={2}>
      {decision.title}
      {decision.targetVersion ? ` (v${decision.targetVersion})` : ''}: {decision.message}
    </Text>
    <View style={styles.bannerActions}>
      {decision.storeUrl && (
        <Pressable
          onPress={() => void Linking.openURL(decision.storeUrl!)}
          style={styles.bannerPrimaryBtn}
        >
          <Text style={[styles.bannerPrimaryText, { color: primaryColor }]}>Update</Text>
        </Pressable>
      )}
      <Pressable onPress={onDismiss} style={styles.bannerLaterBtn}>
        <Text style={styles.bannerLaterText}>Later</Text>
      </Pressable>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: 24 },
  card: {
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  badge: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, marginBottom: 16 },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  brand: { fontSize: 11, fontWeight: '700', opacity: 0.55, letterSpacing: 1, marginBottom: 8 },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  message: { fontSize: 14, lineHeight: 21, textAlign: 'center', opacity: 0.8, marginBottom: 18 },
  infoBox: {
    backgroundColor: 'rgba(200, 106, 0, 0.08)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 18,
  },
  infoText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  button: { borderRadius: 14, paddingHorizontal: 28, paddingVertical: 14, width: '100%', alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  support: { fontSize: 12, opacity: 0.7, marginTop: 16, textDecorationLine: 'underline' },
  banner: { paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  bannerText: { color: '#FFFFFF', fontSize: 12, flex: 1 },
  bannerActions: { flexDirection: 'row', gap: 8 },
  bannerPrimaryBtn: { backgroundColor: '#FFFFFF', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  bannerPrimaryText: { fontSize: 12, fontWeight: '700' },
  bannerLaterBtn: { borderColor: 'rgba(255,255,255,0.6)', borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  bannerLaterText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
});

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export const ReachabilityBar: React.FC<{ isOnline: boolean; onlineText: string; offlineText: string }> = ({
  isOnline,
  onlineText,
  offlineText,
}) => (
  <View style={[styles.bar, { backgroundColor: isOnline ? '#146C43' : '#9A5B00' }]}>
    <Text style={styles.text}>{isOnline ? onlineText : offlineText}</Text>
  </View>
);

const styles = StyleSheet.create({
  bar: { width: '100%', paddingVertical: 6, paddingHorizontal: 14, alignItems: 'center' },
  text: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});

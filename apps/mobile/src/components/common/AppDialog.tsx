import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  primaryColor: string;
  surfaceColor: string;
  textColor: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AppDialog: React.FC<Props> = ({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive,
  primaryColor,
  surfaceColor,
  textColor,
  onConfirm,
  onCancel,
}) => (
  <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
    <View style={styles.backdrop}>
      <View style={[styles.card, { backgroundColor: surfaceColor }]}>
        <Text style={[styles.title, { color: textColor }]}>{title}</Text>
        <Text style={[styles.message, { color: textColor }]}>{message}</Text>
        <View style={styles.actions}>
          <Pressable onPress={onCancel} style={styles.btn}>
            <Text style={{ color: textColor, fontWeight: '600' }}>{cancelLabel}</Text>
          </Pressable>
          <Pressable onPress={onConfirm} style={[styles.btn, { backgroundColor: destructive ? '#BA1A1A' : primaryColor }]}>
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{confirmLabel}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  card: { borderRadius: 20, padding: 20 },
  title: { fontSize: 18, fontWeight: '700' },
  message: { marginTop: 8, fontSize: 14, opacity: 0.8 },
  actions: { marginTop: 20, flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  btn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
});

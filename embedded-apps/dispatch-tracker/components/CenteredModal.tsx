import { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { colors, radius, shadow } from '@/constants/theme';

/** Ported from _modal_css() — centered card over a dimmed backdrop, used by every dialog. */
export function CenteredModal({
  visible,
  onClose,
  children,
  maxWidth = 540,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: number;
}) {
  // A pixel cap, not '85%': the percentage had no sized parent to resolve against, so a tall form
  // (the dispatch dialog) grew past the viewport and its heading was clipped off the top at 100% zoom.
  // The backdrop adds 16px padding on each side, so stay inside what is left of the window.
  const { height } = useWindowDimensions();
  const cardMaxHeight = Math.max(240, height - 48);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.centerWrap} pointerEvents="box-none">
          <Pressable onPress={(e) => e.stopPropagation()} style={[styles.card, shadow.lg, { maxWidth, maxHeight: cardMaxHeight }]}>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator stickyHeaderIndices={[0]}>{children}</ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

export function ModalHeader({
  iconBg,
  icon,
  title,
  titleColor,
  subtitle,
}: {
  iconBg: string;
  icon: string;
  title: string;
  titleColor: string;
  subtitle: string;
}) {
  return (
    <View style={styles.header}>
      <View style={[styles.iconChip, { backgroundColor: iconBg }]}>
        <Text style={{ fontSize: 18 }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: titleColor }]}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  centerWrap: { width: '100%', alignItems: 'center' },
  card: { width: '100%', backgroundColor: colors.surface, borderRadius: radius.lg, padding: 20 },
  // Child 0 of every dialog: pinned to the top of the scroll area, so it needs its own opaque background.
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 12, marginBottom: 4, backgroundColor: colors.surface },
  iconChip: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800' },
  subtitle: { fontSize: 11, color: colors.g400, marginTop: 2 },
});

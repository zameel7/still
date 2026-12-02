import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ThemePalette } from '../theme/tokens';

/**
 * Prominent disclosure shown before sending the user to Android Accessibility settings.
 * Required by Google Play's User Data policy for AccessibilityService use by apps that are
 * not accessibility tools. Keep the wording in sync with what StillAccessibilityService reads.
 */
export function AccessibilityDisclosure({
  visible,
  pal,
  onAgree,
  onDecline,
}: {
  visible: boolean;
  pal: ThemePalette;
  onAgree: () => void;
  onDecline: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDecline} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View
          style={[styles.card, { backgroundColor: pal.surface, borderColor: pal.border }]}
          accessibilityViewIsModal
        >
          <ScrollView contentContainerStyle={{ gap: 14 }} showsVerticalScrollIndicator={false}>
            <Text style={[styles.eyebrow, { color: pal.accent }]}>Accessibility permission</Text>
            <Text style={[styles.title, { color: pal.ink }]} accessibilityRole="header">
              Allow still. to count Reels & Shorts?
            </Text>
            <Text style={[styles.body, { color: pal.muted }]}>
              To count the Reels and Shorts you swipe past, still. uses Android’s Accessibility Service.
              This is optional, and still. works without it.
            </Text>

            <View style={[styles.box, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}>
              <Text style={[styles.boxTitle, { color: pal.ink }]}>What it uses</Text>
              <Bullet pal={pal}>Which app is open, so counting only happens in the apps you chose.</Bullet>
              <Bullet pal={pal}>
                Scroll events and a few short on-screen labels, like a creator name or caption, inside Instagram,
                YouTube, Facebook and TikTok, to tell one video from the next.
              </Bullet>
            </View>

            <View style={[styles.box, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}>
              <Text style={[styles.boxTitle, { color: pal.ink }]}>What it never does</Text>
              <Bullet pal={pal}>Never reads your messages, passwords or what you type.</Bullet>
              <Bullet pal={pal}>Labels are checked in memory and thrown away. Only your daily count is saved.</Bullet>
              <Bullet pal={pal}>Nothing leaves your phone. No accounts, no servers, no analytics.</Bullet>
            </View>

            <Text style={[styles.body, { color: pal.muted }]}>
              Next, Android opens Accessibility settings. Find still. and turn it on. You can turn it off anytime
              there or in still.’s settings.
            </Text>
          </ScrollView>

          <View style={{ gap: 8, marginTop: 16 }}>
            <Pressable
              style={[styles.btn, { backgroundColor: pal.accent }]}
              onPress={onAgree}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, { color: pal.onAccent }]}>Agree and continue</Text>
            </Pressable>
            <Pressable style={styles.btn} onPress={onDecline} accessibilityRole="button">
              <Text style={[styles.btnText, { color: pal.muted }]}>Not now</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Bullet({ pal, children }: { pal: ThemePalette; children: React.ReactNode }) {
  return (
    <View style={styles.bulletRow}>
      <View style={[styles.dot, { backgroundColor: pal.accent }]} />
      <Text style={[styles.bulletText, { color: pal.ink }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    maxHeight: '90%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
  },
  eyebrow: { fontSize: 12.5, fontWeight: '700', letterSpacing: 0.3 },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4, lineHeight: 27 },
  body: { fontSize: 14, lineHeight: 20 },
  box: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  boxTitle: { fontSize: 14, fontWeight: '700' },
  bulletRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  bulletText: { flex: 1, fontSize: 13.5, lineHeight: 19 },
  btn: { minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 15.5, fontWeight: '700' },
});

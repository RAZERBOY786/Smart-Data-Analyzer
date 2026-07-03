import React, { useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { C, Sp } from '@/constants/theme';
import { GlassCard } from '@/components/GlassCard';
import { Btn } from '@/components/Btn';
import { PressableScale } from '@/components/PressableScale';
import { AnimatedEntrance } from '@/components/AnimatedEntrance';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 800, useNativeDriver: true }),
    ]).start();
  }, []);

  const features = [
    { icon: 'analytics-outline', title: 'Auto-Visualizations', desc: 'AI generates charts instantly', color: C.primary.main, route: '/(tabs)/dashboard' as const },
    { icon: 'bulb-outline', title: 'AI Insights', desc: 'Diagnose and fix data issues', color: C.accent.green, route: '/(tabs)/insights' as const },
    { icon: 'trending-up', title: 'Predictive Analytics', desc: 'ML models with 10-fold CV', color: C.accent.purple, route: '/(tabs)/prediction' as const },
  ];

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Animated.View style={[styles.content, { opacity: fade, transform: [{ translateY: slide }] }]}>
          <Text style={styles.heroTitle}>
            Turn Data into{'\n'}<Text style={{ color: C.primary.light }}>Decisions.</Text>
          </Text>
          <Text style={styles.heroDesc}>Deep neural networks synthesize your datasets into actionable visual insights in real-time.</Text>

          <View style={styles.ctaRow}>
            <Btn title="Get Started" onPress={() => router.push('/(tabs)/upload')} size="lg" icon={<Ionicons name="rocket" size={20} color="#fff" />} />
            <PressableScale onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}>
              <View style={styles.demoBtn}>
                <Ionicons name="play-circle" size={22} color={C.primary.light} />
                <Text style={styles.demoText}>Watch Demo</Text>
              </View>
            </PressableScale>
          </View>

          <GlassCard style={styles.previewCard}>
            <View style={styles.chartBars}>
              {[0.4, 0.7, 0.5, 0.9, 0.6, 0.8, 0.3].map((h, i) => (
                <PressableScale key={i} scale={0.9} onPress={() => Haptics.selectionAsync()}>
                  <View style={[styles.bar, { height: h * 120, backgroundColor: i === 3 ? C.secondary.main : C.primary.main, opacity: 0.6 + h * 0.4, width: (width - 100) / 7 }]} />
                </PressableScale>
              ))}
            </View>
            <View style={styles.anomalyBadge}>
              <Ionicons name="warning" size={14} color={C.accent.yellow} />
              <Text style={styles.anomalyText}>Anomaly Detected — 12% deviation in Q4</Text>
            </View>
          </GlassCard>

          <Text style={styles.sectionTitle}>Intelligent Features</Text>

          {features.map((f, i) => (
            <AnimatedEntrance key={i} delay={i * 100}>
              <PressableScale onPress={() => router.push(f.route)}>
                <GlassCard style={styles.featureCard}>
                  <View style={[styles.featureIcon, { backgroundColor: f.color + '20' }]}>
                    <Ionicons name={f.icon as any} size={24} color={f.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.featureTitle}>{f.title}</Text>
                    <Text style={styles.featureDesc}>{f.desc}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={C.text.tertiary} />
                </GlassCard>
              </PressableScale>
            </AnimatedEntrance>
          ))}

          <GlassCard style={{ marginTop: Sp.md }}>
            <Text style={styles.sectionTitle}>Visualize Complexity in Seconds</Text>
            {['SQL/NoSQL/API connectors', 'Python/R integration', 'SOC2 Type II compliance'].map((item, i) => (
              <AnimatedEntrance key={i} delay={200 + i * 80}>
                <View style={styles.checkItem}>
                  <Ionicons name="checkmark-circle" size={18} color={C.accent.green} />
                  <Text style={styles.checkText}>{item}</Text>
                </View>
              </AnimatedEntrance>
            ))}
          </GlassCard>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg.primary },
  scroll: { paddingBottom: Sp.xl },
  content: { padding: Sp.screenPad },
  heroTitle: { fontSize: Sp.f.hero, fontWeight: Sp.w.bold, color: C.text.primary, marginBottom: Sp.md, lineHeight: 44 },
  heroDesc: { fontSize: Sp.f.base, color: C.text.secondary, lineHeight: 24, marginBottom: Sp.xl, maxWidth: 340 },
  ctaRow: { flexDirection: 'row', alignItems: 'center', gap: Sp.md, marginBottom: Sp.xl },
  demoBtn: { flexDirection: 'row', alignItems: 'center', gap: Sp.xs, paddingVertical: Sp.md, paddingHorizontal: Sp.lg, backgroundColor: C.glass.bg, borderRadius: Sp.r.md, borderWidth: 1, borderColor: C.glass.border },
  demoText: { fontSize: Sp.f.base, color: C.primary.light, fontWeight: Sp.w.semi },
  previewCard: { marginBottom: Sp.xl, overflow: 'hidden' },
  chartBars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 120, marginBottom: Sp.md },
  bar: { borderRadius: Sp.r.sm },
  anomalyBadge: { flexDirection: 'row', alignItems: 'center', gap: Sp.xs, backgroundColor: 'rgba(245,158,11,0.1)', borderRadius: Sp.r.md, padding: Sp.sm },
  anomalyText: { fontSize: Sp.f.xs, color: C.accent.yellow, fontWeight: Sp.w.med },
  sectionTitle: { fontSize: Sp.f.lg, fontWeight: Sp.w.bold, color: C.text.primary, marginBottom: Sp.md },
  featureCard: { flexDirection: 'row', alignItems: 'center', gap: Sp.md, marginBottom: 0 },
  featureIcon: { width: 48, height: 48, borderRadius: Sp.r.lg, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: Sp.f.base, fontWeight: Sp.w.semi, color: C.text.primary, marginBottom: 2 },
  featureDesc: { fontSize: Sp.f.sm, color: C.text.secondary },
  checkItem: { flexDirection: 'row', alignItems: 'center', gap: Sp.sm, marginBottom: Sp.sm },
  checkText: { fontSize: Sp.f.md, color: C.text.secondary },
});

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { C, Sp } from '@/constants/theme';
import { GlassCard } from '@/components/GlassCard';
import { Badge } from '@/components/Badge';
import { PressableScale } from '@/components/PressableScale';
import { AnimatedEntrance } from '@/components/AnimatedEntrance';
import { getStats } from '@/services/api';

interface Stats {
  total_datasets: number;
  total_rows: number;
  total_columns: number;
  models_trained: number;
  last_upload: string;
}

export default function DashboardScreen() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const data = await getStats();
      setStats(data);
    } catch (e) {
      console.warn('Failed to load stats:', e);
      setStats({ total_datasets: 0, total_rows: 0, total_columns: 0, models_trained: 0, last_upload: 'Never' });
    }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const statCards = [
    { label: 'Total Datasets', value: stats?.total_datasets?.toString() || '0', icon: 'server-outline', cc: 'neutral' as const },
    { label: 'Total Rows', value: stats?.total_rows ? `${(stats.total_rows / 1000).toFixed(1)}k` : '0', icon: 'document-text-outline', cc: 'positive' as const },
    { label: 'Models Trained', value: stats?.models_trained?.toString() || '0', icon: 'hardware-chip-outline', cc: 'positive' as const },
  ];

  const features = [
    { icon: 'cloud-upload-outline', title: 'Upload & Analyze', desc: 'Upload CSV/JSON datasets for automatic analysis' },
    { icon: 'bar-chart-outline', title: 'Visualizations', desc: 'Interactive bar, line, and pie charts' },
    { icon: 'bulb-outline', title: 'AI Insights', desc: 'Automatic discoveries, anomalies, and correlations' },
    { icon: 'trending-up', title: 'Predictions', desc: 'ML models: Random Forest, Linear Regression, XGBoost' },
  ];

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary.main} colors={[C.primary.main]} />}
      >
        <GlassCard style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Welcome back, Analyst</Text>
              <Text style={styles.heroDesc}>
                {stats && stats.total_datasets > 0
                  ? `${stats.total_datasets} datasets loaded. Neural engine ready.`
                  : 'Upload your first dataset to get started.'}
              </Text>
            </View>
            <Badge label={stats && stats.total_datasets > 0 ? 'ACTIVE' : 'IDLE'} variant={stats && stats.total_datasets > 0 ? 'success' : 'default'} />
          </View>
        </GlassCard>

        <View style={styles.statsRow}>
          {statCards.map((s, i) => {
            const cc = s.cc === 'positive' ? C.accent.green : C.text.secondary;
            return (
              <AnimatedEntrance key={i} delay={i * 100}>
                <PressableScale>
                  <GlassCard style={styles.statCard}>
                    <View style={styles.statHeader}>
                      <Text style={styles.statLabel}>{s.label}</Text>
                      <Animated.View style={[styles.statIcon, { transform: [{ scale: pulseAnim }] }]}>
                        <Ionicons name={s.icon as any} size={16} color={C.primary.light} />
                      </Animated.View>
                    </View>
                    <Text style={styles.statValue}>{s.value}</Text>
                    <View style={styles.changeRow}>
                      <Ionicons name="checkmark-circle" size={12} color={cc} />
                      <Text style={[styles.changeText, { color: cc }]}>Ready</Text>
                    </View>
                  </GlassCard>
                </PressableScale>
              </AnimatedEntrance>
            );
          })}
        </View>

        <AnimatedEntrance delay={300}>
          <GlassCard style={styles.infoCard}>
            <Ionicons name="rocket-outline" size={32} color={C.primary.main} />
            <Text style={styles.infoTitle}>Smart Data Analyzer</Text>
            <Text style={styles.infoDesc}>AI-Powered Data Visualization & Prediction Platform. Upload datasets, generate visualizations, insights, and ML predictions.</Text>
          </GlassCard>
        </AnimatedEntrance>

        <GlassCard>
          <Text style={styles.latLabel}>System Status</Text>
          <Text style={styles.latValue}>Online</Text>
          <Text style={styles.latSub}>Backend API</Text>
          <View style={styles.latBar}>
            <View style={[styles.latFill, { width: '100%', backgroundColor: C.accent.green }]} />
          </View>
          <Text style={styles.latStatus}>All Systems Operational</Text>
        </GlassCard>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Features</Text>
        </View>

        {features.map((f, i) => (
          <AnimatedEntrance key={i} delay={400 + i * 80}>
            <PressableScale>
              <GlassCard style={styles.featureCard}>
                <View style={[styles.featureIcon, { backgroundColor: C.primary.glow }]}>
                  <Ionicons name={f.icon as any} size={24} color={C.primary.main} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.featureTitle}>{f.title}</Text>
                  <Text style={styles.featureDesc}>{f.desc}</Text>
                </View>
              </GlassCard>
            </PressableScale>
          </AnimatedEntrance>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg.primary },
  scroll: { paddingBottom: 100, paddingHorizontal: Sp.screenPad, paddingTop: Sp.lg },
  heroCard: { marginBottom: Sp.md },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroTitle: { fontSize: Sp.f.xl, fontWeight: Sp.w.bold, color: C.text.primary, marginBottom: 4 },
  heroDesc: { fontSize: Sp.f.sm, color: C.text.secondary },
  statsRow: { flexDirection: 'row', gap: Sp.sm, marginBottom: Sp.lg },
  statCard: { flex: 1, padding: Sp.md },
  statHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Sp.sm },
  statLabel: { fontSize: Sp.f.xs, color: C.text.secondary, fontWeight: Sp.w.med },
  statIcon: { width: 28, height: 28, borderRadius: Sp.r.sm, backgroundColor: C.primary.glow, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: Sp.f.xxl, fontWeight: Sp.w.bold, color: C.text.primary, marginBottom: 4 },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  changeText: { fontSize: Sp.f.xs, fontWeight: Sp.w.med },
  infoCard: { alignItems: 'center', paddingVertical: Sp.xl, marginBottom: Sp.md },
  infoTitle: { fontSize: Sp.f.xl, fontWeight: Sp.w.bold, color: C.text.primary, marginTop: Sp.md },
  infoDesc: { fontSize: Sp.f.sm, color: C.text.secondary, textAlign: 'center', marginTop: Sp.sm, lineHeight: 20 },
  latLabel: { fontSize: Sp.f.sm, color: C.text.secondary, fontWeight: Sp.w.med, textTransform: 'uppercase', letterSpacing: 0.5 },
  latValue: { fontSize: Sp.f.xxxl, fontWeight: Sp.w.bold, color: C.accent.green, marginVertical: 4 },
  latSub: { fontSize: Sp.f.xs, color: C.text.tertiary, marginBottom: Sp.sm },
  latBar: { height: 4, backgroundColor: C.border.light, borderRadius: 2, overflow: 'hidden', marginBottom: Sp.xs },
  latFill: { height: '100%', borderRadius: 2 },
  latStatus: { fontSize: Sp.f.xs, color: C.accent.green, fontWeight: Sp.w.med },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Sp.md, marginTop: Sp.lg },
  sectionTitle: { fontSize: Sp.f.lg, fontWeight: Sp.w.bold, color: C.text.primary },
  featureCard: { flexDirection: 'row', alignItems: 'center', gap: Sp.md, marginBottom: 0 },
  featureIcon: { width: 48, height: 48, borderRadius: Sp.r.lg, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: Sp.f.base, fontWeight: Sp.w.semi, color: C.text.primary, marginBottom: 2 },
  featureDesc: { fontSize: Sp.f.sm, color: C.text.secondary },
});

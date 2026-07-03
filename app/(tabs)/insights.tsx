import React, { useState, useCallback, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { C, Sp } from '@/constants/theme';
import { GlassCard } from '@/components/GlassCard';
import { Badge } from '@/components/Badge';
import { Btn } from '@/components/Btn';
import { PressableScale } from '@/components/PressableScale';
import { AnimatedEntrance } from '@/components/AnimatedEntrance';
import {
  getDatasets, diagnoseDataset, cleanDataset,
  Dataset, Problem, DiagnosisResult, CleanResult,
} from '@/services/api';

export default function InsightsScreen() {
  const router = useRouter();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [cleanResult, setCleanResult] = useState<CleanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const successBounce = useRef(new Animated.Value(0)).current;

  const loadDatasets = useCallback(async () => {
    try {
      const data = await getDatasets();
      setDatasets(data);
    } catch (e) {
      console.warn('Failed to load datasets:', e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDatasets();
    }, [loadDatasets])
  );

  const selectAndDiagnose = async (ds: Dataset) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedDataset(ds);
    setCleanResult(null);
    setLoading(true);
    try {
      const result = await diagnoseDataset(ds.id);
      setDiagnosis(result);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to diagnose dataset. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const fixAllProblems = async () => {
    if (!selectedDataset) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(
      'Fix All Problems',
      `This will clean "${selectedDataset.name}" by removing duplicates, filling missing values, capping outliers, and dropping useless columns. Continue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Fix All',
          style: 'destructive',
          onPress: async () => {
            setCleaning(true);
            try {
              const result = await cleanDataset(selectedDataset.id);
              setCleanResult(result);
              setDiagnosis(null);
              loadDatasets();
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Animated.spring(successBounce, { toValue: 1, useNativeDriver: true, bounciness: 6 }).start();
            } catch {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', 'Failed to clean dataset.');
            } finally {
              setCleaning(false);
            }
          },
        },
      ],
    );
  };

  const goToPrediction = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/(tabs)/prediction');
  };

  const severityColor = (s: string) => {
    switch (s) {
      case 'high': return C.accent.red;
      case 'medium': return C.accent.yellow;
      default: return C.accent.green;
    }
  };

  const problemIcon = (type: string) => {
    switch (type) {
      case 'missing_values': return 'water-outline';
      case 'duplicates': return 'copy-outline';
      case 'outliers': return 'warning-outline';
      case 'useless_columns': return 'trash-outline';
      case 'high_cardinality': return 'layers-outline';
      default: return 'alert-circle-outline';
    }
  };

  const groupedProblems = diagnosis?.problems.reduce<Record<string, Problem[]>>((acc, p) => {
    if (!acc[p.type]) acc[p.type] = [];
    acc[p.type].push(p);
    return acc;
  }, {}) || {};

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AI Insights</Text>
        <Text style={styles.headerSub}>Diagnose and fix dataset problems</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AnimatedEntrance>
          <GlassCard style={styles.heroCard}>
            <View style={styles.heroRow}>
              <View style={styles.heroIcon}>
                <Ionicons name="medical" size={28} color={C.secondary.main} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroTitle}>Data Health Check</Text>
                <Text style={styles.heroDesc}>Select a dataset to scan for problems, then fix them all in one click.</Text>
              </View>
            </View>
          </GlassCard>
        </AnimatedEntrance>

        {datasets.length === 0 ? (
          <GlassCard style={{ alignItems: 'center', paddingVertical: Sp.xl }}>
            <Ionicons name="folder-open-outline" size={40} color={C.text.tertiary} />
            <Text style={{ fontSize: Sp.f.md, color: C.text.tertiary, marginTop: Sp.sm, marginBottom: Sp.md }}>No datasets available</Text>
            <Btn title="Upload a Dataset" onPress={() => { Haptics.selectionAsync(); router.push('/(tabs)/upload'); }} size="sm" icon={<Ionicons name="cloud-upload" size={16} color="#fff" />} />
          </GlassCard>
        ) : (
          <>
            <Text style={styles.sectionTitle}>Select Dataset</Text>
            {datasets.map((ds, i) => (
              <AnimatedEntrance key={ds.id} delay={i * 80}>
                <PressableScale onPress={() => selectAndDiagnose(ds)}>
                  <GlassCard style={styles.datasetCard}>
                    <View style={styles.datasetRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.datasetName}>{ds.name}</Text>
                        <Text style={styles.datasetMeta}>{ds.rows.toLocaleString()} rows x {ds.columns} cols</Text>
                      </View>
                      <Btn
                        title={loading && selectedDataset?.id === ds.id ? 'Scanning...' : 'Diagnose'}
                        onPress={() => selectAndDiagnose(ds)}
                        size="sm"
                        loading={loading && selectedDataset?.id === ds.id}
                        disabled={loading || cleaning}
                      />
                    </View>
                  </GlassCard>
                </PressableScale>
              </AnimatedEntrance>
            ))}
          </>
        )}

        {diagnosis && (
          <>
            <AnimatedEntrance>
              <GlassCard style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>Scan Results</Text>
                <View style={styles.statsRow}>
                  {[
                    { label: 'Problems', value: diagnosis.total_problems, color: diagnosis.total_problems > 0 ? C.accent.red : C.accent.green, icon: 'alert-circle' },
                    { label: 'Missing', value: diagnosis.summary.missing_total, color: C.accent.yellow, icon: 'water' },
                    { label: 'Duplicates', value: diagnosis.summary.duplicate_rows, color: C.accent.purple, icon: 'copy' },
                    { label: 'Outliers', value: diagnosis.summary.outlier_columns, color: C.primary.main, icon: 'warning' },
                  ].map((s, i) => (
                    <View key={i} style={styles.statItem}>
                      <Ionicons name={s.icon as any} size={18} color={s.color} />
                      <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
                      <Text style={styles.statLabel}>{s.label}</Text>
                    </View>
                  ))}
                </View>
              </GlassCard>
            </AnimatedEntrance>

            {Object.entries(groupedProblems).map(([type, problems], gi) => (
              <View key={type}>
                <View style={styles.groupHeader}>
                  <Ionicons name={problemIcon(type) as any} size={18} color={severityColor(problems[0].severity)} />
                  <Text style={styles.groupTitle}>{type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</Text>
                  <Badge label={`${problems.length}`} variant="default" />
                </View>
                {problems.map((p, pi) => (
                  <AnimatedEntrance key={p.id} delay={gi * 100 + pi * 60}>
                    <PressableScale onPress={() => Haptics.selectionAsync()}>
                      <GlassCard style={{ ...styles.problemCard, borderLeftColor: severityColor(p.severity) }}>
                        <View style={styles.problemHeader}>
                          <View style={[styles.problemDot, { backgroundColor: severityColor(p.severity) }]} />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.problemTitle}>{p.title}</Text>
                            {p.column !== '_all_' && <Text style={styles.problemColumn}>{p.column}</Text>}
                          </View>
                          <Badge label={p.severity} variant={p.severity === 'high' ? 'danger' : 'default'} />
                        </View>
                        <Text style={styles.problemDesc}>{p.description}</Text>
                      </GlassCard>
                    </PressableScale>
                  </AnimatedEntrance>
                ))}
              </View>
            ))}

            <Btn
              title={cleaning ? 'Fixing All Problems...' : `Fix All ${diagnosis.total_problems} Problems`}
              onPress={fixAllProblems}
              loading={cleaning}
              disabled={cleaning || diagnosis.total_problems === 0}
              fullWidth
              size="lg"
              icon={!cleaning ? <Ionicons name="build" size={20} color="#fff" /> : undefined}
            />
          </>
        )}

        {cleanResult && (
          <Animated.View style={{ transform: [{ scale: successBounce.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }], opacity: successBounce.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }) }}>
            <GlassCard style={styles.successCard}>
              <View style={styles.successHeader}>
                <View style={styles.successIcon}>
                  <Ionicons name="checkmark-circle" size={40} color={C.accent.green} />
                </View>
                <Text style={styles.successTitle}>Dataset Fixed!</Text>
                <Text style={styles.successSub}>{cleanResult.total_changes} changes applied successfully</Text>
              </View>

              <View style={styles.changesSummary}>
                <View style={styles.changeRow}>
                  <Text style={styles.changeLabel}>Rows</Text>
                  <Text style={styles.changeValue}>{cleanResult.rows_before} → {cleanResult.rows_after}</Text>
                </View>
                <View style={styles.changeRow}>
                  <Text style={styles.changeLabel}>Columns</Text>
                  <Text style={styles.changeValue}>{cleanResult.columns_before} → {cleanResult.columns_after}</Text>
                </View>
              </View>

              <Text style={styles.changesTitle}>Changes Applied</Text>
              {cleanResult.changes.map((change, i) => (
                <AnimatedEntrance key={i} delay={i * 60}>
                  <View style={styles.changeItem}>
                    <Ionicons name="checkmark" size={14} color={C.accent.green} />
                    <Text style={styles.changeText}>{change}</Text>
                  </View>
                </AnimatedEntrance>
              ))}
            </GlassCard>

            <Btn
              title="Go to Prediction"
              onPress={goToPrediction}
              fullWidth
              size="lg"
              icon={<Ionicons name="trending-up" size={20} color="#fff" />}
            />
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg.primary },
  header: { paddingHorizontal: Sp.screenPad, paddingTop: Sp.lg, paddingBottom: Sp.sm },
  headerTitle: { fontSize: Sp.f.xl, fontWeight: Sp.w.bold, color: C.text.primary },
  headerSub: { fontSize: Sp.f.sm, color: C.text.secondary, marginTop: 2 },
  scroll: { paddingBottom: 100, paddingHorizontal: Sp.screenPad },

  heroCard: { marginBottom: Sp.lg },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: Sp.md },
  heroIcon: { width: 56, height: 56, borderRadius: Sp.r.xl, backgroundColor: C.secondary.glow, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontSize: Sp.f.lg, fontWeight: Sp.w.bold, color: C.text.primary, marginBottom: 2 },
  heroDesc: { fontSize: Sp.f.sm, color: C.text.secondary, lineHeight: 18 },

  sectionTitle: { fontSize: Sp.f.lg, fontWeight: Sp.w.bold, color: C.text.primary, marginBottom: Sp.md },
  datasetCard: { marginBottom: 0 },
  datasetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  datasetName: { fontSize: Sp.f.md, fontWeight: Sp.w.semi, color: C.text.primary },
  datasetMeta: { fontSize: Sp.f.xs, color: C.text.tertiary, marginTop: 2 },

  summaryCard: { marginBottom: Sp.md },
  summaryTitle: { fontSize: Sp.f.lg, fontWeight: Sp.w.bold, color: C.text.primary, marginBottom: Sp.md },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statItem: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: Sp.f.xl, fontWeight: Sp.w.bold, marginTop: 4 },
  statLabel: { fontSize: Sp.f.xs, color: C.text.tertiary, marginTop: 2 },

  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: Sp.sm, marginTop: Sp.md, marginBottom: Sp.sm },
  groupTitle: { flex: 1, fontSize: Sp.f.base, fontWeight: Sp.w.semi, color: C.text.primary },

  problemCard: { marginBottom: 0, borderLeftWidth: 3, paddingLeft: Sp.sm },
  problemHeader: { flexDirection: 'row', alignItems: 'center', gap: Sp.sm, marginBottom: Sp.xs },
  problemDot: { width: 8, height: 8, borderRadius: 4 },
  problemTitle: { fontSize: Sp.f.md, fontWeight: Sp.w.semi, color: C.text.primary },
  problemColumn: { fontSize: Sp.f.xs, color: C.text.tertiary, marginTop: 1 },
  problemDesc: { fontSize: Sp.f.sm, color: C.text.secondary, lineHeight: 18, paddingLeft: 16 },

  successCard: { marginTop: Sp.md, marginBottom: Sp.md },
  successHeader: { alignItems: 'center', marginBottom: Sp.lg },
  successIcon: { marginBottom: Sp.sm },
  successTitle: { fontSize: Sp.f.xl, fontWeight: Sp.w.bold, color: C.accent.green, marginBottom: 4 },
  successSub: { fontSize: Sp.f.sm, color: C.text.secondary },

  changesSummary: { backgroundColor: C.bg.primary, borderRadius: Sp.r.md, padding: Sp.md, marginBottom: Sp.md },
  changeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Sp.xs },
  changeLabel: { fontSize: Sp.f.sm, color: C.text.secondary },
  changeValue: { fontSize: Sp.f.sm, fontWeight: Sp.w.semi, color: C.text.primary },

  changesTitle: { fontSize: Sp.f.md, fontWeight: Sp.w.semi, color: C.text.primary, marginBottom: Sp.sm },
  changeItem: { flexDirection: 'row', alignItems: 'flex-start', gap: Sp.sm, marginBottom: Sp.xs },
  changeText: { flex: 1, fontSize: Sp.f.sm, color: C.text.secondary, lineHeight: 18 },
});

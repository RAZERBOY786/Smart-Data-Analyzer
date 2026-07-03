import React, { useState, useCallback, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, Animated, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { C, Sp } from '@/constants/theme';
import { GlassCard } from '@/components/GlassCard';
import { Btn } from '@/components/Btn';
import { PressableScale } from '@/components/PressableScale';
import { AnimatedEntrance } from '@/components/AnimatedEntrance';
import { getDatasets, getPrediction, Dataset } from '@/services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const MODELS = [
  { key: 'random_forest', label: 'Random Forest' },
  { key: 'linear_regression', label: 'Linear Regression' },
  { key: 'xgboost', label: 'XGBoost' },
];

export default function PredictionScreen() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);
  const [targetColumn, setTargetColumn] = useState('');
  const [model, setModel] = useState(MODELS[0]);
  const [showPicker, setShowPicker] = useState(false);
  const [showTargetPicker, setShowTargetPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);
  const accuracyBounce = useRef(new Animated.Value(0)).current;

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

  const runPrediction = async () => {
    if (!selectedDataset || !targetColumn) {
      Alert.alert('Error', 'Select dataset and target column');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setLoading(true);
    setResult(null);
    setTooltip(null);
    try {
      const data = await getPrediction(selectedDataset.id, model.key, targetColumn);
      setResult(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.spring(accuracyBounce, { toValue: 1, useNativeDriver: true, bounciness: 8 }).start();
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', e?.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const numericColumns = selectedDataset
    ? Object.entries(selectedDataset.column_types || {})
        .filter(([_, t]) => ['int64', 'float64'].includes(t as string))
        .map(([name]) => name)
    : [];

  const topFeatures = result
    ? Object.entries(result.feature_importance)
        .sort((a, b) => (b[1] as number) - (a[1] as number))
        .slice(0, 8)
    : [];
  const maxImp = topFeatures.length > 0 ? (topFeatures[0][1] as number) : 1;

  const isClassification = result?.problem_type === 'classification';
  const accuracyPct = result ? Math.round(result.accuracy * 100) : 0;

  const predVsActual = result?.pred_vs_actual || [];
  const residualDist = result?.residual_distribution || [];
  const trainingHistory = result?.training_history || [];
  const modelComparison = result?.model_comparison || {};

  const maxResidualCount = residualDist.length > 0
    ? Math.max(...residualDist.map((r: any) => isClassification ? (r.correct || 0) + (r.incorrect || 0) : r.count || 0), 1)
    : 1;
  const maxPredVal = predVsActual.length > 0 ? Math.max(...predVsActual.map((p: any) => Math.max(p.predicted, p.actual)), 1) : 1;

  const showTooltipAt = (x: number, y: number, text: string) => {
    Haptics.selectionAsync();
    setTooltip({ x: Math.min(x, SCREEN_WIDTH - 150), y: y - 40, text });
    setTimeout(() => setTooltip(null), 2000);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      {tooltip && (
        <View style={[styles.tooltip, { left: tooltip.x, top: tooltip.y }]}>
          <Text style={styles.tooltipText}>{tooltip.text}</Text>
        </View>
      )}

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Prediction</Text>
        <Text style={styles.headerSub}>10-Fold Cross-Validated ML Training</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AnimatedEntrance>
          <Text style={styles.title}>Configure & Train</Text>

          <Text style={styles.label}>Dataset</Text>
          <View style={styles.chipRow}>
            {datasets.map(ds => (
              <PressableScale key={ds.id} scale={0.95} onPress={() => { Haptics.selectionAsync(); setSelectedDataset(ds); setResult(null); setTargetColumn(''); }}>
                <View style={[styles.chip, selectedDataset?.id === ds.id && styles.chipActive]}>
                  <Text style={[styles.chipText, selectedDataset?.id === ds.id && styles.chipTextActive]}>{ds.name}</Text>
                </View>
              </PressableScale>
            ))}
          </View>

          <Text style={styles.label}>Model</Text>
          <PressableScale onPress={() => { Haptics.selectionAsync(); setShowPicker(!showPicker); }}>
            <View style={styles.selector}>
              <Ionicons name="hardware-chip" size={18} color={C.primary.main} />
              <Text style={styles.selectorText}>{model.label}</Text>
              <Ionicons name={showPicker ? "chevron-up" : "chevron-down"} size={18} color={C.text.tertiary} />
            </View>
          </PressableScale>
          {showPicker && (
            <GlassCard style={{ marginBottom: Sp.md }}>
              {MODELS.map(m => (
                <PressableScale key={m.key} scale={0.98} onPress={() => { Haptics.selectionAsync(); setModel(m); setShowPicker(false); }}>
                  <View style={[styles.option, m.key === model.key && styles.optionActive]}>
                    <Text style={styles.optionText}>{m.label}</Text>
                    {m.key === model.key && <Ionicons name="checkmark-circle" size={18} color={C.primary.main} />}
                  </View>
                </PressableScale>
              ))}
            </GlassCard>
          )}

          {selectedDataset && (
            <>
              <Text style={styles.label}>Target Column</Text>
              <PressableScale onPress={() => { Haptics.selectionAsync(); setShowTargetPicker(!showTargetPicker); }}>
                <View style={styles.selector}>
                  <Ionicons name="location" size={18} color={C.primary.main} />
                  <Text style={styles.selectorText}>{targetColumn || 'Select target...'}</Text>
                  <Ionicons name={showTargetPicker ? "chevron-up" : "chevron-down"} size={18} color={C.text.tertiary} />
                </View>
              </PressableScale>
              {showTargetPicker && (
                <GlassCard style={{ marginBottom: Sp.md }}>
                  {numericColumns.map(col => (
                    <PressableScale key={col} scale={0.98} onPress={() => { Haptics.selectionAsync(); setTargetColumn(col); setShowTargetPicker(false); }}>
                      <View style={[styles.option, col === targetColumn && styles.optionActive]}>
                        <Text style={styles.optionText}>{col}</Text>
                        {col === targetColumn && <Ionicons name="checkmark-circle" size={18} color={C.primary.main} />}
                      </View>
                    </PressableScale>
                  ))}
                </GlassCard>
              )}
            </>
          )}

          <Btn
            title={loading ? 'Training (10-Fold CV)...' : 'Train & Predict'}
            onPress={runPrediction}
            loading={loading}
            disabled={!selectedDataset || !targetColumn}
            fullWidth
            size="lg"
            icon={!loading ? <Ionicons name="play" size={20} color="#fff" /> : undefined}
          />
        </AnimatedEntrance>

        {result && (
          <>
            <AnimatedEntrance delay={100}>
              <Text style={styles.sectionTitle}>{isClassification ? 'Classification Results' : 'Model Metrics'}</Text>
              <View style={styles.metricsRow}>
                <Animated.View style={{ flex: 1, transform: [{ scale: accuracyBounce.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }], opacity: accuracyBounce.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }) }}>
                  <GlassCard style={styles.metricCard}>
                    <Ionicons name="checkmark-circle" size={22} color={accuracyPct > 70 ? C.accent.green : accuracyPct > 40 ? C.accent.yellow : C.accent.red} />
                    <Text style={[styles.metricValue, { color: accuracyPct > 70 ? C.accent.green : accuracyPct > 40 ? C.accent.yellow : C.accent.red }]}>{accuracyPct}%</Text>
                    <Text style={styles.metricLabel}>{isClassification ? 'Accuracy' : 'R2 Score'}</Text>
                  </GlassCard>
                </Animated.View>
                {!isClassification && (
                  <>
                    <GlassCard style={styles.metricCard}>
                      <Ionicons name="analytics" size={22} color={C.primary.main} />
                      <Text style={[styles.metricValue, { color: C.primary.main }]}>{result.rmse.toFixed(2)}</Text>
                      <Text style={styles.metricLabel}>RMSE</Text>
                    </GlassCard>
                    <GlassCard style={styles.metricCard}>
                      <Ionicons name="trending-down" size={22} color={C.secondary.main} />
                      <Text style={[styles.metricValue, { color: C.secondary.main }]}>{result.mae.toFixed(2)}</Text>
                      <Text style={styles.metricLabel}>MAE</Text>
                    </GlassCard>
                  </>
                )}
                {isClassification && (
                  <GlassCard style={styles.metricCard}>
                    <Ionicons name="ribbon" size={22} color={C.secondary.main} />
                    <Text style={[styles.metricValue, { color: C.secondary.main }]}>{result.f1 ? (result.f1 * 100).toFixed(1) : '—'}%</Text>
                    <Text style={styles.metricLabel}>F1 Score</Text>
                  </GlassCard>
                )}
              </View>

              <GlassCard>
                <View style={styles.infoRow}><Text style={styles.infoLabel}>Problem Type</Text><Text style={styles.infoValue}>{isClassification ? 'Classification' : 'Regression'}</Text></View>
                <View style={styles.infoRow}><Text style={styles.infoLabel}>Best Model</Text><Text style={styles.infoValue}>{result.model}</Text></View>
                <View style={styles.infoRow}><Text style={styles.infoLabel}>Train / Test</Text><Text style={styles.infoValue}>{result.train_size} / {result.test_size} rows</Text></View>
                <View style={styles.infoRow}><Text style={styles.infoLabel}>10-Fold CV Mean</Text><Text style={[styles.infoValue, { color: C.accent.green }]}>{(result.cv_10_mean * 100).toFixed(1)}%</Text></View>
                <View style={styles.infoRow}><Text style={styles.infoLabel}>CV Std Dev</Text><Text style={styles.infoValue}>{(result.cv_10_std * 100).toFixed(1)}%</Text></View>
              </GlassCard>
            </AnimatedEntrance>

            <AnimatedEntrance delay={200}>
              <Text style={styles.sectionTitle}>Predicted vs Actual</Text>
              <GlassCard>
                <View style={styles.chartContainer}>
                  {predVsActual.slice(0, 60).map((p: any, i: number) => {
                    const ph = Math.min(100, (p.predicted / maxPredVal) * 100);
                    const ah = Math.min(100, (p.actual / maxPredVal) * 100);
                    return (
                      <PressableScale key={i} scale={0.85} onPress={() => {
                        const x = (i / 60) * SCREEN_WIDTH;
                        showTooltipAt(x, 300, `Pred: ${p.predicted.toFixed(2)} | Actual: ${p.actual.toFixed(2)}`);
                      }}>
                        <View style={styles.chartBar}>
                          <View style={styles.pvaBarInner}>
                            <View style={[styles.pvaPred, { height: `${ph}%` }]} />
                            <View style={[styles.pvaActual, { height: `${ah}%` }]} />
                          </View>
                        </View>
                      </PressableScale>
                    );
                  })}
                </View>
                <View style={styles.legend}>
                  <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: C.primary.main }]} /><Text style={styles.legendText}>Predicted</Text></View>
                  <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: C.text.tertiary }]} /><Text style={styles.legendText}>Actual</Text></View>
                </View>
              </GlassCard>
            </AnimatedEntrance>

            {topFeatures.length > 0 && (
              <AnimatedEntrance delay={300}>
                <Text style={styles.sectionTitle}>Feature Importance</Text>
                <GlassCard>
                  {topFeatures.map(([name, val], i) => (
                    <PressableScale key={i} scale={0.98} onPress={() => showTooltipAt(50, 400, `${name}: ${((val as number) * 100).toFixed(1)}%`)}>
                      <View style={styles.featureRow}>
                        <Text style={styles.featureName} numberOfLines={1}>{name}</Text>
                        <View style={styles.featureBarBg}>
                          <View style={[styles.featureBarFill, { width: `${((val as number) / maxImp) * 100}%`, backgroundColor: i === 0 ? C.primary.main : i === 1 ? C.secondary.main : C.accent.purple }]} />
                        </View>
                        <Text style={styles.featureVal}>{((val as number) * 100).toFixed(1)}%</Text>
                      </View>
                    </PressableScale>
                  ))}
                </GlassCard>
              </AnimatedEntrance>
            )}

            {residualDist.length > 0 && (
              <AnimatedEntrance delay={400}>
                <Text style={styles.sectionTitle}>{isClassification ? 'Classification by Class' : 'Residual Distribution'}</Text>
                <GlassCard>
                  {isClassification ? (
                    <>
                      {residualDist.map((r: any, i: number) => {
                        const total = (r.correct || 0) + (r.incorrect || 0);
                        const correctPct = total > 0 ? (r.correct / total) * 100 : 0;
                        return (
                          <PressableScale key={i} scale={0.98} onPress={() => showTooltipAt(50, 500, `Class ${r.class}: ${r.correct} correct, ${r.incorrect} incorrect`)}>
                            <View style={styles.classRow}>
                              <Text style={styles.className}>{r.class}</Text>
                              <View style={styles.classBarBg}>
                                <View style={[styles.classBarCorrect, { width: `${correctPct}%` }]} />
                                <View style={[styles.classBarIncorrect, { width: `${100 - correctPct}%` }]} />
                              </View>
                              <Text style={styles.classCount}>{r.correct} OK / {r.incorrect} X</Text>
                            </View>
                          </PressableScale>
                        );
                      })}
                      <View style={styles.legend}>
                        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: C.accent.green }]} /><Text style={styles.legendText}>Correct</Text></View>
                        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: C.accent.red }]} /><Text style={styles.legendText}>Incorrect</Text></View>
                      </View>
                    </>
                  ) : (
                    <>
                      <View style={styles.chartContainer}>
                        {residualDist.map((r: any, i: number) => {
                          const h = maxResidualCount > 0 ? (r.count / maxResidualCount) * 100 : 0;
                          return (
                            <PressableScale key={i} scale={0.85} onPress={() => showTooltipAt(50, 500, `Bin ${r.bin_start.toFixed(2)}-${r.bin_end.toFixed(2)}: ${r.count} residuals`)}>
                              <View style={styles.chartBar}>
                                <View style={styles.chartBarInner}>
                                  <View style={[styles.chartResidual, { height: `${h}%` }]} />
                                </View>
                              </View>
                            </PressableScale>
                          );
                        })}
                      </View>
                      <View style={styles.legend}>
                        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: C.accent.purple }]} /><Text style={styles.legendText}>Residuals</Text></View>
                      </View>
                    </>
                  )}
                </GlassCard>
              </AnimatedEntrance>
            )}

            {trainingHistory.length > 0 && (
              <AnimatedEntrance delay={500}>
                <Text style={styles.sectionTitle}>10-Fold Cross-Validation</Text>
                <GlassCard>
                  <View style={styles.chartContainer}>
                    {trainingHistory.map((h: any, i: number) => {
                      const val = Math.max(0, isClassification ? h.accuracy : h.r2);
                      const pct = val * 100;
                      return (
                        <PressableScale key={i} scale={0.85} onPress={() => showTooltipAt(50, 600, `Fold ${h.fold}: ${(val * 100).toFixed(1)}%`)}>
                          <View style={styles.chartBar}>
                            <View style={styles.chartBarInner}>
                              <View style={[styles.chartCV, { height: `${pct}%` }]} />
                            </View>
                            <Text style={styles.foldLabel}>{h.fold}</Text>
                          </View>
                        </PressableScale>
                      );
                    })}
                  </View>
                  <View style={styles.legend}>
                    <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: C.accent.green }]} /><Text style={styles.legendText}>{isClassification ? 'Accuracy' : 'R2'} per fold</Text></View>
                  </View>
                </GlassCard>
              </AnimatedEntrance>
            )}

            {Object.keys(modelComparison).length > 1 && (
              <AnimatedEntrance delay={600}>
                <Text style={styles.sectionTitle}>Model Comparison</Text>
                <GlassCard>
                  {Object.entries(modelComparison).map(([name, m]: [string, any], i) => (
                    <PressableScale key={name} scale={0.98} onPress={() => showTooltipAt(50, 700, `${name}: ${isClassification ? `${(m.accuracy * 100).toFixed(1)}% acc` : `R2: ${(m.r2 * 100).toFixed(1)}%`}`)}>
                      <View style={styles.comparisonRow}>
                        <Text style={[styles.comparisonName, name === result.model && { color: C.accent.green, fontWeight: '700' }]}>{name}</Text>
                        <View style={styles.comparisonScores}>
                          <Text style={styles.comparisonScore}>{isClassification ? `Acc: ${(m.accuracy * 100).toFixed(1)}%` : `R2: ${(m.r2 * 100).toFixed(1)}%`}</Text>
                          {!isClassification && <Text style={styles.comparisonScore}>RMSE: {m.rmse.toFixed(3)}</Text>}
                          {isClassification && m.f1 !== undefined && <Text style={styles.comparisonScore}>F1: {(m.f1 * 100).toFixed(1)}%</Text>}
                        </View>
                        <View style={styles.comparisonBarBg}>
                          <View style={[styles.comparisonBarFill, { width: `${Math.max(0, isClassification ? m.accuracy : m.r2) * 100}%`, backgroundColor: name === result.model ? C.accent.green : C.primary.main }]} />
                        </View>
                      </View>
                    </PressableScale>
                  ))}
                </GlassCard>
              </AnimatedEntrance>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg.primary },
  header: { paddingHorizontal: Sp.screenPad, paddingTop: Sp.lg, paddingBottom: Sp.sm },
  headerTitle: { fontSize: Sp.f.xl, fontWeight: Sp.w.bold, color: C.text.primary },
  headerSub: { fontSize: Sp.f.sm, color: C.accent.green },
  scroll: { paddingBottom: 100, paddingHorizontal: Sp.screenPad },
  title: { fontSize: Sp.f.xxl, fontWeight: Sp.w.bold, color: C.text.primary, marginBottom: Sp.md },
  sectionTitle: { fontSize: Sp.f.lg, fontWeight: Sp.w.bold, color: C.text.primary, marginBottom: Sp.md, marginTop: Sp.lg },
  label: { fontSize: Sp.f.sm, color: C.text.secondary, marginTop: Sp.md, marginBottom: Sp.xs, textTransform: 'uppercase', letterSpacing: 0.5 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Sp.sm },
  chip: { paddingHorizontal: Sp.md, paddingVertical: Sp.sm, backgroundColor: C.bg.card, borderRadius: Sp.r.md, borderWidth: 1, borderColor: C.border.light },
  chipActive: { backgroundColor: C.primary.glow, borderColor: C.primary.main },
  chipText: { color: C.text.secondary },
  chipTextActive: { color: C.primary.main, fontWeight: '600' },
  selector: { backgroundColor: C.bg.card, padding: Sp.md, borderRadius: Sp.r.md, flexDirection: 'row', alignItems: 'center', gap: Sp.sm, marginBottom: Sp.sm, borderWidth: 1, borderColor: C.border.light },
  selectorText: { flex: 1, color: C.text.primary, fontSize: Sp.f.md },
  option: { padding: Sp.md, borderBottomWidth: 1, borderBottomColor: C.border.light, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionActive: { backgroundColor: C.primary.glow },
  optionText: { color: C.text.primary, fontSize: Sp.f.md },

  metricsRow: { flexDirection: 'row', gap: Sp.sm, marginBottom: Sp.sm },
  metricCard: { flex: 1, alignItems: 'center', padding: Sp.sm },
  metricValue: { fontSize: Sp.f.xl, fontWeight: Sp.w.bold, marginTop: 4 },
  metricLabel: { fontSize: Sp.f.xs, color: C.text.tertiary, marginTop: 2 },

  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Sp.xs },
  infoLabel: { fontSize: Sp.f.sm, color: C.text.secondary },
  infoValue: { fontSize: Sp.f.sm, fontWeight: Sp.w.semi, color: C.text.primary },

  chartContainer: { flexDirection: 'row', alignItems: 'flex-end', height: 140, gap: 2, marginBottom: Sp.sm },
  chartBar: { flex: 1, alignItems: 'center' },
  chartBarInner: { flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: 140, width: '100%', gap: 1 },
  chartResidual: { width: '100%', backgroundColor: C.accent.purple, borderRadius: 2, minHeight: 1 },
  chartCV: { width: '100%', backgroundColor: C.accent.green, borderRadius: 2, minHeight: 1 },

  pvaBarInner: { flexDirection: 'row', alignItems: 'flex-end', height: 140, width: '100%', gap: 1, overflow: 'hidden' },
  pvaPred: { flex: 1, backgroundColor: C.primary.main, borderRadius: 2, minHeight: 1 },
  pvaActual: { flex: 1, backgroundColor: C.text.tertiary, borderRadius: 2, opacity: 0.4, minHeight: 1 },
  foldLabel: { fontSize: 8, color: C.text.tertiary, marginTop: 2 },

  legend: { flexDirection: 'row', justifyContent: 'center', gap: Sp.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Sp.xs },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: Sp.f.xs, color: C.text.tertiary },

  featureRow: { flexDirection: 'row', alignItems: 'center', gap: Sp.sm, marginBottom: Sp.sm },
  featureName: { fontSize: Sp.f.xs, color: C.text.secondary, width: 80 },
  featureBarBg: { flex: 1, height: 6, backgroundColor: C.border.light, borderRadius: 3, overflow: 'hidden' },
  featureBarFill: { height: '100%', borderRadius: 3 },
  featureVal: { fontSize: Sp.f.xs, fontWeight: Sp.w.semi, color: C.text.primary, minWidth: 45, textAlign: 'right' },

  comparisonRow: { marginBottom: Sp.sm },
  comparisonName: { fontSize: Sp.f.sm, fontWeight: Sp.w.semi, color: C.text.primary, marginBottom: 4 },
  comparisonScores: { flexDirection: 'row', gap: Sp.md, marginBottom: 4 },
  comparisonScore: { fontSize: Sp.f.xs, color: C.text.secondary },
  comparisonBarBg: { height: 4, backgroundColor: C.border.light, borderRadius: 2, overflow: 'hidden' },
  comparisonBarFill: { height: '100%', borderRadius: 2 },

  classRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Sp.sm },
  className: { fontSize: Sp.f.sm, fontWeight: Sp.w.semi, color: C.text.primary, width: 50 },
  classBarBg: { flex: 1, height: 12, backgroundColor: C.border.light, borderRadius: 6, overflow: 'hidden', flexDirection: 'row' },
  classBarCorrect: { height: '100%', backgroundColor: C.accent.green, borderTopLeftRadius: 6, borderBottomLeftRadius: 6 },
  classBarIncorrect: { height: '100%', backgroundColor: C.accent.red, borderTopRightRadius: 6, borderBottomRightRadius: 6 },
  classCount: { fontSize: Sp.f.xs, color: C.text.tertiary, marginLeft: Sp.sm, minWidth: 70, textAlign: 'right' },

  tooltip: { position: 'absolute', zIndex: 999, backgroundColor: C.bg.card, borderWidth: 1, borderColor: C.border.light, borderRadius: Sp.r.md, paddingHorizontal: Sp.md, paddingVertical: Sp.sm, shadowColor: '#0F172A', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 8 },
  tooltipText: { fontSize: Sp.f.sm, fontWeight: Sp.w.semi, color: C.text.primary },
});

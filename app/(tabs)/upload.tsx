import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { C, Sp } from '@/constants/theme';
import { GlassCard } from '@/components/GlassCard';
import { Badge } from '@/components/Badge';
import { Btn } from '@/components/Btn';
import { PressableScale } from '@/components/PressableScale';
import { AnimatedEntrance } from '@/components/AnimatedEntrance';
import { uploadDataset, getDatasets, deleteDataset, Dataset } from '@/services/api';

export default function UploadScreen() {
  const [file, setFile] = useState<{ name: string; size: string; uri: string; file?: any } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const dropzonePulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadDatasets();
    Animated.loop(
      Animated.sequence([
        Animated.timing(dropzonePulse, { toValue: 1.02, duration: 2000, useNativeDriver: true }),
        Animated.timing(dropzonePulse, { toValue: 1, duration: 2000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const loadDatasets = async () => {
    try {
      const data = await getDatasets();
      setDatasets(data);
    } catch (e) {
      console.warn('Failed to load datasets:', e);
    }
  };

  const handleDelete = async (id: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert('Delete Dataset', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await deleteDataset(id); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); loadDatasets(); } catch { Alert.alert('Error', 'Failed to delete'); }
      }},
    ]);
  };

  const pickFile = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets[0]) {
        const f = result.assets[0];
        const sizeBytes = f.size || 0;
        const sizeStr = sizeBytes > 1048576
          ? `${(sizeBytes / 1048576).toFixed(1)} MB`
          : `${(sizeBytes / 1024).toFixed(1)} KB`;
        setFile({ name: f.name, size: sizeStr, uri: f.uri, file: (f as any).file || null });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {
      Alert.alert('Error', 'Failed to pick file');
    }
  };

  const analyze = async () => {
    if (!file) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setUploading(true);
    setProgress(0);

    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + Math.random() * 10, 90));
    }, 200);

    try {
      await uploadDataset(file.uri, file.name);
      clearInterval(progressInterval);
      setProgress(100);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Dataset uploaded and analyzed!', [{ text: 'OK', onPress: loadDatasets }]);
      setFile(null);
    } catch (e: any) {
      clearInterval(progressInterval);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', e?.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const statusColor = (s: string) => s === 'complete' ? C.accent.green : s === 'processing' ? C.primary.main : C.accent.red;

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Upload Dataset</Text>
        <Text style={styles.headerSub}>Inject data into the neural engine</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AnimatedEntrance>
          <GlassCard>
            <PressableScale onPress={pickFile} scale={0.98}>
              <Animated.View style={[styles.dropZone, { transform: [{ scale: dropzonePulse }] }]}>
                <View style={styles.uploadIcon}>
                  <Ionicons name="cloud-upload-outline" size={56} color={C.primary.main} />
                </View>
                <Text style={styles.dropText}>Drop your files here</Text>
                <Text style={styles.dropSub}>or tap to browse local files</Text>
                <View style={styles.formats}>
                  {['CSV', 'JSON', 'XLSX'].map(f => <Badge key={f} label={f} />)}
                </View>
              </Animated.View>
            </PressableScale>

            {file && (
              <AnimatedEntrance delay={100}>
                <View style={styles.fileInfo}>
                  <View style={styles.fileRow}>
                    <Ionicons name="document-text" size={24} color={C.primary.main} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fileName}>{file.name}</Text>
                      <Text style={styles.fileSize}>{file.size}</Text>
                    </View>
                    <PressableScale onPress={() => { Haptics.selectionAsync(); setFile(null); }} scale={0.8}>
                      <Ionicons name="close-circle" size={22} color={C.text.tertiary} />
                    </PressableScale>
                  </View>
                  {uploading && (
                    <View style={styles.progressRow}>
                      <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${progress}%` }]} />
                      </View>
                      <Text style={styles.progressText}>{Math.round(progress)}%</Text>
                    </View>
                  )}
                </View>
              </AnimatedEntrance>
            )}

            <View style={styles.actionBar}>
              <Text style={styles.actionText}>{file ? `Ready: ${file.name}` : 'No file selected'}</Text>
              <Btn
                title={uploading ? 'Processing...' : 'Analyze'}
                onPress={analyze}
                disabled={!file || uploading}
                loading={uploading}
                icon={!uploading ? <Ionicons name="analytics" size={18} color="#fff" /> : undefined}
              />
            </View>
          </GlassCard>
        </AnimatedEntrance>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Datasets</Text>
          <Badge label={`${datasets.length} LOADED`} variant="info" />
        </View>

        {datasets.length === 0 ? (
          <GlassCard style={{ alignItems: 'center', paddingVertical: Sp.xl }}>
            <Ionicons name="folder-open-outline" size={40} color={C.text.tertiary} />
            <Text style={{ fontSize: Sp.f.md, color: C.text.tertiary, marginTop: Sp.sm }}>No datasets uploaded yet</Text>
          </GlassCard>
        ) : (
          datasets.map((d, i) => (
            <AnimatedEntrance key={d.id} delay={i * 80}>
              <PressableScale onPress={() => Haptics.selectionAsync()}>
                <GlassCard style={{ marginBottom: Sp.sm }}>
                  <View style={styles.uploadRow}>
                    <View style={[styles.dot, { backgroundColor: statusColor(d.status) }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.uploadName}>{d.name}</Text>
                      <Text style={styles.uploadMeta}>{d.rows.toLocaleString()} rows • {d.columns} columns</Text>
                    </View>
                    <Badge label={d.status} variant={d.status === 'complete' ? 'success' : 'info'} />
                    <PressableScale onPress={() => handleDelete(d.id)} scale={0.8}>
                      <View style={{ marginLeft: Sp.sm, padding: 4 }}>
                        <Ionicons name="trash-outline" size={18} color={C.accent.red} />
                      </View>
                    </PressableScale>
                  </View>
                  {d.column_names && (
                    <View style={styles.columnTags}>
                      {d.column_names.slice(0, 5).map((col: string, j: number) => (
                        <Badge key={j} label={col} variant="default" />
                      ))}
                      {d.column_names.length > 5 && <Badge label={`+${d.column_names.length - 5}`} variant="default" />}
                    </View>
                  )}
                </GlassCard>
              </PressableScale>
            </AnimatedEntrance>
          ))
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
  dropZone: { borderWidth: 2, borderColor: 'rgba(59,130,246,0.3)', borderStyle: 'dashed', borderRadius: Sp.r.lg, paddingVertical: Sp.xxl, alignItems: 'center', marginBottom: Sp.md },
  uploadIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: C.primary.glow, alignItems: 'center', justifyContent: 'center', marginBottom: Sp.md },
  dropText: { fontSize: Sp.f.lg, fontWeight: Sp.w.semi, color: C.text.primary, marginBottom: 4 },
  dropSub: { fontSize: Sp.f.md, color: C.text.secondary, marginBottom: Sp.md },
  formats: { flexDirection: 'row', gap: Sp.sm },
  fileInfo: { backgroundColor: C.bg.card, borderRadius: Sp.r.md, padding: Sp.md, marginBottom: Sp.md, borderWidth: 1, borderColor: C.border.light },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: Sp.sm },
  fileName: { fontSize: Sp.f.md, fontWeight: Sp.w.semi, color: C.text.primary },
  fileSize: { fontSize: Sp.f.sm, color: C.text.secondary },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: Sp.sm, marginTop: Sp.md },
  progressBar: { flex: 1, height: 6, backgroundColor: C.border.light, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: C.primary.main, borderRadius: 3 },
  progressText: { fontSize: Sp.f.sm, fontWeight: Sp.w.semi, color: C.primary.main, minWidth: 40 },
  actionBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.border.light, paddingTop: Sp.md },
  actionText: { fontSize: Sp.f.sm, color: C.text.secondary },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Sp.md, marginTop: Sp.lg },
  sectionTitle: { fontSize: Sp.f.lg, fontWeight: Sp.w.bold, color: C.text.primary },
  uploadRow: { flexDirection: 'row', alignItems: 'center', gap: Sp.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  uploadName: { fontSize: Sp.f.md, fontWeight: Sp.w.med, color: C.text.primary },
  uploadMeta: { fontSize: Sp.f.xs, color: C.text.tertiary, marginTop: 2 },
  columnTags: { flexDirection: 'row', flexWrap: 'wrap', gap: Sp.xs, marginTop: Sp.sm },
});

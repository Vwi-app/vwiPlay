// components/DocumentUploadSection.tsx
import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, Image, StyleSheet,
  ActivityIndicator, Modal,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import ImageViewer from 'react-native-image-zoom-viewer';
import { hScale, wScale } from '../../../../utils/styles/dimensions';
import { colors } from '../../../../utils/styles/theme';
import { useFormCtx } from './FormContext';

// ─── Config ──────────────────────────────────────────────────────
const DOCS = [
  { key: 'aadhaar',        label: 'Aadhaar Card',   icon: 'card-account-details' },
  { key: 'pan',            label: 'PAN Card',        icon: 'card-bulleted' },
  { key: 'drivingLicense', label: 'Driving License', icon: 'car-key' },
  { key: 'other',          label: 'Other Document',  icon: 'file-document' },
] as const;

type DocKey = typeof DOCS[number]['key'];

// ─── Component ───────────────────────────────────────────────────
const DocumentUploadSection = () => {
  const { formData, updateStep } = useFormCtx();          // ✅ context se directly
  const documents = formData.documents;

  const [loading,   setLoading]   = useState<DocKey | null>(null);
  const [viewerUri, setViewerUri] = useState<string | null>(null);

  // ── helpers ──────────────────────────────────────────────────
  const update = (key: DocKey, patch: Partial<typeof documents[DocKey]>) => {
    updateStep('documents', {
      ...documents,
      [key]: { ...documents[key], ...patch },
    });
  };

  const setPresent = (key: DocKey, present: boolean) => {
    update(key, { present, uri: present ? documents[key].uri : null });
  };

  const pickImage = (key: DocKey) => {
    setLoading(key);
    launchImageLibrary({ mediaType: 'photo', quality: 0.8 }, (res) => {
      setLoading(null);
      if (res.didCancel || res.errorCode) return;
      const uri = res.assets?.[0]?.uri;
      if (uri) update(key, { uri });
    });
  };

  const removeImage = (key: DocKey) => update(key, { uri: null });

  // ── render ───────────────────────────────────────────────────
  return (
    <View style={s.wrapper}>

      {/* ── Full-screen zoom viewer ── */}
      <Modal visible={!!viewerUri} transparent onRequestClose={() => setViewerUri(null)}>
        <ImageViewer
          imageUrls={viewerUri ? [{ url: viewerUri }] : []}
          enableSwipeDown
          onSwipeDown={() => setViewerUri(null)}
          onCancel={() => setViewerUri(null)}
          saveToLocalByLongPress={false}
          renderHeader={() => (
            <TouchableOpacity style={s.viewerClose} onPress={() => setViewerUri(null)}>
              <MaterialCommunityIcons name="close" size={wScale(22)} color={colors.white} />
            </TouchableOpacity>
          )}
        />
      </Modal>

      {DOCS.map(doc => {
        const entry  = documents[doc.key];
        const hasImg = !!entry.uri;
        const isYes  = entry.present === true;
        const isNo   = entry.present === false;

        return (
          <View key={doc.key} style={s.card}>

            {/* Header */}
            <View style={s.cardHeader}>
              <View style={s.iconWrap}>
                <MaterialCommunityIcons name={doc.icon} size={wScale(18)} color={colors.primary} />
              </View>
              <Text style={s.docLabel}>{doc.label}</Text>
            </View>

            {/* Yes / No */}
            <View style={s.toggleRow}>
              <TouchableOpacity
                style={[s.toggleBtn, isYes && s.toggleYes]}
                onPress={() => setPresent(doc.key, true)}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="check-circle-outline" size={wScale(14)} color={isYes ? colors.white : colors.grey} />
                <Text style={[s.toggleText, isYes && s.toggleTextActive]}>Yes</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.toggleBtn, isNo && s.toggleNo]}
                onPress={() => setPresent(doc.key, false)}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="close-circle-outline" size={wScale(14)} color={isNo ? colors.white : colors.grey} />
                <Text style={[s.toggleText, isNo && s.toggleTextActive]}>No</Text>
              </TouchableOpacity>
            </View>

            {/* Upload — sirf Yes pe */}
            {isYes && (
              <View style={s.uploadArea}>
                {hasImg ? (
                  <View style={s.previewWrap}>

                    {/* Tap → zoom */}
                    <TouchableOpacity activeOpacity={0.9} onPress={() => setViewerUri(entry.uri!)}>
                      <Image source={{ uri: entry.uri! }} style={s.preview} resizeMode="cover" />
                      <View style={s.zoomHint}>
                        <MaterialCommunityIcons name="magnify-plus-outline" size={wScale(12)} color={colors.white} />
                        <Text style={s.zoomHintText}>Tap to zoom</Text>
                      </View>
                    </TouchableOpacity>

                    <View style={s.previewActions}>
                      <TouchableOpacity style={s.reuploadBtn} onPress={() => pickImage(doc.key)} activeOpacity={0.8}>
                        <MaterialCommunityIcons name="image-edit" size={wScale(14)} color={colors.primary} />
                        <Text style={s.reuploadText}>Change</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={s.removeBtn} onPress={() => removeImage(doc.key)} activeOpacity={0.8}>
                        <MaterialCommunityIcons name="trash-can-outline" size={wScale(14)} color={colors.red} />
                        <Text style={s.removeText}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={s.uploadBtn}
                    onPress={() => pickImage(doc.key)}
                    activeOpacity={0.8}
                    disabled={loading === doc.key}
                  >
                    {loading === doc.key
                      ? <ActivityIndicator size="small" color={colors.primary} />
                      : <>
                          <MaterialCommunityIcons name="cloud-upload-outline" size={wScale(28)} color={colors.primary} />
                          <Text style={s.uploadText}>Tap to upload</Text>
                          <Text style={s.uploadSub}>JPG, PNG supported</Text>
                        </>
                    }
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
};

export default DocumentUploadSection;

// ─── Styles ──────────────────────────────────────────────────────
const s = StyleSheet.create({
  wrapper:          { marginBottom: hScale(12) },

  viewerClose:      { position: 'absolute', top: hScale(48), right: wScale(16), zIndex: 99, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: wScale(20), padding: wScale(6) },

  card:             { backgroundColor: colors.white, borderRadius: wScale(14), marginBottom: hScale(12), padding: wScale(14), elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  cardHeader:       { flexDirection: 'row', alignItems: 'center', marginBottom: hScale(10) },
  iconWrap:         { width: wScale(34), height: wScale(34), borderRadius: wScale(10), backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center', marginRight: wScale(10) },
  docLabel:         { fontSize: wScale(14), fontWeight: '600', color: colors.dark },

  toggleRow:        { flexDirection: 'row', gap: wScale(10) },
  toggleBtn:        { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: wScale(6), paddingVertical: hScale(8), borderRadius: wScale(8), borderWidth: 1.5, borderColor: colors.white_04, backgroundColor: colors.light_blue },
  toggleYes:        { backgroundColor: colors.primary, borderColor: colors.primary },
  toggleNo:         { backgroundColor: colors.red,     borderColor: colors.red },
  toggleText:       { fontSize: wScale(13), fontWeight: '600', color: colors.grey },
  toggleTextActive: { color: colors.white },

  uploadArea:       { marginTop: hScale(12) },
  uploadBtn:        { borderWidth: 1.5, borderColor: colors.primary + '55', borderStyle: 'dashed', borderRadius: wScale(12), paddingVertical: hScale(20), alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary + '08', gap: hScale(4) },
  uploadText:       { fontSize: wScale(13), fontWeight: '600', color: colors.primary, marginTop: hScale(4) },
  uploadSub:        { fontSize: wScale(11), color: colors.grey },

  previewWrap:      { borderRadius: wScale(12), overflow: 'hidden' },
  preview:          { width: '100%', height: hScale(160), borderRadius: wScale(12) },
  zoomHint:         { position: 'absolute', bottom: hScale(8), right: wScale(8), flexDirection: 'row', alignItems: 'center', gap: wScale(4), backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: wScale(20), paddingHorizontal: wScale(8), paddingVertical: hScale(3) },
  zoomHintText:     { fontSize: wScale(10), color: colors.white, fontWeight: '600' },
  previewActions:   { flexDirection: 'row', gap: wScale(10), marginTop: hScale(8) },
  reuploadBtn:      { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: wScale(6), paddingVertical: hScale(8), borderRadius: wScale(8), borderWidth: 1.5, borderColor: colors.primary },
  reuploadText:     { fontSize: wScale(12), fontWeight: '600', color: colors.primary },
  removeBtn:        { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: wScale(6), paddingVertical: hScale(8), borderRadius: wScale(8), borderWidth: 1.5, borderColor: colors.red },
  removeText:       { fontSize: wScale(12), fontWeight: '600', color: colors.red },
});
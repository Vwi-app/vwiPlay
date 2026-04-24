// screens/SecurityChequeScreen.tsx

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  Modal,
  Pressable,
} from 'react-native';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import RNFS from 'react-native-fs';

import {
  AppInput,
  SectionCard,
  NavRow,
  getStepColor,
} from '../../components/FormUI';
import { colors }         from '../../../../utils/styles/theme';
import useAxiosHook       from '../../../../utils/network/AxiosClient';
import { APP_URLS }       from '../../../../utils/network/urls';
import { toast }          from './AadhaarPanVerification/types';
import { hScale, wScale } from '../../../../utils/styles/dimensions';

const STEP = 11;

// ─── Validation ───────────────────────────────────────────
const SecurityChequeSchema = Yup.object({
  chequeNumber:     Yup.string().required('Cheque number required'),
  bankName:         Yup.string().required('Bank name required'),
  chequeHolderName: Yup.string().required('Cheque holder name required'),
});

// ─── Base64 Helpers ───────────────────────────────────────
interface DocFile { base64: string; uri: string; name: string; }
const emptyDoc = (): DocFile => ({ base64: '', uri: '', name: '' });

const localToBase64 = (uri: string): Promise<string> => RNFS.readFile(uri, 'base64');

const urlToBase64 = async (url: string): Promise<string> => {
  const destPath = `${RNFS.CachesDirectoryPath}/${Date.now()}.jpg`;
  await RNFS.downloadFile({ fromUrl: url, toFile: destPath }).promise;
  const b64 = await RNFS.readFile(destPath, 'base64');
  await RNFS.unlink(destPath).catch(() => {});
  return b64;
};

const getBase64 = (doc: DocFile): Promise<string> => {
  if (!doc.uri)   return Promise.resolve('');
  if (doc.base64) return Promise.resolve(doc.base64);
  if (doc.uri.startsWith('http')) return urlToBase64(doc.uri);
  return localToBase64(doc.uri);
};

// ─── Source Picker Modal ──────────────────────────────────
const SourcePickerModal = ({
  visible, color, onCamera, onGallery, onClose,
}: { visible: boolean; color: string; onCamera: () => void; onGallery: () => void; onClose: () => void }) => (
  <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
    <Pressable style={sp.overlay} onPress={onClose}>
      <View style={sp.sheet}>
        <Text style={sp.title}>Select Source</Text>
        <TouchableOpacity style={[sp.option, { borderColor: color + '40' }]} onPress={onCamera} activeOpacity={0.8}>
          <View style={[sp.iconWrap, { backgroundColor: color + '15' }]}>
            <MaterialCommunityIcons name="camera-outline" size={wScale(24)} color={color} />
          </View>
          <View style={sp.optionText}>
            <Text style={sp.optionTitle}>Camera</Text>
            <Text style={sp.optionSub}>Take a new photo</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={wScale(18)} color="#9CA3AF" />
        </TouchableOpacity>
        <TouchableOpacity style={[sp.option, { borderColor: color + '40' }]} onPress={onGallery} activeOpacity={0.8}>
          <View style={[sp.iconWrap, { backgroundColor: color + '15' }]}>
            <MaterialCommunityIcons name="image-outline" size={wScale(24)} color={color} />
          </View>
          <View style={sp.optionText}>
            <Text style={sp.optionTitle}>Gallery</Text>
            <Text style={sp.optionSub}>Choose from library</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={wScale(18)} color="#9CA3AF" />
        </TouchableOpacity>
        <TouchableOpacity style={sp.cancelBtn} onPress={onClose} activeOpacity={0.7}>
          <Text style={sp.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </Pressable>
  </Modal>
);
const sp = StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet:       { backgroundColor: '#fff', borderTopLeftRadius: wScale(20), borderTopRightRadius: wScale(20), padding: wScale(20), paddingBottom: hScale(32) },
  title:       { fontSize: wScale(16), fontWeight: '700', color: '#1F2937', marginBottom: hScale(16), textAlign: 'center' },
  option:      { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: wScale(12), padding: wScale(14), marginBottom: hScale(10), gap: wScale(12) },
  iconWrap:    { width: wScale(44), height: wScale(44), borderRadius: wScale(10), justifyContent: 'center', alignItems: 'center' },
  optionText:  { flex: 1 },
  optionTitle: { fontSize: wScale(14), fontWeight: '600', color: '#1F2937' },
  optionSub:   { fontSize: wScale(12), color: '#6B7280', marginTop: 2 },
  cancelBtn:   { marginTop: hScale(4), paddingVertical: hScale(14), alignItems: 'center' },
  cancelText:  { fontSize: wScale(14), color: '#EF4444', fontWeight: '600' },
});

// ─── Image Preview Modal ──────────────────────────────────
const ImagePreviewModal = ({
  uri, visible, onClose, onRetake,
}: { uri: string; visible: boolean; onClose: () => void; onRetake: () => void }) => (
  <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
    <View style={ip.container}>
      <Image source={{ uri }} style={ip.img} resizeMode="contain" />
      <View style={ip.actions}>
        <TouchableOpacity style={ip.retakeBtn} onPress={onRetake} activeOpacity={0.8}>
          <MaterialCommunityIcons name="refresh" size={wScale(18)} color="#fff" />
          <Text style={ip.retakeText}>Retake</Text>
        </TouchableOpacity>
        <TouchableOpacity style={ip.doneBtn} onPress={onClose} activeOpacity={0.8}>
          <MaterialCommunityIcons name="check" size={wScale(18)} color="#fff" />
          <Text style={ip.doneText}>Use this</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);
const ip = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  img:       { flex: 1 },
  actions:   { flexDirection: 'row', padding: wScale(16), gap: wScale(12), backgroundColor: '#000' },
  retakeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: wScale(6), backgroundColor: '#374151', borderRadius: wScale(10), paddingVertical: hScale(14) },
  retakeText:{ color: '#fff', fontWeight: '600', fontSize: wScale(14) },
  doneBtn:   { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: wScale(6), backgroundColor: '#16A34A', borderRadius: wScale(10), paddingVertical: hScale(14) },
  doneText:  { color: '#fff', fontWeight: '600', fontSize: wScale(14) },
});

// ─── Cheque Upload ────────────────────────────────────────
const ChequeUpload = ({
  doc, color, onPick, onRemove,
}: { doc: DocFile; color: string; onPick: (d: DocFile) => void; onRemove: () => void }) => {
  const [loading,      setLoading]      = useState(false);
  const [showPicker,   setShowPicker]   = useState(false);
  const [previewUri,   setPreviewUri]   = useState('');
  const [showPreview,  setShowPreview]  = useState(false);
  const [pendingAsset, setPendingAsset] = useState<{ uri: string; name: string } | null>(null);

  const handleAsset = (uri: string, fileName: string) => {
    setPendingAsset({ uri, name: fileName });
    setPreviewUri(uri);
    setShowPreview(true);
  };

  const fromCamera = () => {
    setShowPicker(false);
    launchCamera({ mediaType: 'photo', quality: 0.8, saveToPhotos: false }, (res) => {
      if (res.didCancel || !res.assets?.[0]) return;
      const asset = res.assets[0];
      handleAsset(asset.uri!, asset.fileName ?? 'cheque.jpg');
    });
  };

  const fromGallery = () => {
    setShowPicker(false);
    launchImageLibrary({ mediaType: 'photo', quality: 0.8 }, (res) => {
      if (res.didCancel || !res.assets?.[0]) return;
      const asset = res.assets[0];
      handleAsset(asset.uri!, asset.fileName ?? 'cheque.jpg');
    });
  };

  const confirmImage = async () => {
    if (!pendingAsset) return;
    setShowPreview(false);
    setLoading(true);
    try {
      const base64 = await localToBase64(pendingAsset.uri);
      onPick({ base64, uri: pendingAsset.uri, name: pendingAsset.name });
    } catch { toast('Could not read image'); }
    finally { setLoading(false); setPendingAsset(null); }
  };

  const retake = () => {
    setShowPreview(false);
    setPendingAsset(null);
    setShowPicker(true);
  };

  return (
    <View style={cu.wrapper}>
      <View style={cu.labelRow}>
        <MaterialCommunityIcons name="checkbook" size={wScale(15)} color={color} />
        <Text style={cu.label}>Cheque Copy</Text>
        <Text style={cu.req}>*</Text>
      </View>

      {doc.uri ? (
        <TouchableOpacity
          style={cu.preview}
          onPress={() => { setPreviewUri(doc.uri); setShowPreview(true); }}
          activeOpacity={0.9}
        >
          <Image source={{ uri: doc.uri }} style={cu.thumb} resizeMode="cover" />
          <View style={cu.previewInfo}>
            <Text style={cu.fileName} numberOfLines={1}>{doc.name}</Text>
            <Text style={cu.uploaded}>Uploaded ✓  (tap to preview)</Text>
          </View>
          <TouchableOpacity onPress={(e) => { e.stopPropagation(); onRemove(); }} style={cu.removeBtn} activeOpacity={0.7}>
            <MaterialCommunityIcons name="close-circle" size={wScale(20)} color="#EF4444" />
          </TouchableOpacity>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={[cu.pickBtn, { borderColor: color + '66' }]}
          onPress={() => setShowPicker(true)}
          activeOpacity={0.8}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator size="small" color={color} />
            : <>
                <MaterialCommunityIcons name="upload-outline" size={wScale(20)} color={color} />
                <Text style={[cu.pickText, { color }]}>Tap to upload cheque</Text>
              </>
          }
        </TouchableOpacity>
      )}

      <SourcePickerModal visible={showPicker} color={color} onCamera={fromCamera} onGallery={fromGallery} onClose={() => setShowPicker(false)} />
      {!!previewUri && (
        <ImagePreviewModal
          uri={previewUri}
          visible={showPreview}
          onClose={doc.uri ? () => setShowPreview(false) : confirmImage}
          onRetake={doc.uri ? () => { setShowPreview(false); setShowPicker(true); } : retake}
        />
      )}
    </View>
  );
};
const cu = StyleSheet.create({
  wrapper:     { marginBottom: hScale(14) },
  labelRow:    { flexDirection: 'row', alignItems: 'center', gap: wScale(6), marginBottom: hScale(6) },
  label:       { fontSize: wScale(13), color: '#374151', fontWeight: '500', flex: 1 },
  req:         { fontSize: wScale(13), color: '#EF4444', fontWeight: '700' },
  pickBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: wScale(8), borderWidth: 1.5, borderStyle: 'dashed', borderRadius: wScale(10), paddingVertical: hScale(14), backgroundColor: '#F9FAFB' },
  pickText:    { fontSize: wScale(13), fontWeight: '600' },
  preview:     { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDF4', borderRadius: wScale(10), padding: wScale(10), borderWidth: 1, borderColor: '#BBF7D0' },
  thumb:       { width: wScale(48), height: wScale(48), borderRadius: wScale(8), backgroundColor: '#E5E7EB' },
  previewInfo: { flex: 1, marginLeft: wScale(10) },
  fileName:    { fontSize: wScale(12), color: '#374151', fontWeight: '500' },
  uploaded:    { fontSize: wScale(11), color: '#16A34A', marginTop: 2 },
  removeBtn:   { padding: wScale(4) },
});

// ─── Bullet ───────────────────────────────────────────────
const Bullet = ({ text, color }: { text: string; color: string }) => (
  <View style={bl.row}>
    <View style={[bl.dot, { backgroundColor: color }]} />
    <Text style={bl.text}>{text}</Text>
  </View>
);
const bl = StyleSheet.create({
  row:  { flexDirection: 'row', alignItems: 'flex-start', marginBottom: hScale(10) },
  dot:  { width: wScale(6), height: wScale(6), borderRadius: wScale(3), marginTop: hScale(7), marginRight: wScale(10), flexShrink: 0 },
  text: { flex: 1, fontSize: wScale(13), color: '#475569', lineHeight: hScale(20) },
});

// ─── Main Screen ──────────────────────────────────────────
const SecurityChequeScreen =  ({ onNext }: { onNext: () => void }) => {
    console.log('🔍 onNext received:', typeof onNext); // ← ye add karo

  const { post }   = useAxiosHook();
  const stepColor  = getStepColor(STEP);

  const [chequeDoc,     setChequeDoc]     = useState(emptyDoc());
  const [applicantName, setApplicantName] = useState('');

  const formik = useFormik({
    initialValues: {
      chequeNumber:     '',
      bankName:         '',
      chequeHolderName: '',
    },
    validationSchema: SecurityChequeSchema, // ✅ restored
    validateOnBlur:   true,
    validateOnChange: false,

    onSubmit: async (values) => {
      // ✅ cheque check pehle, onNext() sirf success pe
      

      if (!chequeDoc.uri) {
        toast('Please upload security cheque copy');
        return;
      }
      try {
        const checkCopyBase64 = await getBase64(chequeDoc);

        const payload = {
          CheckCopy:        checkCopyBase64,
          Chequenumber:     values.chequeNumber,
          BankName:         values.bankName,
          ChequeHolderName: values.chequeHolderName,
        };

        console.log('📤 InsertForm9 URL:', APP_URLS.InsertForm9Update);
        console.log('📦 InsertForm9 REQUEST:', JSON.stringify({ ...payload, CheckCopy: '[base64]' }, null, 2));

        const res = await post({ url: APP_URLS.InsertForm9Update, data: payload });
        console.log('📥 InsertForm9 RESPONSE:', JSON.stringify(res, null, 2));

        if (res?.StatusCode === 200) {
          toast('Security cheque saved!222');
        onNext(); 
        } else {
          toast(res?.message || 'Submit failed. Try again.');
        }
      } catch (err) {
        console.log('❌ InsertForm9 ERROR:', err);
        toast('Something went wrong. Try again.');
      }
    },
  });

  const { values, errors, touched, handleSubmit, setFieldValue, setFieldTouched } = formik;

  // ─── Prefill from ShowForm9 ──────────────────────────────
  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log('📡 ShowForm9 URL:', APP_URLS.ShowForm9);
        const res = await post({ url: APP_URLS.ShowForm9 });
        console.log('✅ ShowForm9 RESPONSE:', JSON.stringify(res, null, 2));

        if (res?.StatusCode === 200) {
          const c = res.Content;
          if (c?.ApplicantName) setApplicantName(c.ApplicantName);

          formik.setValues({
            chequeNumber:     c?.Chequenumber     ?? '',
            bankName:         c?.BankName         ?? '',
            chequeHolderName: c?.ChequeHolderName ?? '',
          }, false);

          if (c?.CheckCopy) {
            setChequeDoc({ uri: c.CheckCopy, base64: '', name: 'Security Cheque' });
          }
        }
      } catch (e) {
        console.log('❌ ShowForm9 ERROR:', e);
      }
    };
    fetchData();
  }, []);

  const f = (name: keyof typeof values) => ({
    value:        values[name],
    error:        errors[name] as string | undefined,
    touched:      !!touched[name],
    onBlur:       () => setFieldTouched(name, true),
    onChangeText: (t: string) => setFieldValue(name, t),
  });

  const onPressNext = async () => {
      console.log('🔘 onPressNext called, onNext:', typeof onNext);

    const errs = await formik.validateForm();
    if (Object.keys(errs).length > 0) {
      toast(Object.values(errs)[0] as string);
      return;
    }
    handleSubmit();
  };

  return (
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ── Declaration Text ── */}
        <SectionCard title="Advance Funding Declaration" icon="file-sign" iconColor={stepColor}>
          <Text style={s.declIntro}>
            I,{' '}
            <Text style={[s.declName, { color: stepColor }]}>
              {applicantName || '_______________________________'}
            </Text>
            {' '}(Applicant Name), acknowledge that for my service engagement as a Cash Executive for the Company, I may be required to maintain advance funding in the Company designated wallet through UPI, NEFT, RTGS, IMPS, or Cash Deposit to perform cash pickups. I hereby agree and undertake the following:
          </Text>

          <Bullet
            color={stepColor}
            text="UPI Chargeback & Recovery: I take full responsibility for all transactions initiated by me including any 'Chargeback' or 'Reversals' or 'Disputes' on UPI transactions initiated by me."
          />
          <Bullet
            color={stepColor}
            text="I authorise the Company to recover any amounts due from me including chargebacks or losses attributable to me from my wallet balance and/or any amounts payable to me by the Company and/or the Security Cheque provided by me."
          />
          <Bullet
            color={stepColor}
            text="Cash Deposit & Errors: I acknowledge that any human error, such as using the same deposit slip for multiple wallet top-ups or misleading deposit details or documents or uploading incorrect/fraudulent slips or documents, will be treated as a material breach of conduct and may lead to termination of my engagement and appropriate legal action."
          />
          <Bullet
            color={stepColor}
            text="Security Cheque Details: As a security against financial obligations (including chargebacks, mismanaged funds etc.) arising from my engagement as a Cash Executive, I am submitting a Security Cheque with the following details."
          />
        </SectionCard>

        {/* ── Cheque Details ── */}
        <SectionCard title="Security Cheque Details" icon="checkbook" iconColor={stepColor}>
          <AppInput
            label="Cheque No."
            placeholder="Enter cheque number"
            keyboardType="numeric"
            {...f('chequeNumber')}
          />
          <AppInput
            label="Bank Name"
            placeholder="Enter bank name"
            {...f('bankName')}
          />
          <AppInput
            label="Cheque Holder Name"
            placeholder="Enter cheque holder name"
            {...f('chequeHolderName')}
          />
          <ChequeUpload
            doc={chequeDoc}
            color={stepColor}
            onPick={setChequeDoc}
            onRemove={() => setChequeDoc(emptyDoc())}
          />
        </SectionCard>

        {/* ── Authorisation Note ── */}
        <View style={s.authBox}>
          <MaterialCommunityIcons name="shield-check-outline" size={wScale(16)} color="#1D4ED8" />
          <Text style={s.authText}>
            I authorise the Company to present this cheque for recovery of dues payable by me, arising from any financial liability or fraud caused by me during my engagement as Cash Executive.
          </Text>
        </View>

        <NavRow onNext={onPressNext} stepColor={stepColor} />
      </ScrollView>
    </View>
  );
};

export default SecurityChequeScreen;

const s = StyleSheet.create({
  screen:    { flex: 1, backgroundColor: colors.light_blue },
  scroll:    { padding: 16, paddingBottom: 40 },
  declIntro: { fontSize: wScale(13), color: '#475569', lineHeight: hScale(21), marginBottom: hScale(14) },
  declName:  { fontWeight: '700' },
  authBox:   { flexDirection: 'row', backgroundColor: '#EFF6FF', borderRadius: wScale(12), padding: wScale(14), marginBottom: hScale(16), borderWidth: 1, borderColor: '#BFDBFE', gap: wScale(10), alignItems: 'flex-start' },
  authText:  { flex: 1, fontSize: wScale(13), color: '#1E40AF', lineHeight: hScale(20) },
});
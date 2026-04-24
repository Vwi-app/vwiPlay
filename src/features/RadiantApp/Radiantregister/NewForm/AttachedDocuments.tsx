// screens/AttachedDocuments.tsx

import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Text,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import RNFS from 'react-native-fs';

import {
  StepBanner,
  AppInput,
  SectionCard,
  NavRow,
  getStepColor,
} from '../../components/FormUI';
import { colors } from '../../../../utils/styles/theme';
import { useFormCtx } from './FormContext';
import useAxiosHook from '../../../../utils/network/AxiosClient';
import { APP_URLS } from '../../../../utils/network/urls';
import { toast } from './AadhaarPanVerification/types';
import { hScale, wScale } from '../../../../utils/styles/dimensions';
import { check, PERMISSIONS, request, RESULTS } from 'react-native-permissions';
import ImagePreviewModal from '../ImagePreviewModal';


const STEP = 5;

interface DocField {
  base64: string;
  uri: string;
  name: string;
}

const emptyDoc = (): DocField => ({ base64: '', uri: '', name: '' });

interface FormValues {
  creditCardScore: string;
  policeVerification: string;
}

// ─── Validation ───────────────────────────────────────────
const AttachedDocSchema = Yup.object({
  // creditCardScore: Yup.string().required('Credit card score required'),
  // policeVerification: Yup.string().oneOf(['Yes', 'No'], 'Please select').required('Please select'),
});

// ─── Helpers ──────────────────────────────────────────────
const toBase64 = async (uri: string): Promise<string> => {
  const base64 = await RNFS.readFile(uri, 'base64');
  return base64;
};

// ─── Doc Upload Card ──────────────────────────────────────
interface DocCardProps {
  label: string;
  icon: string;
  doc: DocField;
  required?: boolean;
  onPick: (doc: DocField) => void;
  onRemove: () => void;
  color: string;
}

const DocCard = ({ label, icon, doc, required, onPick, onRemove, color }: DocCardProps) => {
  const [loading, setLoading] = useState(false);
  // ── Preview modal state ──────────────────────────────────
  const [previewVisible, setPreviewVisible] = useState(false);

  const checkCameraPermission = async () => {
    const permission =
      Platform.OS === 'android'
        ? PERMISSIONS.ANDROID.CAMERA
        : PERMISSIONS.IOS.CAMERA;

    const result = await check(permission);

    if (result === RESULTS.GRANTED) return true;

    if (result === RESULTS.DENIED) {
      const req = await request(permission);
      return req === RESULTS.GRANTED;
    }

    if (result === RESULTS.BLOCKED) {
      Alert.alert(
        'Permission Required',
        'Camera permission is blocked. Please enable it from settings.',
      );
      return false;
    }

    return false;
  };

  // ── After image picked → show preview ───────────────────
  const handleImage = async (res: any) => {
    if (res.didCancel || !res.assets?.[0]) return;

    const asset = res.assets[0];
    setLoading(true);

    try {
      const base64 = await toBase64(asset.uri);
      console.log(base64.length, 'BASE64 LENGTH');

      onPick({
        base64,
        uri: asset.uri,
        name: asset.fileName ?? 'doc',
      });

      // ✅ Image pick hone ke baad modal open karo
      setPreviewVisible(true);
    } catch {
      toast('Could not read image');
    } finally {
      setLoading(false);
    }
  };

  const pickFromCamera = async () => {
    const hasPermission = await checkCameraPermission();
    if (!hasPermission) {
      console.log('❌ Camera permission denied');
      return;
    }
    launchCamera(
      { mediaType: 'photo', quality: 0.5, includeBase64: false, saveToPhotos: true },
      handleImage,
    );
  };

  const pickFromGallery = () => {
    launchImageLibrary(
      { mediaType: 'photo', quality: 0.5, includeBase64: false },
      handleImage,
    );
  };

  const pick = () => {
    Alert.alert('Select Image', 'Choose option', [
      { text: 'Camera', onPress: pickFromCamera },
      { text: 'Gallery', onPress: pickFromGallery },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  // ── Re-upload: close modal → remove old → re-open picker ─
  const handleReUpload = () => {
    setPreviewVisible(false);
    onRemove();
    // Small delay so modal close animation completes before Alert opens
    setTimeout(() => pick(), 350);
  };

  const hasDoc = !!doc.uri;

  return (
    <View style={dc.wrapper}>
      {/* Label row */}
      <View style={dc.labelRow}>
        <MaterialCommunityIcons name={icon} size={wScale(16)} color={color} />
        <Text style={dc.label}>{label}</Text>
        {required && <Text style={dc.req}>*</Text>}
      </View>

      {hasDoc ? (
        // ✅ Thumbnail tap karne par bhi preview modal open hoga
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setPreviewVisible(true)}
          style={dc.preview}
        >
          <Image source={{ uri: doc.uri }} style={dc.thumb} resizeMode="cover" />
          <View style={dc.previewInfo}>
            <Text style={dc.fileName} numberOfLines={1}>{doc.name}</Text>
            <Text style={dc.uploaded}>Uploaded ✓ (tap to preview)</Text>
          </View>
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation(); // outer press se isolate
              onRemove();
            }}
            style={dc.removeBtn}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="close-circle" size={wScale(20)} color="#EF4444" />
          </TouchableOpacity>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={[dc.pickBtn, { borderColor: color + '66' }]}
          onPress={pick}
          activeOpacity={0.8}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color={color} />
          ) : (
            <>
              <MaterialCommunityIcons name="upload-outline" size={wScale(20)} color={color} />
              <Text style={[dc.pickText, { color }]}>Tap to upload</Text>
            </>
          )}
        </TouchableOpacity>
      )}

      {/* ✅ Image Preview Modal */}
      <ImagePreviewModal
        visible={previewVisible}
        imageUri={doc.uri}
        reUploadBtn={true}
        // ✓ (Success icon) → sirf modal band karo, image rakhho
        onClose={() => setPreviewVisible(false)}
        // ✕ (Close icon) → modal band karo, image rakhho
        saveClose={() => setPreviewVisible(false)}
        // Re-upload → modal band karo, image remove karo, picker kholo
        reUpload={handleReUpload}
      />
    </View>
  );
};

const dc = StyleSheet.create({
  wrapper: { marginBottom: hScale(14) },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: wScale(6), marginBottom: hScale(6) },
  label: { fontSize: wScale(13), color: '#374151', fontWeight: '500', flex: 1 },
  req: { fontSize: wScale(13), color: '#EF4444', fontWeight: '700' },
  pickBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: wScale(8), borderWidth: 1.5, borderStyle: 'dashed', borderRadius: wScale(10), paddingVertical: hScale(14), backgroundColor: '#F9FAFB' },
  pickText: { fontSize: wScale(13), fontWeight: '600' },
  preview: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDF4', borderRadius: wScale(10), padding: wScale(10), borderWidth: 1, borderColor: '#BBF7D0' },
  thumb: { width: wScale(48), height: wScale(48), borderRadius: wScale(8), backgroundColor: '#E5E7EB' },
  previewInfo: { flex: 1, marginLeft: wScale(10) },
  fileName: { fontSize: wScale(12), color: '#374151', fontWeight: '500' },
  uploaded: { fontSize: wScale(11), color: '#16A34A', marginTop: 2 },
  removeBtn: { padding: wScale(4) },
});

// ─── Main Screen ──────────────────────────────────────────
const AttachedDocuments = ({ onNext }: { onNext: () => void }) => {
  const { post } = useAxiosHook();
  const { formData, updateStep, nextStep } = useFormCtx();
  const stepColor = getStepColor(STEP);

  // Doc states
  const [panCard, setPanCard] = useState(emptyDoc());
  const [aadhaarFront, setAadhaarFront] = useState(emptyDoc());
  const [aadhaarBack, setAadhaarBack] = useState(emptyDoc());
  const [securityCheck, setSecurityCheck] = useState(emptyDoc());
  const [creditCardImg, setCreditCardImg] = useState(emptyDoc());
  const [policeVerImg, setPoliceVerImg] = useState(emptyDoc());
  const [otherDoc, setOtherDoc] = useState(emptyDoc());
  const [passportPhoto, setPassportPhoto] = useState(emptyDoc());
  const [otherId, setOtherId] = useState('')
  const formik = useFormik<FormValues>({
    initialValues: {
      creditCardScore: '',
      policeVerification: '',
    },
    validationSchema: AttachedDocSchema,
    validateOnBlur: true,
    validateOnChange: false,

    onSubmit: async (values) => {

      // if (!passportPhoto.base64) { toast('Passport size photo required'); return; }
      // if (!panCard.base64) { toast('PAN card copy required'); return; }
      // if (!aadhaarFront.base64) { toast('Aadhaar front copy required'); return; }
      // if (!aadhaarBack.base64) { toast('Aadhaar back copy required'); return; }
if (!passportPhoto.base64 && !passportPhoto.uri) { toast('Passport size photo required'); return; }
if (!panCard.base64 && !panCard.uri) { toast('PAN card copy required'); return; }
if (!aadhaarFront.base64 && !aadhaarFront.uri) { toast('Aadhaar front copy required'); return; }
if (!aadhaarBack.base64 && !aadhaarBack.uri) { toast('Aadhaar back copy required'); return; }
      try {
        const payload = {
          Pancardcopy: panCard.base64,
          AadharcardFrontcopy: aadhaarFront.base64,
          AadharcardBackcopy: aadhaarBack.base64,
          OtherCopy: otherDoc.base64 || '',
          Passportsizephoto: passportPhoto.base64,
        };

        const res = await post({ url: APP_URLS.InsertForm6Update, data: payload });
        console.log('📥 InsertForm6 RESPONSE:', JSON.stringify(res, null, 2));

        if (res?.StatusCode === 200) {
          toast(res.Content.Message || 'Documents saved!');
          updateStep('attachedDocuments', values);
          nextStep();
                onNext();
        } else {
          toast(res?.message || 'Submit failed. Try again.');
        }
      } catch (err) {
        console.log('❌ InsertForm6 ERROR:', err);
        toast('Something went wrong. Try again.');
      }
    },
  });

  const { values, errors, touched, handleSubmit, setFieldValue, setFieldTouched } = formik;

  // ─── Prefill from ShowForm6 ──────────────────────────────
  useEffect(() => {
    const fetchForm6Data = async () => {
      try {
        const response = await post({ url: APP_URLS.ShowForm6 });
        const res = response?.data || response;
        console.log('✅ ShowForm6 RESPONSE:', JSON.stringify(res, null, 2));
        if (res?.StatusCode === 200) {
          const c = res?.Content;
          setOtherId(c)

          if (c?.Pancardimage) setPanCard(p => ({ ...p, uri: c.Pancardimage, name: 'PAN Card' }));
          if (c?.aadharcardfront) setAadhaarFront(p => ({ ...p, uri: c.aadharcardfront, name: 'Aadhaar Front' }));
          if (c?.aadharcardback) setAadhaarBack(p => ({ ...p, uri: c.aadharcardback, name: 'Aadhaar Back' }));
          if (c?.Securitycheck) setSecurityCheck(p => ({ ...p, uri: c.Securitycheck, name: 'Security Check' }));
          if (c?.CreditCardscoreimage) setCreditCardImg(p => ({ ...p, uri: c.CreditCardscoreimage, name: 'Credit Card Score' }));
          if (c?.Policeverificationimage) setPoliceVerImg(p => ({ ...p, uri: c.Policeverificationimage, name: 'Police Verification' }));
          if (c?.OtherImage) setOtherDoc(p => ({ ...p, uri: c.OtherImage, name: 'Other Document' }));
          if (c?.passpostsizephoto) setPassportPhoto(p => ({ ...p, uri: c.passpostsizephoto, name: 'Passport Photo' }));
        }
      } catch (err) {
        console.log('❌ ShowForm6 ERROR:', err);
      }
    };

    fetchForm6Data();
  }, []);

  const f = (name: keyof FormValues) => ({
    value: values[name],
    error: errors[name],
    touched: !!touched[name],
    onBlur: () => setFieldTouched(name, true),
    onChangeText: (t: string) => setFieldValue(name, t),
  });

  return (
    <View style={s.screen}>
      {/* <StepBanner currentStep={STEP} /> */}

      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Identity Documents ── */}
        <SectionCard title="Identity Documents" icon="card-account-details-outline" iconColor={stepColor}>
          <DocCard
            label="PAN Card Copy"
            icon="card-text-outline"
            doc={panCard}
            required
            color={stepColor}
            onPick={setPanCard}
            onRemove={() => setPanCard(emptyDoc())}
          />
          <DocCard
            label="Aadhaar Card – Front"
            icon="card-account-details"
            doc={aadhaarFront}
            required
            color={stepColor}
            onPick={setAadhaarFront}
            onRemove={() => setAadhaarFront(emptyDoc())}
          />
          <DocCard
            label="Aadhaar Card – Back"
            icon="card-account-details-outline"
            doc={aadhaarBack}
            required
            color={stepColor}
            onPick={setAadhaarBack}
            onRemove={() => setAadhaarBack(emptyDoc())}
          />
          <DocCard
            label="Passport Size Photo"
            icon="camera-account"
            doc={passportPhoto}
            required
            color={stepColor}
            onPick={setPassportPhoto}
            onRemove={() => setPassportPhoto(emptyDoc())}
          />
        </SectionCard>

        {/* ── Other Documents ── */}
        <SectionCard title="Other Documents" icon="folder-open-outline" iconColor={stepColor}>
          <DocCard
            label={`Select ${otherId.OtherDocName} Photo`}

            icon="file-plus-outline"
            doc={otherDoc}
            color={stepColor}
            onPick={setOtherDoc}
            onRemove={() => setOtherDoc(emptyDoc())}
          />
        </SectionCard>

        <NavRow
          onNext={() => {
            formik.validateForm().then(err => {
              console.log('❌ Errors:', err);
              if (Object.keys(err).length === 0) {
                handleSubmit();
              } else {
                const firstError = Object.values(err)[0];
                toast(firstError as string);
              }
            });
          }}
          stepColor={stepColor}
        />
      </ScrollView>
    </View>
  );
};

export default AttachedDocuments;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.light_blue },
  scroll: { padding: 16, paddingBottom: 40 },
  fieldLabel: { fontSize: wScale(13), color: '#374151', fontWeight: '500', marginBottom: hScale(8) },
  toggleRow: { flexDirection: 'row', gap: wScale(10), marginBottom: hScale(4) },
  toggleBtn: { flexDirection: 'row', alignItems: 'center', gap: wScale(6), paddingHorizontal: wScale(16), paddingVertical: hScale(10), borderRadius: wScale(8), borderWidth: 1.5, borderColor: '#D1D5DB', backgroundColor: '#F9FAFB' },
  toggleText: { fontSize: wScale(13), color: '#6B7280', fontWeight: '500' },
  errText: { fontSize: wScale(11), color: '#EF4444', marginTop: hScale(-2), marginBottom: hScale(8) },
});
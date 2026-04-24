// screens/ReferenceScreen.tsx
import React, { useEffect } from 'react';
import { View, ScrollView, StyleSheet, ToastAndroid } from 'react-native';
import { useFormik } from 'formik';
import * as Yup from 'yup';

import {
  StepBanner, AppInput, SectionCard, NavRow, getStepColor,
} from '../../components/FormUI';
import { colors } from '../../../../utils/styles/theme';
import { useFormCtx } from './FormContext';
import { APP_URLS } from '../../../../utils/network/urls';
import useAxiosHook from '../../../../utils/network/AxiosClient';

const STEP = 4;

const showToast = (msg: string) => {
  ToastAndroid.show(msg, ToastAndroid.SHORT);
};

// ── Validation Schema ─────────────────────────────────────────────────────────
const MOBILE_REGEX = /^[6-9]\d{9}$/;

const ReferenceSchema = Yup.object({
  reference: Yup.object({
    name:        Yup.string().required('Reference name required'),
    designation: Yup.string().required('Designation required'),
    mobile:      Yup.string()
      .matches(MOBILE_REGEX, 'Enter valid 10-digit mobile')
      .required('Mobile required'),
  }),
  closeRelative: Yup.object({
    name:   Yup.string().required('Name required'),
    mobile: Yup.string()
      .matches(MOBILE_REGEX, 'Enter valid 10-digit mobile')
      .required('Mobile required'),
  }),
  emergency: Yup.object({
    name:         Yup.string().required('Name required'),
    mobile:       Yup.string()
      .matches(MOBILE_REGEX, 'Enter valid 10-digit mobile')
      .required('Mobile required'),
    relationship: Yup.string().required('Relationship required'),
  }),
});

// ── Types ─────────────────────────────────────────────────────────────────────
interface FormValues {
  reference: {
    name:        string;
    designation: string;
    mobile:      string;
  };
  closeRelative: {
    name:   string;
    mobile: string;
  };
  emergency: {
    name:         string;
    mobile:       string;
    relationship: string;
  };
}

const initialValues: FormValues = {
  reference: {
    name:        '',
    designation: '',
    mobile:      '',
  },
  closeRelative: {
    name:   '',
    mobile: '',
  },
  emergency: {
    name:         '',
    mobile:       '',
    relationship: '',
  },
};

// ── Component ─────────────────────────────────────────────────────────────────
const ReferenceScreen = ({ onNext }: { onNext: () => void }) => {
  const { formData, updateStep, nextStep } = useFormCtx();
  const stepColor = getStepColor(STEP);
  const { post } = useAxiosHook();

  const formik = useFormik<FormValues>({
    initialValues,
    validationSchema: ReferenceSchema,
    validateOnBlur:   true,
    validateOnChange: false,

    onSubmit: async (values) => {

      const payload = {
        ReferenceName:       values.reference.name,
        ReferenceDesignation: values.reference.designation,
        ReferenceMobile:     values.reference.mobile,

        CloseRelativeName:   values.closeRelative.name,
        CloseRelativeMobile: values.closeRelative.mobile,

        EMERGENCYName:         values.emergency.name,
        EMERGENCYMobilenumber: values.emergency.mobile,
        EMERGENCYRelationship: values.emergency.relationship,
      };

      console.log('📤 REQUEST URL:', APP_URLS.RadiantCandiantForm4);
      console.log('📤 REQUEST BODY:', JSON.stringify(payload, null, 2));

     try {
  const res = await post({
    url: APP_URLS.InsertForm4Update,
    data: payload
  });

  console.log('📥 RESPONSE:', JSON.stringify(res, null, 2));

  // ✅ FIXED
  if (res?.StatusCode === 200 && res?.Content?.Status === true) {
    showToast('Reference saved!');
    updateStep('reference', values);
    onNext(); // ya nextStep()
  } else {
    showToast(res?.Content?.Message || 'Submit failed');
  }

}  catch (err) {
        console.log('❌ ERROR:', err);
        showToast('Something went wrong');
      }
    },
  });

  const { values, errors, touched, handleSubmit, setFieldValue, setFieldTouched } = formik;

  // ── Prefill from API ────────────────────────────────────────────────────────
useEffect(() => {
  const fetchForm4Data = async () => {
    try {
      console.log('📡 API URL:', APP_URLS.ShowForm4);

      const res = await post({ url: APP_URLS.ShowForm4 });

      console.log(
        '✅😂😂 Form4Data RESPONSE:',
        JSON.stringify(res, null, 2)
      );

      if (res?.StatusCode === 200) {
        const c = res.Content; // ✅ yahi missing tha

        setFieldValue('reference.name',        c.ReferenceName        ?? '');
        setFieldValue('reference.designation', c.ReferenceDesignation ?? '');
        setFieldValue('reference.mobile',      c.ReferenceMobile      ?? '');

        setFieldValue('closeRelative.name',   c.CloseRelativeName   ?? '');
        setFieldValue('closeRelative.mobile', c.CloseRelativeMobile ?? '');

        setFieldValue('emergency.name',         c.EMERGENCYName         ?? '');
        setFieldValue('emergency.mobile',       c.EMERGENCYMobilenumber ?? '');
        setFieldValue('emergency.relationship', c.EMERGENCYRelationship ?? '');
      }
    } catch (err) {
      console.log('❌ Form4Data ERROR:', err);
    }
  };

  fetchForm4Data();
}, []);

  // ── Field helper ────────────────────────────────────────────────────────────
  const fp = (path: string) => {
    const keys = path.split('.');
    const val  = keys.reduce((o: any, k) => o?.[k], values);
    const err  = keys.reduce((o: any, k) => o?.[k], errors) as string | undefined;
    const tch  = !!(keys.reduce((o: any, k) => o?.[k], touched));
    return {
      value:        val ?? '',
      error:        err,
      touched:      tch,
      onBlur:       () => setFieldTouched(path, true),
      onChangeText: (t: string) => setFieldValue(path, t),
    };
  };

  return (
    <View style={s.screen}>
      {/* <StepBanner currentStep={STEP} /> */}

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        {/* Reference */}
        <SectionCard title="Reference" icon="account-tie" iconColor={stepColor}>
          <AppInput
            label="Reference Name"
            placeholder="Enter name"
            {...fp('reference.name')}
          />
          <AppInput
            label="Designation"
            placeholder="Enter designation"
            {...fp('reference.designation')}
          />
          <AppInput
            label="Mobile Number"
            placeholder="Enter 10-digit mobile"
            keyboardType="phone-pad"
            maxLength={10}
            {...fp('reference.mobile')}
          />
        </SectionCard>

        {/* Close Relative */}
        <SectionCard title="Close Relative" icon="account-heart" iconColor={stepColor}>
          <AppInput
            label="Name"
            placeholder="Enter name"
            {...fp('closeRelative.name')}
          />
          <AppInput
            label="Mobile Number"
            placeholder="Enter 10-digit mobile"
            keyboardType="phone-pad"
            maxLength={10}
            {...fp('closeRelative.mobile')}
          />
        </SectionCard>

        {/* Emergency Contact */}
        <SectionCard title="Emergency Contact" icon="phone-alert" iconColor={stepColor}>
          <AppInput
            label="Name"
            placeholder="Enter name"
            {...fp('emergency.name')}
          />
          <AppInput
            label="Relationship"
            placeholder="Enter relationship"
            {...fp('emergency.relationship')}
          />
          <AppInput
            label="Mobile Number"
            placeholder="Enter 10-digit mobile"
            keyboardType="phone-pad"
            maxLength={10}
            {...fp('emergency.mobile')}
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
                showToast(
                  typeof firstError === 'object'
                    ? (Object.values(firstError as object)[0] as string)
                    : (firstError as string),
                );
              }
            });
          }}
          stepColor={stepColor}
        />

      </ScrollView>
    </View>
  );
};

export default ReferenceScreen;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.light_blue },
  scroll: { padding: 16, paddingBottom: 40 },
});
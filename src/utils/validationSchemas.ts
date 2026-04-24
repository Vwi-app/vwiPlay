// utils/validationSchemas.ts
import * as Yup from 'yup';

export const KYCSchema = Yup.object({
  aadhaar: Yup.string()
    .matches(/^\d{12}$/, 'Enter valid 12-digit Aadhaar')
    .required('Aadhaar is required'),
  pan: Yup.string()
    .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Format: ABCDE1234F')
    .required('PAN is required'),
  mobile: Yup.string()
    .matches(/^[6-9]\d{9}$/, 'Enter valid 10-digit mobile')
    .required('Mobile is required'),
  email: Yup.string()
    .email('Enter valid email')
    .required('Email is required'),
});

export const BasicInfoSchema = Yup.object({

  fullName: Yup.string()
    .matches(/^[a-zA-Z\s]+$/, 'Only alphabets')
    .min(3, 'Too short')
    .required('Full name required'),

dob: Yup.string()
  .matches(
    /^(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})$/,
    'Format: DD/MM/YYYY or YYYY-MM-DD'
  )
  .required('DOB required'),

  // age: Yup.number()
  //   .typeError('Age must be a number')
  //   .min(18, 'Must be 18+')
  //   .max(80, 'Invalid age')
  //   .required('Age required'),

  gender: Yup.string()
    .oneOf(['Male', 'Female', 'Other'])
    .required('Select gender'),

  alternateNo: Yup.string()
    .matches(/^[6-9]\d{9}$/, 'Invalid alternate number')
    .notRequired()
    .nullable(),

  religion: Yup.string()
    .required('Select religion'),

  bloodGroup: Yup.string()
    .required('Select blood group'),

  maritalStatus: Yup.string()
    .oneOf(['Single', 'Married'])
    .required('Select marital status'),

  noOfChildren: Yup.number()
    .when('maritalStatus', {
      is: 'Married',
      then: schema =>
        schema
          .typeError('Enter valid number')
          .min(0, 'Invalid')
          .max(10, 'Too many')
          .required('Required'),
      otherwise: schema => schema.notRequired(),
    }),

  fatherName: Yup.string()
    .matches(/^[a-zA-Z\s]+$/, 'Only alphabets')
    .required("Father's name required"),

  fatherOccupation: Yup.string()
    .required("Father's occupation required"),

  motherName: Yup.string()
    .matches(/^[a-zA-Z\s]+$/, 'Only alphabets')
    .notRequired(),

  motherOccupation: Yup.string()
    .notRequired(),

  spouseName: Yup.string()
    .when('maritalStatus', {
      is: 'Married',
      then: schema =>
        schema
          .matches(/^[a-zA-Z\s]+$/, 'Only alphabets')
          .required("Spouse name required"),
      otherwise: schema => schema.notRequired(),
    }),

  spouseOccupation: Yup.string()
    .when('maritalStatus', {
      is: 'Married',
      then: schema => schema.required("Spouse occupation required"),
      otherwise: schema => schema.notRequired(),
    }),
    optionalDoc:   Yup.string().optional(),
optionalDocId: Yup.string().when('optionalDoc', {
  is: (v: string) => v !== '',
  then:      s => s.required('Document number required'),
  otherwise: s => s.optional(),
}),
    

});


export const EducationSchema = Yup.object({
  educations: Yup.array().of(
    Yup.object({
      qualification: Yup.string()
        .oneOf([
          '10th',
          '12th',
          'Diploma',
          'Graduate',
          'Post Graduate',
          'BA',
          'BSc',
          'BCom',
          'Art',
          'Other'
        ])
        .required('Select qualification'),

      college: Yup.string()
        .min(3, 'College name too short')
        .required('College required'),

      board: Yup.string()
        .min(2, 'Board name too short')
        .required('Board required'),

      fromDate: Yup.string()
        .matches(/^\d{4}-\d{2}-\d{2}$/, 'Enter valid From Date (YYYY-MM-DD)')
        .required('From Date required'),

      toDate: Yup.string()
        .matches(/^\d{4}-\d{2}-\d{2}$/, 'Enter valid To Date (YYYY-MM-DD)')
        .required('To Date required'),

      percentage: Yup.string()
        .required('Percentage required'),
    })
  )
});


export const DocumentSchema = Yup.object({
  documents: Yup.object({
    aadhaar:        Yup.object({ present: Yup.boolean().nullable().required('Required') }),
    pan:            Yup.object({ present: Yup.boolean().nullable().required('Required') }),
    drivingLicense: Yup.object({ present: Yup.boolean().nullable().required('Required') }),
    other:          Yup.object({ present: Yup.boolean().nullable() }),
  }),
});
const phoneRegex = /^[6-9]\d{9}$/;

const refPerson = Yup.object({
  name: Yup.string().min(2, 'Min 2 chars').required('Required'),
  mobile: Yup.string().matches(phoneRegex, 'Invalid mobile').required('Required'),
});


export const ReferenceSchema = Yup.object({

  // ✅ Neighbour
  neighbour: Yup.object({
    name: Yup.string().required('Neighbour name required'),
  }),

  // ✅ Relative
  relativeRef: Yup.object({
    name: Yup.string().required('Relative name required'),
    relationship: Yup.string().required('Relationship required'),
    pincode: Yup.string()
      .matches(/^\d{6}$/, 'Enter valid 6 digit pincode')
      .required('Pincode required'),
  }),

  // ✅ Emergency
  emergencyContact: Yup.object({
    name: Yup.string().required('Emergency name required'),
    relationship: Yup.string().required('Relationship required'),
  }),

  // ✅ Operational
  operational: Yup.object({
    hasTwoWheeler: Yup.boolean(),

    twoWheelerNumber: Yup.string().when('hasTwoWheeler', {
      is: true,
      then: (s) => s.required('Vehicle number required'),
      otherwise: (s) => s.notRequired(),
    }),
  }),
});

const vehicleNumberRegex = /^[A-Z]{2}\d{2}[A-Z]{2}\d{4}$/i;

// Indian driving license: e.g. MH1220110012345 (15 chars) or DL-0420110176538
const drivingLicenseRegex = /^[A-Z]{2}[- ]?\d{2,4}[- ]?\d{4}[- ]?\d{5,7}$/i;
export const DrivingLicenseSchema = Yup.object({
  isDrivingLicense: Yup.boolean(), // ✅ fix

  drivingLicenseNumber: Yup.string().when('isDrivingLicense', {
    is: true,
    then: s =>
      s
        .required('License number required')
        .matches(drivingLicenseRegex, 'Invalid license number'),
    otherwise: s => s.notRequired(), // ✅ fix
  }),

  isTwoWheeler: Yup.string()
    .oneOf(['Yes', 'No'], 'Please select Yes or No')
    .required('Please select'),

  twoWheelerNumber: Yup.string().when('isTwoWheeler', {
    is: 'Yes',
    then: s =>
      s
        .required('Two wheeler number required')
        .matches(vehicleNumberRegex, 'Invalid format'),
    otherwise: s => s.notRequired(), // ✅ fix
  }),

  // 🔥 MISSING FIELD (MAIN ISSUE)
  vehicleNumber: Yup.string()
    .required('Vehicle number required')
    .matches(vehicleNumberRegex, 'Invalid format'),

  languageKnown: Yup.string().required('Language required'),
});


// export const DrivingLicenseSchema = Yup.object({
//   isDrivingLicense: Yup.boolean().required(),

//   drivingLicenseNumber: Yup.string().when('isDrivingLicense', {
//     is: true,
//     then: s =>
//       s
//         .required('License number required')
//         .matches(
//           drivingLicenseRegex,
//           'Invalid license number (e.g. MH0420110012345)'
//         ),
//     otherwise: s => s.optional(),
//   }),

//   isTwoWheeler: Yup.string()
//     .oneOf(['Yes', 'No'], 'Please select Yes or No')
//     .required('Please select'),

//   twoWheelerNumber: Yup.string().when('isTwoWheeler', {
//     is: 'Yes',
//     then: s =>
//       s
//         .required('Two wheeler number required')
//         .matches(
//           vehicleNumberRegex,
//           'Invalid format (e.g. MH02AB1234)'
//         ),
//     otherwise: s => s.optional(),
//   }),

//   // vehicleNumber: Yup.string()
//   //   .optional()
//   //   .matches(
//   //     vehicleNumberRegex,
//   //     'Invalid format (e.g. MH02AB1234)'
//   //   ),

//   languageKnown: Yup.string().required('Language required'),
// });
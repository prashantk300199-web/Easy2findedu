export interface CloudinaryImage {
  publicId?: string;
  url?: string;
}

export interface NamedRef {
  _id: string;
  name: string;
}

export interface InstituteFacilities {
  smartClass?: boolean;
  wifiCampus?: boolean;
  biometricAttendance?: boolean;
  cctv?: boolean;
  library?: boolean;
  hostel?: boolean;
  canteen?: boolean;
  parking?: boolean;
  acClassroom?: boolean;
  generatorBackup?: boolean;
  doubtFaculty?: boolean;
  recordedLecture?: boolean;
  testSeries?: boolean;
  mockTest?: boolean;
  parentMonitoring?: boolean;
  firstAidKit?: boolean;
  studentSupport?: boolean;
  careerCounseling?: boolean;
  digitalBoard?: boolean;
  appAccess?: boolean;
}

export interface Institute {
  _id: string;
  name: string;
  logo?: CloudinaryImage;
  coverImage?: CloudinaryImage;
  galleryImages?: CloudinaryImage[];
  achievementPhotos?: string[];
  establishedYear?: number;
  instituteAge?: number;
  directorName?: string;
  websiteUrl?: string;
  totalBranches?: number;
  about?: string;
  avgFacultyExperience?: number;
  // Institute type(s) — the owner can pick more than one and can add a
  // free-form type.
  instituteTypes?: string[];
  // Owner of the institute, plus any co-owners / partners.
  ownerName?: string;
  additionalOwners?: { name?: string; designation?: string; phone?: string }[];
  // Branches of the institute. Only branch-specific details live here.
  branches?: {
    branchName?: string;
    address?: string;
    city?: string;
    area?: string;
    contactPhone?: string;
    contactEmail?: string;
  }[];
  // Safety & security measures the institute has in place.
  safetySecurity?: string[];
  // Learning-experience features the owner ticked, plus the labels of
  // any custom options they added to a group.
  learningExperience?: Record<string, boolean>;
  customLearningFeatures?: { group?: string; key?: string; label?: string }[];
  location?: {
    state?: string;
    city?: NamedRef | string;
    cityName?: string;
    area?: NamedRef | string;
    areaName?: string;
    fullAddress?: string;
    landmark?: string;
    // Google Maps coordinates — optional; legacy records and owners
    // who skipped map selection will simply not have these.
    latitude?: number;
    longitude?: number;
    distanceFromLandmarks?: { landmarkName?: string; distanceInKm?: number }[];
  };
  facilities?: InstituteFacilities;
  // Custom facility strings from the registration flow that don't map
  // to the booleans object above (e.g. "Dance Studio", "Mirrors").
  facilityList?: string[];
  academicInfo?: {
    studentFacultyRatio?: string;
    teachingMethodology?: string;
    mockTestFrequency?: string;
    remedialClasses?: boolean;
    parentTeacherMeeting?: boolean;
    onlineClasses?: boolean;
    dropoutRate?: number;
    residentialProgram?: boolean;
  };
  transparency?: {
    admissionProcess?: string;
    feeClarity?: string;
    refundPolicy?: string;
    termsAndConditions?: string;
    codeOfConduct?: string;
    grievanceSystem?: string;
  };
  comparisonMetrics?: {
    academicScore?: number;
    facultyScore?: number;
    infrastructureScore?: number;
    transparencyScore?: number;
    careerOutcomesScore?: number;
    overallScore?: number;
  };
  // Top-level category (e.g. "Medical Coaching"). Optional for legacy
  // records that predate the multi-select category step.
  category?: string;
  // Target examinations / programs the institute prepares students for.
  // Empty array is the safe default for older records.
  categories?: string[];
  batchSchedule?: Array<{batchName:string; courseName:string; startDate?:string; classTiming?:string; mode?:string; status?:string}>;
  subcategories?: string[];
  // Per-course category values, surfaced from the embedded course list.
  courseCategories?: string[];
  // Per-course fee structure. Optional; legacy records without per-
  // course fees still render the institute-level feeIncludesGst
  // badge under the Fee Clarity transparency line.
  hasFeeDetails?: boolean;
  courseFees?: Array<{
    courseId?: string;
    courseName?: string;
    category?: string;
    duration?: string;
    mode?: string;
    eligibility?: string;
    description?: string;
    registrationFee?: string;
    admissionFee?: string;
    courseFee?: string;
    monthlyFee?: string;
    quarterlyFee?: string;
    materialFee?: string;
    kitFee?: string;
    examFee?: string;
    certificationFee?: string;
    otherCharges?: string;
    totalPayableAmount?: string;
    feeIncludesGst?: boolean;
  }>;
  // Whether the quoted fee includes GST. Optional; legacy records
  // don't have this field.
  feeIncludesGst?: boolean;
  courses?: unknown[];
}

export interface CourseFees {
  tuitionFee?: number;
  examFee?: number;
  securityFee?: number;
  developmentFee?: number;
  uniformLabCharges?: number;
  otherFees?: number;
  totalYearlyExpense?: number;
}

export interface CourseDetail {
  _id?: string;
  courseName?: string;
  fullForm?: string;
  degreeType?: string;
  stream?: string;
  specialization?: string;
  semesters?: number;
  internshipIncluded?: boolean;
  eligibility?: string;
  requiredSubjects?: string[];
  entranceExamsAccepted?: string[];
  intakeSeats?: number;
  modeOfStudy?: string;
  careerOptions?: string[];
  duration?: { value?: number; unit?: string };
}

export interface CollegeCourse {
  _id?: string;
  course?: CourseDetail | string;
  fees?: CourseFees;
  examsAccepted?: string[];
  cutoffs?: unknown;
}

export interface College {
  _id: string;
  name: string;
  shortName?: string;
  about?: string;
  logo?: string;
  bannerImages?: string[];
  establishedYear?: number;
  ownershipType?: string;
  affiliationType?: string;
  collegeType?: string;
  approvedBy?: string[];
  accreditation?: string[];
  coursesOffered?: CollegeCourse[];
  contact?: {
    website?: string;
    email?: string;
    phone?: string;
    address?: string;
  };
  admission?: {
    process?: string;
    quotas?: Record<string, boolean>;
    importantDates?: unknown[];
  };
  placements?: {
    placementPercentage?: number;
    internshipPercentage?: number;
    highestPackage?: number;
    averagePackage?: number;
    topRecruiters?: string[];
  };
  hostel?: {
    isAvailable?: boolean;
    foodIncluded?: boolean;
    otherFees?: number;
  };
  // Owner-submitted courses (set by the approval transform when a
  // college is submitted via the 12-step registration). Each entry is
  // a self-contained object with name, degree, fees, etc. — no link
  // to the CollegeCourse master DB.
  ownerCourses?: Array<{
    name?: string;
    degree?: string;
    stream?: string;
    specialization?: string;
    duration?: string;
    durationType?: string;
    eligibility?: string;
    admissionMode?: string;
    entranceExam?: string;
    intakeSeats?: number;
    courseFee?: number;
    applicationDeadline?: string;
    description?: string;
    brochureFile?: string;
  }>;
}

export interface Blog {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  authorName?: string;
  category?: string;
  tags?: string[];
  views?: number;
  coverImage?: CloudinaryImage;
  publishedAt?: string;
}

export interface Pagination {
  page?: number;
  limit?: number;
  total?: number;
  pages?: number;
}

export interface HostelRoom {
  room_type?: string;
  total_beds?: number;
  available_beds_count?: number;
  monthly_rent?: number;
  is_available?: boolean;
  ac?: boolean;
}

export interface Hostel {
  _id: string;
  name: string;
  masked_name?: string;
  slug: string;
  hostel_type?: string;
  description?: string;
  photos?: CloudinaryImage[];
  address?: {
    line1?: string;
    line2?: string;
    area?: string;
    subarea?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  location?: {
    type?: string;
    coordinates?: number[];
  };
  contact_info?: {
    phone?: string;
    alternative_phone?: string;
    additional_phones?: string[];
    email?: string;
    warden_name?: string;
  };
  rooms?: HostelRoom[];
  total_hostel_beds?: number;
  in_room_amenities?: string[];
  washroom_amenities?: string[];
  utilities?: string[];
  cleaning?: string[];
  building_amenities?: string[];
  common_amenities?: string[];
  recreation?: string[];
  meal_plans?: {
    frequency?: string;
    meal_type?: string;
    service_type?: string;
    monthly_cost?: number;
    menu_card?: {
      url?: string;
      publicId?: string;
    };
  }[];
  security?: Record<string, boolean>;
  rules?: {
    gate_close_time?: string;
    late_entry_allowed?: boolean;
    smoking_allowed?: boolean;
    alcohol_allowed?: boolean;
    guest_policy?: string;
    pets_allowed?: boolean;
    custom_rules?: string[];
  };
  washroom_details?: {
    total_washrooms?: number;
    washroom_to_student_ratio?: string;
    indian_toilet?: boolean;
    western_toilet?: boolean;
    attached_washroom_available?: boolean;
  };
  laundry?: {
    washing_machine?: boolean;
    paid_laundry_service?: boolean;
    drying_area?: boolean;
  };
  warden?: {
    name?: string;
    contact_number?: string;
    email?: string;
    gender?: string;
    age?: string;
  };
  nearby_distances?: {
    institutes?: { name?: string; distance?: number; distance_km?: number; unit?: string }[];
    landmarks?: { name?: string; distance?: number; distance_km?: number; unit?: string }[];
  };
  building_details?: { building_age_years?: number; number_of_floors?: number; flooring_type?: string };
  rent?: { registration_fee?: number; security_deposit_type?: string };
  social_media?: {
    youtube?: string;
    instagram?: string;
    facebook?: string;
  };
  is_open?: boolean;
  notice_period_days?: number;
  legal_docs?: Record<string, boolean>;
}

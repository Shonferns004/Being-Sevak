import { z } from 'zod';

export const PAGE_KINDS = ['home', 'static', 'involved', 'mission', 'impact', 'legal'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HTTP_RE = /^https?:\/\//;

const seo = z
  .object({
    title: z.string().max(200).optional(),
    description: z.string().max(400).optional(),
    image: z.string().max(2000).optional(),
  })
  .partial();

export const loginInput = z.object({
  email: z
    .string()
    .trim()
    .min(3, 'Enter your email address.')
    .max(200)
    .refine((value) => EMAIL_RE.test(value), 'Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.').max(500),
});

export const passwordChangeInput = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.').max(500),
  newPassword: z
    .string()
    .min(10, 'Use at least 10 characters.')
    .max(200, 'That password is too long.'),
});

export const pageCreateInput = z.object({
  kind: z.enum(PAGE_KINDS),
  slug: z
    .string()
    .trim()
    .min(1, 'A slug is required.')
    .max(120)
    .regex(SLUG_RE, 'Use lowercase letters, numbers and hyphens.'),
  path: z
    .string()
    .trim()
    .min(1, 'A path is required.')
    .max(200)
    .refine((value) => value.startsWith('/'), 'The path must start with /.'),
  title: z.string().trim().min(1, 'A title is required.').max(200),
  data: z.any(),
  seo: seo.nullish(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  sortOrder: z.number().int().min(0).max(100000).optional(),
});

export const pageUpdateInput = pageCreateInput.partial().extend({
  version: z.number().int().min(1),
});

export const settingsInput = z.object({
  data: z.any(),
});

export const mediaInput = z.object({
  url: z
    .string()
    .max(2000)
    .refine((value) => HTTP_RE.test(value), 'The file URL is invalid.'),
  storageKey: z.string().min(1).max(1000),
  thumbUrl: z
    .string()
    .max(2000)
    .refine((value) => HTTP_RE.test(value), 'The thumbnail URL is invalid.')
    .nullish(),
  kind: z.enum(['image', 'pdf', 'video']).optional(),
  mime: z.string().max(200).optional(),
  bytes: z.number().int().min(0).max(2_000_000_000).optional(),
  width: z.number().int().positive().max(20000).nullish(),
  height: z.number().int().positive().max(20000).nullish(),
  alt: z.string().max(300).optional(),
  folder: z.string().max(80).optional(),
});

/* ------------------------------------------------------------------ */
/* Public form submissions (saved to Google Sheets via Apps Script)    */
/* ------------------------------------------------------------------ */

export const PHONE_RE = /^[6-9]\d{9}$/;

const personEmail = z
  .string()
  .trim()
  .min(3, 'Email address is required.')
  .max(200, 'Email address is too long.')
  .refine((value) => EMAIL_RE.test(value), 'Enter a valid email address.');

const personPhone = z
  .string()
  .trim()
  .regex(PHONE_RE, 'Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.');

const optionalText = (max, label) =>
  z.preprocess(
    (value) => (value === undefined || value === null ? '' : value),
    z.string().trim().max(max, `${label} is too long.`)
  );

export const contactSubmissionInput = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required.')
    .max(60, 'First name is too long.')
    .regex(/^[A-Za-z\s]+$/, 'First name can only contain letters.'),
  lastName: z.preprocess(
    (value) => (value === undefined || value === null ? '' : value),
    z
      .string()
      .trim()
      .max(60, 'Last name is too long.')
      .regex(/^[A-Za-z\s]*$/, 'Last name can only contain letters.')
  ),
  email: personEmail,
  phone: personPhone,
  subject: z.enum(
    ['Volunteer', 'Donation', 'Collaboration', 'Feedback', 'Other'],
    'Please select a subject.'
  ),
  message: z
    .string()
    .trim()
    .min(5, 'Please write a message of at least 5 characters.')
    .max(500, 'Message must be 500 characters or fewer.'),
});

export const VOLUNTEER_INTERESTS = [
  'Program Management',
  'Field Volunteering',
  'Fundraising',
  'Content & Social Media',
  'Teaching & Education',
  'Healthcare Support',
  'Administrative Support',
];

const TIMINGS_RE =
  /^(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)\s*-\s*(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)$/i;

function toMinutes(hour, minute, meridiem) {
  const h = Number(hour) % 12;
  return (h + (/^pm$/i.test(meridiem) ? 12 : 0)) * 60 + Number(minute);
}

function isValidTimingsOrder(value) {
  const match = TIMINGS_RE.exec(String(value));
  if (!match) return true; // format error is already reported by .regex()
  const fromMin = toMinutes(match[1], match[2], match[3]);
  const toMin = toMinutes(match[4], match[5], match[6]);
  return toMin > fromMin;
}

const volunteerCommon = {
  fullName: z.string().trim().min(2, 'Please enter your full name.').max(120, 'Name is too long.'),
  email: personEmail,
  phone: personPhone,
  city: optionalText(100, 'City'),
  age: z
    .number('Age is required.')
    .int('Age must be a whole number.')
    .min(14, 'Minimum age to volunteer is 14.')
    .max(100, 'Please enter a valid age (up to 100).'),
  hoursPerWeek: z
    .number('Hours you can volunteer is required.')
    .int('Hours you can volunteer must be a whole number.')
    .min(1, 'Minimum 1 hour per week.')
    .max(80, 'Maximum 80 hours per week.'),
  timings: z
    .string()
    .trim()
    .min(5, 'Please select your timings (from and to).')
    .max(60, 'Timings value is too long.')
    .regex(TIMINGS_RE, 'Please select a valid timings range (for example, 10:00 AM - 1:00 PM).')
    .refine(isValidTimingsOrder, 'End time (To) must be later than start time (From).'),
  interest: z.enum(VOLUNTEER_INTERESTS, 'Please select an area of interest.'),
  motivation: z
    .string()
    .trim()
    .min(10, 'Please tell us a little more (at least 10 characters).')
    .max(1500, 'Motivation must be 1500 characters or fewer.'),
};

export const volunteerSubmissionInput = z.discriminatedUnion('profession', [
  z.object({
    ...volunteerCommon,
    profession: z.literal('Student'),
    collegeName: z
      .string()
      .trim()
      .min(2, 'College name is required for students.')
      .max(150, 'College name is too long.'),
    education: z
      .string()
      .trim()
      .min(2, 'Education / course details are required for students.')
      .max(150, 'Education details are too long.'),
  }),
  z.object({
    ...volunteerCommon,
    profession: z.literal('Working'),
    occupation: z
      .string()
      .trim()
      .min(2, 'Occupation / job profile is required.')
      .max(120, 'Occupation is too long.'),
  }),
]);

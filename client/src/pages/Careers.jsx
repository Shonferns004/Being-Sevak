import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/getInvolved.css';

const MOTIVATION_POINTS = [
  {
    icon: 'fa-hands-holding-heart',
    tone: 'cyan',
    title: 'See your impact firsthand',
    desc: 'Be part of real food drives, children’s education, women empowerment, animal care and health camps — and watch lives change in front of you.',
  },
  {
    icon: 'fa-graduation-cap',
    tone: 'green',
    title: 'Build skills for your future',
    desc: 'Gain leadership, teamwork and real-world experience that strengthens your resume or college application — plus an official volunteer certificate.',
  },
  {
    icon: 'fa-clock',
    tone: 'amber',
    title: 'Fits around your studies or job',
    desc: 'Whether you can give a few hours on a Sunday or some time every week, we shape volunteer roles around your classes and work schedule.',
  },
  {
    icon: 'fa-people-group',
    tone: 'violet',
    title: 'A team that stands with you',
    desc: 'You never volunteer alone. Our coordinators train you, guide you on the ground, and celebrate every effort you make for the community.',
  },
];

const BENEFITS = [
  {
    icon: 'fa-certificate',
    tone: 'green',
    tag: 'Official',
    title: 'Certificate',
    desc: 'Official recognition for your time and service to the community.',
  },
  {
    icon: 'fa-graduation-cap',
    tone: 'blue',
    tag: 'Hands-on',
    title: 'Skill Development',
    desc: 'Learn real skills and grow through practical field experience.',
  },
  {
    icon: 'fa-users',
    tone: 'violet',
    tag: 'People',
    title: 'Network',
    desc: 'Connect with like-minded people and changemakers across India.',
  },
  {
    icon: 'fa-hand-holding-heart',
    tone: 'cyan',
    tag: 'Purpose',
    title: 'Real Impact',
    desc: 'Directly contribute to programmes that serve those who need it most.',
  },
];

const INTERESTS = [
  'Program Management',
  'Field Volunteering',
  'Fundraising',
  'Content & Social Media',
  'Teaching & Education',
  'Healthcare Support',
  'Administrative Support',
];

const INITIAL_FORM = {
  fullName: '',
  email: '',
  phone: '',
  city: '',
  age: '',
  profession: '',
  occupation: '',
  collegeName: '',
  education: '',
  hoursPerWeek: '',
  timingFrom: '',
  timingTo: '',
  interest: '',
  motivation: '',
};

const FIELD_IDS = {
  fullName: 'vol-name',
  email: 'vol-email',
  phone: 'vol-phone',
  city: 'vol-city',
  age: 'vol-age',
  profession: 'vol-prof-student',
  collegeName: 'vol-college',
  education: 'vol-education',
  occupation: 'vol-occupation',
  interest: 'vol-interest',
  hoursPerWeek: 'vol-hours',
  timings: 'vol-time-from',
  motivation: 'vol-motivation',
};

function to12Hour(hhmm) {
  const [hStr, m] = String(hhmm || '').split(':');
  let h = Number(hStr);
  if (!Number.isInteger(h) || h < 0 || h > 23 || !/^\d{2}$/.test(m || '')) return '';
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${suffix}`;
}

const REQ = <span className="gi-req" aria-hidden="true">*</span>;

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <span id={id} className="gi-field-error">
      {message}
    </span>
  );
}

const Careers = () => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [website, setWebsite] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [validationNotice, setValidationNotice] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const successTimerRef = useRef(null);

  const closeSuccess = useCallback(() => {
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    successTimerRef.current = null;
    setShowSuccess(false);
  }, []);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!showSuccess) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeSuccess();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showSuccess, closeSuccess]);

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setValidationNotice('');
    setErrors((prev) => {
      const keys =
        name === 'timingFrom' || name === 'timingTo' ? [name, 'timings'] : [name];
      if (!keys.some((key) => prev[key])) return prev;
      const next = { ...prev };
      keys.forEach((key) => delete next[key]);
      return next;
    });
  };

  const handleProfessionChange = (profession) => {
    setForm((prev) => ({
      ...prev,
      profession,
      collegeName: '',
      education: '',
      occupation: '',
    }));
    setValidationNotice('');
    setErrors((prev) => {
      const next = { ...prev };
      delete next.profession;
      delete next.collegeName;
      delete next.education;
      delete next.occupation;
      return next;
    });
  };

  const validate = () => {
    const next = {};

    if (form.fullName.trim().length < 2) next.fullName = 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Please enter a valid email address.';
    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      next.phone = 'Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.';
    }

    if (form.profession !== 'Student' && form.profession !== 'Working') {
      next.profession = 'Please select whether you are a Student or Working.';
    }

    if (form.profession === 'Student') {
      if (form.collegeName.trim().length < 2) next.collegeName = 'College name is required for students.';
      if (form.education.trim().length < 2) next.education = 'Please enter your education / course.';
    } else if (form.profession === 'Working') {
      if (form.occupation.trim().length < 2) {
        next.occupation = 'Occupation / job profile is required.';
      }
    }

    const hours = Number(form.hoursPerWeek);
    if (form.hoursPerWeek === '' || !Number.isInteger(hours) || hours < 1 || hours > 80) {
      next.hoursPerWeek = 'Enter whole hours per week (between 1 and 80).';
    }

    const age = Number(form.age);
    if (form.age === '' || !Number.isInteger(age) || age < 14 || age > 100) {
      next.age = 'Enter your age (between 14 and 100).';
    }

    if (!form.timingFrom || !form.timingTo) {
      next.timings = 'Please select both From and To times for your timings.';
    } else if (form.timingTo <= form.timingFrom) {
      next.timings = 'End time (To) must be later than start time (From).';
    }

    if (!INTERESTS.includes(form.interest)) {
      next.interest = 'Please select an area of interest.';
    }

    if (form.motivation.trim().length < 10) {
      next.motivation = 'Please write at least 10 characters about why you want to join us.';
    }

    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError('');
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setSubmitError('');
      setValidationNotice('Please check the highlighted fields above and try again.');
      const firstInvalidKey = Object.keys(FIELD_IDS).find((key) => validationErrors[key]);
      const firstEl = firstInvalidKey ? document.getElementById(FIELD_IDS[firstInvalidKey]) : null;
      if (firstEl) {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        firstEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        firstEl.focus({ preventScroll: true });
      }
      return;
    }

    setValidationNotice('');

    const data = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone,
      city: form.city.trim(),
      age: Number(form.age),
      profession: form.profession,
      hoursPerWeek: Number(form.hoursPerWeek),
      timings: `${to12Hour(form.timingFrom)} - ${to12Hour(form.timingTo)}`,
      interest: form.interest,
      motivation: form.motivation.trim(),
    };

    if (form.profession === 'Student') {
      data.collegeName = form.collegeName.trim();
      data.education = form.education.trim();
    } else {
      data.occupation = form.occupation.trim();
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formType: 'volunteer', website, data }),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.ok) {
        if (Array.isArray(result.fields)) {
          const serverErrors = {};
          result.fields.forEach((item) => {
            if (!item || !item.path) return;
            const rawPath = String(item.path).replace(/^data\./, '');
            const key =
              rawPath === 'timingFrom' || rawPath === 'timingTo' ? 'timings' : rawPath;
            if (!serverErrors[key] && key in FIELD_IDS) {
              serverErrors[key] = item.message;
            }
          });
          if (Object.keys(serverErrors).length > 0) {
            setErrors((prev) => ({ ...prev, ...serverErrors }));
            setValidationNotice('');
            const firstKey = Object.keys(FIELD_IDS).find((key) => serverErrors[key]);
            const firstEl = firstKey ? document.getElementById(FIELD_IDS[firstKey]) : null;
            if (firstEl) {
              const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              firstEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
              firstEl.focus({ preventScroll: true });
            }
          }
        }
        throw new Error(result.error || 'We could not submit your application right now.');
      }

      setForm(INITIAL_FORM);
      setErrors({});
      setValidationNotice('');
      setWebsite('');
      setShowSuccess(true);
      successTimerRef.current = setTimeout(() => setShowSuccess(false), 6000);
    } catch (err) {
      setSubmitError(
        err instanceof TypeError
          ? 'Network error. Please check your internet connection and try again.'
          : err?.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="gi-page gi-careers">
      {/* Why volunteer — motivational points (replaces old job role cards) */}
      <section className="gi-section gi-why gi-anchor" id="why-volunteer">
        <div className="gi-wrap">
          <div className="gi-head gi-head--center">
            <span className="gi-kicker">Why volunteer with us</span>
            <h1>
              Your time can change <span>someone&rsquo;s tomorrow</span>
            </h1>
            <p>
              You don&rsquo;t need special skills or a free calendar — just a willingness to show up and care.
              Every hour you give helps a family eat, a child learn, or a life find hope again.
            </p>
          </div>

          <div className="gi-why-grid">
            {MOTIVATION_POINTS.map((point, index) => (
              <article className={`gi-why-card gi-why-card--${point.tone}`} key={point.title}>
                <div className="gi-why-card__top">
                  <span className="gi-why-card__icon">
                    <i className={`fas ${point.icon}`} aria-hidden="true" />
                  </span>
                  <span className="gi-why-card__num">0{index + 1}</span>
                </div>
                <h3>{point.title}</h3>
                <p>{point.desc}</p>
              </article>
            ))}
          </div>

          <div className="gi-why-actions">
            <a href="#apply" className="gi-btn gi-btn--primary">
              Start Your Volunteer Journey <i className="fas fa-arrow-right" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Culture + highlighted benefit cards + Volunteer Application form */}
      <section className="gi-section gi-section--soft gi-anchor" id="apply">
        <div className="gi-wrap">
          <div className="gi-split">
            <div className="gi-careers-side">
              <div className="gi-head">
                <span className="gi-kicker">Our culture</span>
                <h2>
                  A team that serves <span>with heart</span>
                </h2>
                <p>
                  Being Sevak Charitable Trust offers a meaningful environment where you can make a
                  real difference. We value passion, integrity, and a commitment to serving communities
                  with dignity.
                </p>
              </div>

              <div className="gi-value-list" style={{ marginTop: '22px' }}>
                <div className="gi-value">
                  <span className="gi-icon"><i className="fas fa-bullseye" aria-hidden="true" /></span>
                  <div>
                    <h4>Purpose first</h4>
                    <p>Every programme is built around dignity, for the people we serve and the people who serve.</p>
                  </div>
                </div>
                <div className="gi-value">
                  <span className="gi-icon gi-icon--green"><i className="fas fa-hands-holding-circle" aria-hidden="true" /></span>
                  <div>
                    <h4>Support at every step</h4>
                    <p>You will not be dropped into the deep end. Our teams plan, train, and work together.</p>
                  </div>
                </div>
              </div>

              <h4 className="gi-benefits-title">What you gain as a volunteer</h4>
              <div className="gi-benefits gi-benefits--highlighted">
                {BENEFITS.map((benefit) => (
                  <div className={`gi-benefit gi-benefit--${benefit.tone}`} key={benefit.title}>
                    <div className="gi-benefit__head">
                      <span className="gi-benefit__ic">
                        <i className={`fas ${benefit.icon}`} aria-hidden="true" />
                      </span>
                      <span className="gi-benefit__tag">{benefit.tag}</span>
                    </div>
                    <h4>{benefit.title}</h4>
                    <p>{benefit.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="gi-form-card">
              <header className="gi-form-header">
                <div className="gi-form-header__text">
                  <h3>Volunteer Application</h3>
                  <p>Takes about 2 minutes. Our volunteer coordinator will get back to you.</p>
                </div>
                <span className="gi-form-required-legend"><span aria-hidden="true">*</span> Required</span>
              </header>

              <form id="volunteerForm" className="gi-form" onSubmit={handleSubmit} noValidate>
                {/* Honeypot: hidden from humans, catches spam bots */}
                <div className="gi-hp" aria-hidden="true">
                  <label htmlFor="vol-website">Website</label>
                  <input
                    id="vol-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <section className="gi-form-section" aria-labelledby="vol-sec-about">
                  <h4 id="vol-sec-about" className="gi-form-section__title">Personal details</h4>

                  <div className="gi-form-grid">
                    <div className="gi-field">
                      <label htmlFor="vol-name">Full name {REQ}</label>
                      <input
                        id="vol-name"
                        name="fullName"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder="e.g. Asha Sharma"
                        aria-invalid={errors.fullName ? 'true' : undefined}
                        aria-describedby={errors.fullName ? 'vol-name-error' : undefined}
                        value={form.fullName}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (/^[A-Za-z\s]*$/.test(val)) updateField('fullName', val);
                        }}
                      />
                      <FieldError id="vol-name-error" message={errors.fullName} />
                    </div>
                    <div className="gi-field">
                      <label htmlFor="vol-email">Email address {REQ}</label>
                      <input
                        id="vol-email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="you@example.com"
                        aria-invalid={errors.email ? 'true' : undefined}
                        aria-describedby={errors.email ? 'vol-email-error' : undefined}
                        value={form.email}
                        onChange={(e) => updateField('email', e.target.value)}
                      />
                      <FieldError id="vol-email-error" message={errors.email} />
                    </div>
                  </div>

                  <div className="gi-form-grid gi-form-grid--contact">
                    <div className={`gi-field${errors.phone ? ' is-invalid' : ''}`}>
                      <label htmlFor="vol-phone">Mobile number {REQ}</label>
                      <div className="gi-phone-wrap">
                        <span className="gi-phone-prefix" aria-hidden="true">+91</span>
                        <input
                          id="vol-phone"
                          name="phone"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          required
                          autoComplete="tel-national"
                          placeholder="9876543210"
                          aria-invalid={errors.phone ? 'true' : undefined}
                          aria-describedby={errors.phone ? 'vol-phone-error' : undefined}
                          value={form.phone}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (/^\d*$/.test(val) && val.length <= 10) updateField('phone', val);
                          }}
                        />
                      </div>
                      <FieldError id="vol-phone-error" message={errors.phone} />
                    </div>
                    <div className="gi-field">
                      <label htmlFor="vol-city">
                        City <span className="gi-label-optional">(Optional)</span>
                      </label>
                      <input
                        id="vol-city"
                        name="city"
                        type="text"
                        maxLength={100}
                        autoComplete="address-level2"
                        placeholder="e.g. Mumbai"
                        aria-invalid={errors.city ? 'true' : undefined}
                        aria-describedby={errors.city ? 'vol-city-error' : undefined}
                        value={form.city}
                        onChange={(e) => updateField('city', e.target.value)}
                      />
                      <FieldError id="vol-city-error" message={errors.city} />
                    </div>
                    <div className="gi-field">
                      <label htmlFor="vol-age">Age {REQ}</label>
                      <input
                        id="vol-age"
                        name="age"
                        type="number"
                        min={14}
                        max={100}
                        step={1}
                        inputMode="numeric"
                        required
                        placeholder="Years"
                        aria-invalid={errors.age ? 'true' : undefined}
                        aria-describedby={errors.age ? 'vol-age-error' : undefined}
                        value={form.age}
                        onChange={(e) => updateField('age', e.target.value)}
                      />
                      <FieldError id="vol-age-error" message={errors.age} />
                    </div>
                  </div>
                </section>

                <section className="gi-form-section" aria-labelledby="vol-sec-prof">
                  <h4 id="vol-sec-prof" className="gi-form-section__title">Profession and interests</h4>

                  <div className="gi-group">
                    <span className="gi-group-label" id="vol-prof-label">Are you a student or working professional? {REQ}</span>
                    <div
                      className={`gi-prof-options${errors.profession ? ' is-invalid' : ''}`}
                      role="radiogroup"
                      aria-labelledby="vol-prof-label"
                      aria-describedby={errors.profession ? 'vol-prof-error' : undefined}
                    >
                      <label className={`gi-prof-option${form.profession === 'Student' ? ' is-selected' : ''}`}>
                        <input
                          id="vol-prof-student"
                          type="radio"
                          name="profession"
                          value="Student"
                          required
                          checked={form.profession === 'Student'}
                          onChange={() => handleProfessionChange('Student')}
                        />
                        <span className="gi-prof-option__ic" aria-hidden="true">
                          <i className="fas fa-user-graduate" />
                        </span>
                        <span className="gi-prof-option__text">
                          <strong>Student</strong>
                          <small>Currently studying</small>
                        </span>
                        <span className="gi-radio-indicator" aria-hidden="true" />
                      </label>

                      <label className={`gi-prof-option${form.profession === 'Working' ? ' is-selected' : ''}`}>
                        <input
                          id="vol-prof-working"
                          type="radio"
                          name="profession"
                          value="Working"
                          required
                          checked={form.profession === 'Working'}
                          onChange={() => handleProfessionChange('Working')}
                        />
                        <span className="gi-prof-option__ic" aria-hidden="true">
                          <i className="fas fa-briefcase" />
                        </span>
                        <span className="gi-prof-option__text">
                          <strong>Working</strong>
                          <small>Working professional</small>
                        </span>
                        <span className="gi-radio-indicator" aria-hidden="true" />
                      </label>
                    </div>
                    <FieldError id="vol-prof-error" message={errors.profession} />
                  </div>

                  {form.profession === 'Student' && (
                    <div className="gi-conditional-grid" key="student-fields">
                      <div className="gi-field">
                        <label htmlFor="vol-college">College / university name {REQ}</label>
                        <input
                          id="vol-college"
                          name="collegeName"
                          type="text"
                          maxLength={150}
                          required
                          placeholder="Name of your college or university"
                          aria-invalid={errors.collegeName ? 'true' : undefined}
                          aria-describedby={errors.collegeName ? 'vol-college-error' : undefined}
                          value={form.collegeName}
                          onChange={(e) => updateField('collegeName', e.target.value)}
                        />
                        <FieldError id="vol-college-error" message={errors.collegeName} />
                      </div>
                      <div className="gi-field">
                        <label htmlFor="vol-education">Education {REQ}</label>
                        <input
                          id="vol-education"
                          name="education"
                          type="text"
                          maxLength={150}
                          required
                          placeholder="e.g. B.Com 2nd year, 12th Science"
                          aria-invalid={errors.education ? 'true' : undefined}
                          aria-describedby={errors.education ? 'vol-education-error' : undefined}
                          value={form.education}
                          onChange={(e) => updateField('education', e.target.value)}
                        />
                        <FieldError id="vol-education-error" message={errors.education} />
                      </div>
                    </div>
                  )}

                  {form.profession === 'Working' && (
                    <div className="gi-conditional-grid gi-conditional-grid--single" key="working-fields">
                      <div className="gi-field">
                        <label htmlFor="vol-occupation">Occupation / job profile {REQ}</label>
                        <input
                          id="vol-occupation"
                          name="occupation"
                          type="text"
                          maxLength={120}
                          required
                          placeholder="e.g. Teacher, Engineer, Self-employed"
                          aria-invalid={errors.occupation ? 'true' : undefined}
                          aria-describedby={errors.occupation ? 'vol-occupation-error' : undefined}
                          value={form.occupation}
                          onChange={(e) => updateField('occupation', e.target.value)}
                        />
                        <FieldError id="vol-occupation-error" message={errors.occupation} />
                      </div>
                    </div>
                  )}

                  <div className="gi-field">
                    <label htmlFor="vol-interest">Area of interest {REQ}</label>
                    <select
                      id="vol-interest"
                      name="interest"
                      required
                      className={form.interest ? '' : 'is-placeholder'}
                      aria-invalid={errors.interest ? 'true' : undefined}
                      aria-describedby={errors.interest ? 'vol-interest-error' : undefined}
                      value={form.interest}
                      onChange={(e) => updateField('interest', e.target.value)}
                    >
                      <option value="" disabled>Select an area of interest</option>
                      {INTERESTS.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                    <FieldError id="vol-interest-error" message={errors.interest} />
                  </div>
                </section>

                <section className="gi-form-section" aria-labelledby="vol-sec-time">
                  <h4 id="vol-sec-time" className="gi-form-section__title">Availability and motivation</h4>

                  <div className="gi-availability-grid">
                    <div className="gi-field">
                      <label htmlFor="vol-hours">Hours per week {REQ}</label>
                      <input
                        id="vol-hours"
                        name="hoursPerWeek"
                        type="number"
                        min={1}
                        max={80}
                        step={1}
                        inputMode="numeric"
                        required
                        placeholder="e.g. 4"
                        aria-invalid={errors.hoursPerWeek ? 'true' : undefined}
                        aria-describedby={errors.hoursPerWeek ? 'vol-hours-error' : 'vol-hours-hint'}
                        value={form.hoursPerWeek}
                        onChange={(e) => updateField('hoursPerWeek', e.target.value)}
                      />
                      {errors.hoursPerWeek ? (
                        <FieldError id="vol-hours-error" message={errors.hoursPerWeek} />
                      ) : (
                        <span id="vol-hours-hint" className="gi-field-hint">Between 1 and 80 hours</span>
                      )}
                    </div>

                    <div className="gi-timing-group">
                      <div className="gi-time-grid">
                        <div className="gi-field">
                          <label htmlFor="vol-time-from">From {REQ}</label>
                          <input
                            id="vol-time-from"
                            name="timingFrom"
                            type="time"
                            required
                            aria-invalid={errors.timings ? 'true' : undefined}
                            aria-describedby={errors.timings ? 'vol-timings-error' : 'vol-timings-hint'}
                            value={form.timingFrom}
                            onChange={(e) => updateField('timingFrom', e.target.value)}
                          />
                        </div>
                        <div className="gi-field">
                          <label htmlFor="vol-time-to">To {REQ}</label>
                          <input
                            id="vol-time-to"
                            name="timingTo"
                            type="time"
                            required
                            aria-invalid={errors.timings ? 'true' : undefined}
                            aria-describedby={errors.timings ? 'vol-timings-error' : 'vol-timings-hint'}
                            value={form.timingTo}
                            onChange={(e) => updateField('timingTo', e.target.value)}
                          />
                        </div>
                      </div>
                      {errors.timings ? (
                        <span id="vol-timings-error" className="gi-field-error">{errors.timings}</span>
                      ) : (
                        <span id="vol-timings-hint" className="gi-field-hint gi-timing-hint">
                          {form.timingFrom && form.timingTo && form.timingTo > form.timingFrom ? (
                            <>
                              Selected: <strong>{to12Hour(form.timingFrom)} – {to12Hour(form.timingTo)}</strong>
                            </>
                          ) : (
                            'Your usual start and end time'
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="gi-field">
                    <label htmlFor="vol-motivation">Why do you want to join us? {REQ}</label>
                    <textarea
                      id="vol-motivation"
                      name="motivation"
                      rows={4}
                      maxLength={1500}
                      required
                      placeholder="Tell us what motivates you and any experience you would like to share…"
                      aria-invalid={errors.motivation ? 'true' : undefined}
                      aria-describedby={errors.motivation ? 'vol-motivation-error' : 'vol-motivation-hint'}
                      value={form.motivation}
                      onChange={(e) => updateField('motivation', e.target.value)}
                    />
                    <div className="gi-field-meta">
                      {errors.motivation ? (
                        <span id="vol-motivation-error" className="gi-field-error">{errors.motivation}</span>
                      ) : (
                        <span id="vol-motivation-hint" className="gi-field-hint">Minimum 10 characters</span>
                      )}
                      <span className="gi-field-count">{form.motivation.length}/1500</span>
                    </div>
                  </div>
                </section>

                {submitError && (
                  <div className="gi-form-alert" role="alert">
                    <i className="fas fa-circle-exclamation" aria-hidden="true" />
                    <div>
                      <p>{submitError}</p>
                      <p className="gi-form-alert__sub">
                        You can also email us at{' '}
                        <a href="mailto:being.sevak@gmail.com">being.sevak@gmail.com</a> or call{' '}
                        <a href="tel:+918879035035">+91 8879035035</a>.
                      </p>
                    </div>
                  </div>
                )}

                {validationNotice && !submitError && (
                  <p className="gi-validation-note" role="alert">
                    <i className="fas fa-circle-exclamation" aria-hidden="true" />
                    <span>{validationNotice}</span>
                  </p>
                )}

                <div className="gi-form-actions">
                  <button
                    type="submit"
                    className="gi-btn gi-btn--primary gi-submit-btn"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        Submitting… <i className="fas fa-circle-notch fa-spin" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        Submit application <i className="fas fa-arrow-right" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom help banner */}
      <section className="gi-careers-help">
        <div className="gi-wrap">
          <div className="gi-careers-help__card">
            <div className="gi-careers-help__text">
              <h2>Have a question before applying?</h2>
              <p>Talk to a real person from our team — we&rsquo;ll help you find the right way to serve.</p>
            </div>
            <div className="gi-careers-help__actions">
              <a href="tel:+918879035035" className="gi-btn gi-btn--ghost">
                <i className="fas fa-phone" aria-hidden="true" /> +91 8879035035
              </a>
              <Link to="/contact" className="gi-btn gi-btn--primary">
                Contact Us <i className="fas fa-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Success modal — only shown after Google Sheets confirms the row */}
      <div
        className={`gi-pop-overlay${showSuccess ? ' show' : ''}`}
        onClick={closeSuccess}
        aria-hidden={!showSuccess}
      >
        <div className="gi-pop" role="status" aria-live="polite" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="gi-pop__close"
            onClick={closeSuccess}
            aria-label="Close message"
            tabIndex={showSuccess ? 0 : -1}
          >
            <i className="fas fa-xmark" aria-hidden="true" />
          </button>
          <div className="gi-pop__icon"><i className="fas fa-check" aria-hidden="true" /></div>
          <h3>Application received!</h3>
          <p>
            Thank you for stepping forward. Your application has been recorded and our volunteer
            coordinator will get back to you soon.
          </p>
          <button
            type="button"
            className="gi-btn gi-btn--primary gi-pop__btn"
            onClick={closeSuccess}
            tabIndex={showSuccess ? 0 : -1}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default Careers;

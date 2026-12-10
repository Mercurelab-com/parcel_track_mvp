import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CreditCard,
  FileText,
  Loader2,
  MapPin,
  PackagePlus,
  Phone,
  Smartphone,
  User,
} from 'lucide-react';
import ApiErrorBanner from '../../components/common/ApiErrorBanner';
import RegistrationSuccessCard from '../../components/agency/RegistrationSuccessCard';
import WaybillModal from '../../components/waybill/WaybillModal';
import { createParcel } from '../../services/parcelService';
import { useAgencySettings } from '../../context/AgencySettingsContext';
import { formatXaf } from '../../utils/currency';

const INITIAL_FORM = {
  sender_name: '',
  sender_phone: '',
  recipient_name: '',
  recipient_phone: '',
  origin: '',
  destination: '',
  description: '',
  shipping_fee: '',
  cod_amount: '',
  payment_timing: 'PAID_AT_ORIGIN',
  payment_method: 'CASH',
};

const PAYMENT_CHANNELS = [
  { key: 'CASH', label: 'Cash', icon: Banknote },
  { key: 'MTN_MOMO', label: 'MTN MoMo', icon: Smartphone },
  { key: 'ORANGE_MONEY', label: 'Orange Money', icon: CreditCard },
];

const FIELD_LIMITS = {
  sender_name: { label: 'Sender name', max: 100 },
  sender_phone: { label: 'Sender phone', max: 20 },
  recipient_name: { label: 'Recipient name', max: 100 },
  recipient_phone: { label: 'Recipient phone', max: 20 },
  origin: { label: 'Origin city / branch', max: 50 },
  destination: { label: 'Destination city / branch', max: 50 },
  description: { label: 'Parcel description', max: 255 },
};

const FALLBACK_BRANCHES = [
  'Bamenda',
  'Douala',
  'Yaoundé',
  'Bafoussam',
  'Buea',
  'Limbe',
];

function validateForm(values) {
  const errors = {};
  Object.entries(FIELD_LIMITS).forEach(([key, { label, max }]) => {
    const trimmed = (values[key] || '').trim();
    if (!trimmed) {
      errors[key] = `${label} is required.`;
    } else if (trimmed.length > max) {
      errors[key] = `${label} must be ${max} characters or fewer.`;
    }
  });
  if (values.shipping_fee !== '' && Number(values.shipping_fee) < 0) {
    errors.shipping_fee = 'Shipping fee cannot be negative.';
  }
  if (values.cod_amount !== '' && Number(values.cod_amount) < 0) {
    errors.cod_amount = 'CoD amount cannot be negative.';
  }
  return errors;
}

export default function RegisterParcelPage() {
  const { settings, t } = useAgencySettings();
  const activeBranches =
    Array.isArray(settings.active_cities) && settings.active_cities.length > 0
      ? settings.active_cities
      : FALLBACK_BRANCHES;

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdParcel, setCreatedParcel] = useState(null);
  const [isWaybillOpen, setIsWaybillOpen] = useState(false);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleReset = () => {
    setFormData(INITIAL_FORM);
    setFieldErrors({});
    setSubmitError(null);
  };

  const handleRegisterAnother = () => {
    setIsWaybillOpen(false);
    setCreatedParcel(null);
    handleReset();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setSubmitError({
        title: 'Validation Error',
        message: 'Please complete all required fields before registering the parcel.',
        type: 'VALIDATION_ERROR',
      });
      return;
    }

    const isPayOnCollection = formData.payment_timing === 'PAY_ON_COLLECTION';
    const shippingFeeNum = Number(formData.shipping_fee) || 0;
    const codAmountNum = settings.enable_cod ? Number(formData.cod_amount) || 0 : 0;

    const payload = {
      sender_name: formData.sender_name.trim(),
      sender_phone: formData.sender_phone.trim(),
      recipient_name: formData.recipient_name.trim(),
      recipient_phone: formData.recipient_phone.trim(),
      origin: formData.origin.trim(),
      destination: formData.destination.trim(),
      description: formData.description.trim(),
      shipping_fee: shippingFeeNum,
      cod_amount: codAmountNum,
      payment_timing: formData.payment_timing,
      payment_method: isPayOnCollection ? 'UNPAID' : formData.payment_method,
      is_paid: !isPayOnCollection,
      paid_branch: isPayOnCollection
        ? null
        : settings.primary_branch || formData.origin.trim(),
    };

    setIsSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});

    try {
      const created = await createParcel(payload);
      setCreatedParcel(created);
      setIsWaybillOpen(true);
    } catch (err) {
      if (err?.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setSubmitError({
        title:
          err?.type === 'NETWORK_ERROR'
            ? 'Connection Error'
            : err?.type === 'VALIDATION_ERROR'
            ? 'Validation Error'
            : err?.type === 'SERVER_ERROR'
            ? 'Server Error'
            : 'Registration Failed',
        message: err?.message || 'Unable to register parcel. Please try again.',
        type: err?.type || 'CLIENT_ERROR',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (field) =>
    `w-full h-10 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 disabled:opacity-60 ${
      fieldErrors[field]
        ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
        : 'border-slate-200'
    }`;

  if (createdParcel) {
    return (
      <div className="space-y-6">
        <RegistrationSuccessCard
          parcel={createdParcel}
          onRegisterAnother={handleRegisterAnother}
          onOpenWaybill={() => setIsWaybillOpen(true)}
        />
        <WaybillModal
          parcel={createdParcel}
          isOpen={isWaybillOpen}
          onClose={() => setIsWaybillOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Banner */}
      <section className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/parcels"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('register.backToParcels')}</span>
          </Link>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            {t('register.title')}
          </h1>
          <p className="text-sm text-slate-500">
            {t('register.subtitle')}
          </p>
        </div>

        <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
          <PackagePlus className="w-5 h-5" />
        </div>
      </section>

      {/* Error Banner */}
      {submitError && <ApiErrorBanner error={submitError} />}

      {/* Registration Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Sender & Recipient Split Deck */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Sender Details */}
          <div className="bg-surface p-5 sm:p-6 rounded-[8px] border border-border shadow-2xs space-y-4">
            <div className="pb-3 border-b border-border/80 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-primary">{t('register.senderSection')}</h2>
                <p className="text-xs text-text-muted mt-0.5">
                  {t('register.senderSectionSub')}
                </p>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                Step 01
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sender_name"
                className="text-xs font-semibold text-primary block"
              >
                {t('register.senderName')} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <input
                  id="sender_name"
                  name="sender_name"
                  type="text"
                  required
                  maxLength={100}
                  disabled={isSubmitting}
                  value={formData.sender_name}
                  onChange={handleChange('sender_name')}
                  placeholder="e.g., John Doe"
                  className={`${inputClass('sender_name')} pl-9 pr-3`}
                />
              </div>
              {fieldErrors.sender_name && (
                <p className="text-xs text-red-600">{fieldErrors.sender_name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sender_phone"
                className="text-xs font-semibold text-primary block"
              >
                {t('register.senderPhone')} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <input
                  id="sender_phone"
                  name="sender_phone"
                  type="tel"
                  required
                  maxLength={20}
                  disabled={isSubmitting}
                  value={formData.sender_phone}
                  onChange={handleChange('sender_phone')}
                  placeholder="e.g., 677123456"
                  className={`${inputClass('sender_phone')} pl-9 pr-3 font-mono tabular-nums`}
                />
              </div>
              {fieldErrors.sender_phone && (
                <p className="text-xs text-red-600">{fieldErrors.sender_phone}</p>
              )}
            </div>
          </div>

          {/* Recipient Details */}
          <div className="bg-surface p-5 sm:p-6 rounded-[8px] border border-border shadow-2xs space-y-4">
            <div className="pb-3 border-b border-border/80 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-primary">{t('register.recipientSection')}</h2>
                <p className="text-xs text-text-muted mt-0.5">
                  {t('register.recipientSectionSub')}
                </p>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                Step 02
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="recipient_name"
                className="text-xs font-semibold text-primary block"
              >
                {t('register.recipientName')} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <input
                  id="recipient_name"
                  name="recipient_name"
                  type="text"
                  required
                  maxLength={100}
                  disabled={isSubmitting}
                  value={formData.recipient_name}
                  onChange={handleChange('recipient_name')}
                  placeholder="e.g., Mary Jane"
                  className={`${inputClass('recipient_name')} pl-9 pr-3`}
                />
              </div>
              {fieldErrors.recipient_name && (
                <p className="text-xs text-red-600">{fieldErrors.recipient_name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="recipient_phone"
                className="text-xs font-semibold text-primary block"
              >
                {t('register.recipientPhone')} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <input
                  id="recipient_phone"
                  name="recipient_phone"
                  type="tel"
                  required
                  maxLength={20}
                  disabled={isSubmitting}
                  value={formData.recipient_phone}
                  onChange={handleChange('recipient_phone')}
                  placeholder="e.g., 690123456"
                  className={`${inputClass('recipient_phone')} pl-9 pr-3 font-mono tabular-nums`}
                />
              </div>
              {fieldErrors.recipient_phone && (
                <p className="text-xs text-red-600">{fieldErrors.recipient_phone}</p>
              )}
            </div>
          </div>
        </div>

        {/* Route & Parcel Information */}
        <div className="bg-surface p-5 sm:p-6 rounded-[8px] border border-border shadow-2xs space-y-5">
          <div className="pb-3 border-b border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-primary">
                {t('register.routeSection')}
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                {t('register.routeSectionSub')}
              </p>
            </div>
            {(formData.origin.trim() || formData.destination.trim()) && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-xs font-semibold text-[#0F172A] self-start sm:self-auto">
                <span>{formData.origin.trim() || 'Origin'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
                <span>{formData.destination.trim() || 'Destination'}</span>
              </div>
            )}
          </div>

          <datalist id="agency-branch-suggestions">
            {activeBranches.map((branch) => (
              <option key={branch} value={branch} />
            ))}
          </datalist>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="origin" className="text-xs font-semibold text-primary block">
                {t('register.originLabel')} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <input
                  id="origin"
                  name="origin"
                  type="text"
                  list="agency-branch-suggestions"
                  required
                  maxLength={50}
                  disabled={isSubmitting}
                  value={formData.origin}
                  onChange={handleChange('origin')}
                  placeholder={`e.g., ${activeBranches[0] || 'Douala'}`}
                  className={`${inputClass('origin')} pl-9 pr-3`}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeBranches.slice(0, 6).map((city) => (
                  <button
                    key={`origin-${city}`}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, origin: city }));
                      if (fieldErrors.origin) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.origin;
                          return next;
                        });
                      }
                    }}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                      formData.origin.trim().toLowerCase() === city.toLowerCase()
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>
              {fieldErrors.origin && (
                <p className="text-xs text-red-600">{fieldErrors.origin}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="destination"
                className="text-xs font-semibold text-primary block"
              >
                {t('register.destinationLabel')} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-indigo-600 pointer-events-none" />
                <input
                  id="destination"
                  name="destination"
                  type="text"
                  list="agency-branch-suggestions"
                  required
                  maxLength={50}
                  disabled={isSubmitting}
                  value={formData.destination}
                  onChange={handleChange('destination')}
                  placeholder={`e.g., ${activeBranches[1] || 'Bamenda'}`}
                  className={`${inputClass('destination')} pl-9 pr-3`}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeBranches.slice(0, 6).map((city) => (
                  <button
                    key={`dest-${city}`}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, destination: city }));
                      if (fieldErrors.destination) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.destination;
                          return next;
                        });
                      }
                    }}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                      formData.destination.trim().toLowerCase() === city.toLowerCase()
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>
              {fieldErrors.destination && (
                <p className="text-xs text-red-600">{fieldErrors.destination}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="description"
                className="text-xs font-semibold text-primary flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-text-muted" />
                <span>
                  {t('register.descriptionLabel')} <span className="text-red-600">*</span>
                </span>
              </label>
              <span className="text-[11px] font-mono text-text-muted tabular-nums">
                {formData.description.length}/255
              </span>
            </div>
            <textarea
              id="description"
              name="description"
              rows={3}
              required
              maxLength={255}
              disabled={isSubmitting}
              value={formData.description}
              onChange={handleChange('description')}
              placeholder="e.g., Box of clothes and textbooks"
              className={`w-full p-3 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 resize-none disabled:opacity-60 ${
                fieldErrors.description
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-200'
              }`}
            />
            {fieldErrors.description && (
              <p className="text-xs text-red-600">{fieldErrors.description}</p>
            )}
          </div>
        </div>

        {/* Billing & Payment Card */}
        <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-2xs space-y-5">
          <div className="pb-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Billing &amp; Payment
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Record shipping fee, optional Cash on Delivery value, and payment channel
              </p>
            </div>
            <div className="inline-flex items-center gap-2 self-start sm:self-auto">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                Step 03
              </span>
              <span className="font-mono text-xs font-bold text-[#0F172A] bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-lg tabular-nums">
                {formatXaf(
                  (Number(formData.shipping_fee) || 0) +
                    (settings.enable_cod ? Number(formData.cod_amount) || 0 : 0),
                  settings.currency
                )}
              </span>
            </div>
          </div>

          {/* Numeric Fee Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="shipping_fee"
                className="text-xs font-semibold text-[#0F172A] block"
              >
                Shipping Fee ({settings.currency || 'XAF'})
              </label>
              <div className="relative">
                <input
                  id="shipping_fee"
                  name="shipping_fee"
                  type="number"
                  min="0"
                  step="100"
                  disabled={isSubmitting}
                  value={formData.shipping_fee}
                  onChange={handleChange('shipping_fee')}
                  placeholder="e.g., 3000"
                  className={`${inputClass('shipping_fee')} pl-3.5 pr-14 font-mono tabular-nums`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-slate-400 pointer-events-none">
                  {settings.currency || 'XAF'}
                </span>
              </div>
              {fieldErrors.shipping_fee && (
                <p className="text-xs text-red-600">{fieldErrors.shipping_fee}</p>
              )}
            </div>

            {settings.enable_cod && (
              <div className="space-y-1.5">
                <label
                  htmlFor="cod_amount"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Cash on Delivery / Product Value ({settings.currency || 'XAF'}){' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <div className="relative">
                  <input
                    id="cod_amount"
                    name="cod_amount"
                    type="number"
                    min="0"
                    step="100"
                    disabled={isSubmitting}
                    value={formData.cod_amount}
                    onChange={handleChange('cod_amount')}
                    placeholder="e.g., 15000"
                    className={`${inputClass('cod_amount')} pl-3.5 pr-14 font-mono tabular-nums`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-slate-400 pointer-events-none">
                    {settings.currency || 'XAF'}
                  </span>
                </div>
                {fieldErrors.cod_amount && (
                  <p className="text-xs text-red-600">{fieldErrors.cod_amount}</p>
                )}
              </div>
            )}
          </div>

          {/* Payment Timing & Channel */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#0F172A] block">
                Payment Timing
              </span>
              <div
                role="radiogroup"
                aria-label="Payment Timing"
                className="inline-flex w-full p-1 rounded-xl bg-slate-100 border border-slate-200"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={formData.payment_timing === 'PAID_AT_ORIGIN'}
                  disabled={isSubmitting}
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      payment_timing: 'PAID_AT_ORIGIN',
                      payment_method:
                        prev.payment_method === 'UNPAID'
                          ? 'CASH'
                          : prev.payment_method,
                    }))
                  }
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    formData.payment_timing === 'PAID_AT_ORIGIN'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Paid at Origin
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={formData.payment_timing === 'PAY_ON_COLLECTION'}
                  disabled={isSubmitting}
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      payment_timing: 'PAY_ON_COLLECTION',
                      payment_method: 'UNPAID',
                    }))
                  }
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    formData.payment_timing === 'PAY_ON_COLLECTION'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pay on Collection
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F172A]">
                  Payment Channel
                </span>
                {formData.payment_timing === 'PAY_ON_COLLECTION' && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    Unpaid until pickup
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_CHANNELS.map((channel) => {
                  const Icon = channel.icon;
                  const isDisabled =
                    isSubmitting ||
                    formData.payment_timing === 'PAY_ON_COLLECTION';
                  const isSelected =
                    !isDisabled && formData.payment_method === channel.key;

                  return (
                    <button
                      key={channel.key}
                      type="button"
                      disabled={isDisabled}
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          payment_method: channel.key,
                        }))
                      }
                      className={`h-10 px-2 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                        isDisabled
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          : isSelected
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700 ring-1 ring-indigo-500 cursor-pointer'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300 cursor-pointer'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="truncate">{channel.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Form Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-xs text-text-muted">
            Initial status will be set to <strong className="text-primary">REGISTERED</strong> with a unique tracking ID.
          </p>

          <div className="flex items-center gap-2.5 justify-end">
            <button
              type="button"
              onClick={handleReset}
              disabled={isSubmitting}
              className="h-10 px-4 rounded-[4px] bg-surface text-text-main border border-border text-xs font-semibold hover:bg-surface-low transition-colors cursor-pointer disabled:opacity-50"
            >
              {t('register.clearForm')}
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:bg-indigo-500 transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('register.submitting')}</span>
                </>
              ) : (
                <>
                  <PackagePlus className="w-4 h-4" />
                  <span>{t('register.submit')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

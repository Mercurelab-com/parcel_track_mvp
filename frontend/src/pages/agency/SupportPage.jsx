import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  HelpCircle,
  LifeBuoy,
  Loader2,
  MessageCircle,
  PackageCheck,
  PackagePlus,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useAgencySettings } from '../../context/AgencySettingsContext';
import { createSupportTicketApi } from '../../services/settingsService';
import { formatDateTime } from '../../utils/date';

const NEXORA_DEFAULT_WHATSAPP = '237670000000';

const QUICK_START_STEPS = {
  en: [
    {
      step: '01',
      title: 'Register & Issue Waybill',
      description:
        'Open Register Parcel, log sender and recipient contacts, select origin and destination hubs, and issue the generated tracking code (e.g., PT-BAM-8F31A2).',
      icon: PackagePlus,
      accent: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      ctaLabel: 'Open Intake Desk',
      ctaTo: '/parcels/new',
    },
    {
      step: '02',
      title: 'Transit Status Updates',
      description:
        'As the coach departs and reaches the destination branch, advance the parcel sequentially from Registered to In Transit and Arrived with optional manifest notes.',
      icon: Truck,
      accent: 'bg-sky-50 text-sky-600 border-sky-100',
      ctaLabel: 'Manage Manifest',
      ctaTo: '/parcels',
    },
    {
      step: '03',
      title: 'Recipient Verification & Collection',
      description:
        'Verify the recipient phone or ID at the destination counter, collect any applicable CoD fee, and mark the parcel Collected to finalize the audit trail.',
      icon: PackageCheck,
      accent: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      ctaLabel: 'Public Tracking Portal',
      ctaTo: '/track',
    },
  ],
  fr: [
    {
      step: '01',
      title: 'Enregistrer & Émettre le bordereau',
      description:
        "Ouvrez Enregistrer un colis, saisissez l'expéditeur, le destinataire et les agences, puis remettez le code de suivi généré (ex. PT-BAM-8F31A2).",
      icon: PackagePlus,
      accent: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      ctaLabel: 'Ouvrir le guichet',
      ctaTo: '/parcels/new',
    },
    {
      step: '02',
      title: 'Mises à jour de transit',
      description:
        "À chaque étape du trajet, faites progresser le colis séquentiellement d'Enregistré à En transit puis Arrivé en ajoutant une note opérationnelle.",
      icon: Truck,
      accent: 'bg-sky-50 text-sky-600 border-sky-100',
      ctaLabel: 'Voir le manifeste',
      ctaTo: '/parcels',
    },
    {
      step: '03',
      title: 'Vérification & Remise au destinataire',
      description:
        "Vérifiez l'identité du destinataire au guichet d'arrivée, encaissez le paiement à la livraison si activé, et marquez le colis Retiré.",
      icon: PackageCheck,
      accent: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      ctaLabel: 'Portail de suivi public',
      ctaTo: '/track',
    },
  ],
};

const FAQ_ITEMS = {
  en: [
    {
      id: 'lost-code',
      question: 'What if a customer loses their tracking code?',
      answer:
        'Open the Parcels Management manifest and type the sender name, recipient name, or phone number into the search bar. You can immediately locate the consignment, copy its tracking code (PT-...), and share it back with the customer.',
    },
    {
      id: 'cod-collection',
      question: 'How does Cash on Delivery (CoD) collection work at destination desks?',
      answer:
        'When Cash on Delivery is enabled in Agency Settings, destination clerks confirm payment settlement before clicking "Mark as Collected" on the Parcel Details page and can record the payment reference in the optional handover note.',
    },
    {
      id: 'edit-branches',
      question: 'How do I add or edit active branch cities and primary hub name?',
      answer:
        'Navigate to Settings from the left sidebar (or click the operator card at the bottom-left). Under Branches & Active Cities, update your Primary Branch name or add/remove city hubs, then click Save Configuration. Changes update the Register New Parcel form immediately.',
    },
    {
      id: 'share-receipts',
      question: 'How do I print or share tracking receipts with senders and recipients?',
      answer:
        'After registering a parcel, use the Copy Code button on the confirmation card or open the Public Tracking View link (/track?id=PT-...) to send customers a privacy-safe tracking link over WhatsApp without exposing phone numbers publicly.',
    },
  ],
  fr: [
    {
      id: 'lost-code',
      question: 'Que faire si un client perd son code de suivi ?',
      answer:
        "Ouvrez Gestion des colis et saisissez le nom ou le numéro de téléphone de l'expéditeur ou du destinataire dans la barre de recherche. Vous retrouverez le colis instantanément et pourrez copier son code de suivi (PT-...).",
    },
    {
      id: 'cod-collection',
      question: 'Comment fonctionne le paiement à la livraison (CoD) au guichet ?',
      answer:
        "Lorsque l'option CoD est activée dans les Paramètres de l'agence, l'agent à destination confirme l'encaissement avant de cliquer sur « Marquer comme retiré » et peut noter la référence du reçu dans la note de remise.",
    },
    {
      id: 'edit-branches',
      question: 'Comment modifier les villes desservies ou le nom de la succursale ?',
      answer:
        "Accédez à Paramètres dans le menu latéral. Dans la section Agences & Villes actives, modifiez le nom de la succursale principale ou ajoutez/supprimez des villes, puis cliquez sur Enregistrer la configuration.",
    },
    {
      id: 'share-receipts',
      question: 'Comment partager un reçu ou lien de suivi avec les clients ?',
      answer:
        "Après l'enregistrement, cliquez sur Copier le code ou ouvrez le lien de Suivi public (/track?id=PT-...) pour envoyer un lien sécurisé sur WhatsApp sans exposer les numéros de téléphone publiquement.",
    },
  ],
};

const TICKET_CATEGORIES = [
  'Technical Issue',
  'Waybill & Printing',
  'Branch Configuration',
  'Billing & Pilot Plan',
  'Feature Request',
  'General',
];

function sanitizePhoneForWhatsApp(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 8 ? digits : NEXORA_DEFAULT_WHATSAPP;
}

export default function SupportPage() {
  const { settings, t } = useAgencySettings();
  const lang = settings.language === 'fr' ? 'fr' : 'en';

  const steps = QUICK_START_STEPS[lang] || QUICK_START_STEPS.en;
  const faqs = FAQ_ITEMS[lang] || FAQ_ITEMS.en;

  const [openFaqId, setOpenFaqId] = useState(faqs[0]?.id || null);

  const [ticketForm, setTicketForm] = useState({
    agency_name: settings.agency_name || 'ParcelTrack Logistics',
    branch_name: settings.primary_branch || 'Akwa Hub • Douala',
    category: 'Technical Issue',
    subject: '',
    message: '',
    contact_phone: settings.support_phone || '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submittedTicket, setSubmittedTicket] = useState(null);

  // Keep pre-filled agency metadata synced if user hasn't typed custom overrides
  useEffect(() => {
    setTicketForm((prev) => ({
      ...prev,
      agency_name: settings.agency_name || prev.agency_name,
      branch_name: settings.primary_branch || prev.branch_name,
      contact_phone: prev.contact_phone || settings.support_phone || '',
    }));
  }, [settings.agency_name, settings.primary_branch, settings.support_phone]);

  const handleTicketChange = (field) => (e) => {
    setTicketForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (submitError) setSubmitError(null);
  };

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!ticketForm.subject.trim()) {
      setSubmitError('Please enter a short subject for your support request.');
      return;
    }
    if (!ticketForm.message.trim()) {
      setSubmitError('Please describe the issue or question in the message field.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const created = await createSupportTicketApi({
        agency_name: ticketForm.agency_name.trim() || settings.agency_name,
        branch_name: ticketForm.branch_name.trim() || settings.primary_branch,
        category: ticketForm.category,
        subject: ticketForm.subject.trim(),
        message: ticketForm.message.trim(),
        contact_phone: ticketForm.contact_phone.trim() || null,
      });
      setSubmittedTicket(created);
      setTicketForm((prev) => ({
        ...prev,
        subject: '',
        message: '',
      }));
    } catch (err) {
      setSubmitError(
        err?.message || 'Unable to submit support ticket. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappNumber = sanitizePhoneForWhatsApp(settings.support_phone);
  const whatsappPrefill = encodeURIComponent(
    `Hello Nexora Engineering Support, I need assistance with ParcelTrack (${settings.agency_name} - ${settings.primary_branch}).`
  );
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappPrefill}`;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-8">
      {/* Page Header */}
      <section className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100 font-semibold text-[11px] tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
            {t('support.eyebrow')}
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            {t('support.title')}
          </h1>
          <p className="text-sm text-slate-500">{t('support.subtitle')}</p>
        </div>

        <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
          <LifeBuoy className="w-5 h-5" />
        </div>
      </section>

      {/* Section 1: Desk Operator Quick-Start Guide */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              {t('support.guideTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('support.guideSub')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between gap-4 hover:border-indigo-200 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center ${item.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-400">
                      STEP {item.step}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <Link
                  to={item.ctaTo}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
                >
                  <span>{item.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Operational FAQ Accordion */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
          <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center flex-shrink-0">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              {t('support.faqTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('support.faqSub')}
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {faqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div key={faq.id} className="bg-white">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                  className="w-full px-4 sm:px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#0F172A]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-indigo-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 sm:px-5 pb-4 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50/50 border-t border-slate-100">
                    <p className="pt-3">{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Contact Nexora Engineering Support */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Direct WhatsApp Engineering Support Card */}
        <div className="lg:col-span-5 bg-[#0B1120] text-white rounded-xl border border-slate-800 p-5 sm:p-6 shadow-md space-y-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-sky-300 border border-indigo-400/30 text-[11px] font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Nexora Engineering</span>
            </span>
            <h2 className="font-display text-lg font-bold text-white tracking-tight">
              {t('support.contactTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {t('support.contactSub')}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#0F172A] border border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Active Agency</span>
              <span className="font-semibold text-white truncate max-w-[180px]">
                {settings.agency_name}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-slate-400">Primary Hub</span>
              <span className="font-medium text-sky-300 truncate max-w-[180px]">
                {settings.primary_branch}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-slate-400">Waybill Prefix</span>
              <span className="font-mono font-semibold text-indigo-300">
                {settings.waybill_prefix}
              </span>
            </div>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t('support.whatsappCta')}</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Urgent dispatch or branch network outages? Use WhatsApp for direct priority triage with Nexora Solutions engineers.
          </p>
        </div>

        {/* Right Column: In-App Submit Support Ticket Form */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-2xs p-5 sm:p-6 space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="text-base font-bold text-[#0F172A]">
              {t('support.ticketFormTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tickets are logged directly to Nexora Engineering with instant Telegram escalation.
            </p>
          </div>

          {submittedTicket ? (
            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-emerald-900">
                    Support Ticket Submitted
                  </h3>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    Your request has been logged and routed to Nexora Engineering Support.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-emerald-200/80 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Ticket Reference</span>
                  <span className="font-mono font-bold text-[#0F172A]">
                    #SUP-{submittedTicket.id}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Subject</span>
                  <span className="font-semibold text-slate-800 truncate max-w-[240px]">
                    {submittedTicket.subject}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Logged At</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {formatDateTime(submittedTicket.created_at)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSubmittedTicket(null)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Submit Another Ticket</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitTicket} className="space-y-4">
              {submitError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="ticket-category"
                    className="text-xs font-semibold text-[#0F172A] block"
                  >
                    Category
                  </label>
                  <select
                    id="ticket-category"
                    value={ticketForm.category}
                    onChange={handleTicketChange('category')}
                    disabled={isSubmitting}
                    className="w-full h-10 px-3 rounded-lg bg-white text-sm text-slate-900 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
                  >
                    {TICKET_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ticket-phone"
                    className="text-xs font-semibold text-[#0F172A] block"
                  >
                    Contact Phone / WhatsApp
                  </label>
                  <input
                    id="ticket-phone"
                    type="tel"
                    maxLength={30}
                    value={ticketForm.contact_phone}
                    onChange={handleTicketChange('contact_phone')}
                    disabled={isSubmitting}
                    placeholder="+237 677 123 456"
                    className="w-full h-10 px-3.5 rounded-lg bg-white text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ticket-subject"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Subject <span className="text-red-600">*</span>
                </label>
                <input
                  id="ticket-subject"
                  type="text"
                  required
                  maxLength={200}
                  value={ticketForm.subject}
                  onChange={handleTicketChange('subject')}
                  disabled={isSubmitting}
                  placeholder="e.g., Unable to update parcel status at Bamenda desk"
                  className="w-full h-10 px-3.5 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ticket-message"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Details <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="ticket-message"
                  rows={4}
                  required
                  maxLength={4000}
                  value={ticketForm.message}
                  onChange={handleTicketChange('message')}
                  disabled={isSubmitting}
                  placeholder="Describe the issue, affected tracking code(s), or request..."
                  className="w-full p-3 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 resize-none transition-all"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t('support.ticketSubmitting')}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>{t('support.ticketSubmit')}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

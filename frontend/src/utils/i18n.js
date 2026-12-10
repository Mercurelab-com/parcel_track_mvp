const TRANSLATIONS = {
  en: {
    // Navigation & Shell
    'nav.operations': 'Operations',
    'nav.dashboard': 'Dashboard',
    'nav.parcels': 'Parcels',
    'nav.manifests': 'Trip Manifests',
    'nav.reconciliation': 'Reconciliation',
    'nav.registerParcel': 'Register Parcel',
    'nav.trackParcel': 'Track Parcel',
    'nav.settings': 'Settings',
    'nav.helpSupport': 'Help & Support',
    'nav.agencyAdmin': 'Agency Administrator',
    'topbar.searchPlaceholder': 'Search tracking ID...',
    'topbar.dashboardTitle': 'Dashboard',
    'topbar.dashboardSubtitle': 'Monitor and manage your parcel operations.',
    'topbar.parcelsTitle': 'Parcels Management',
    'topbar.parcelsSubtitle': 'Consignment manifest across all inter-city hubs.',
    'topbar.manifestsTitle': 'Trip Manifests',
    'topbar.manifestsSubtitle':
      'Batch load parcels onto coaches, dispatch buses, and confirm arrival.',
    'topbar.reconciliationTitle': 'Cash Reconciliation',
    'topbar.reconciliationSubtitle':
      'Audit daily Cash, MTN MoMo, and Orange Money collections and close branch shifts.',
    'topbar.registerTitle': 'Register Parcel',
    'topbar.registerSubtitle': 'Consignment intake and waybill issuance desk.',
    'topbar.detailsTitle': 'Parcel Details',
    'topbar.detailsSubtitle': 'Real-time custody tracking and lifecycle milestone progression.',
    'topbar.settingsTitle': 'Agency Settings',
    'topbar.settingsSubtitle': 'Configure agency identity, branches, language, and desk alerts.',
    'topbar.supportTitle': 'Help & Support',
    'topbar.supportSubtitle': 'Desk operator quick-start guide, FAQs, and Nexora engineering support.',
    'topbar.defaultTitle': 'Agency Operations',
    'topbar.defaultSubtitle': 'Central inter-city transport logistics portal.',

    // Dashboard
    'dashboard.eyebrow': 'Agency Operations Overview',
    'dashboard.title': 'Agency Dashboard',
    'dashboard.subtitle': 'Live parcel counts and recent consignments across agency branches.',
    'dashboard.refresh': 'Refresh',
    'dashboard.publicTracking': 'Public Tracking',
    'dashboard.registerNew': 'Register New Parcel',
    'dashboard.kpi.total': 'Total Parcels',
    'dashboard.kpi.totalSub': 'All logged consignments',
    'dashboard.kpi.registered': 'Registered',
    'dashboard.kpi.registeredSub': 'Awaiting dispatch',
    'dashboard.kpi.inTransit': 'In Transit',
    'dashboard.kpi.inTransitSub': 'Moving between hubs',
    'dashboard.kpi.arrived': 'Arrived',
    'dashboard.kpi.arrivedSub': 'Ready for collection',
    'dashboard.kpi.collected': 'Collected',
    'dashboard.kpi.collectedSub': 'Completed handovers',
    'dashboard.kpi.revenue': "Today's Revenue",
    'dashboard.kpi.pendingCollection': 'Pending CoD',
    'dashboard.recentTitle': 'Recent Parcels',
    'dashboard.recentSubtitle': 'Latest registered shipments ordered newest first.',
    'dashboard.viewAll': 'View all parcels',
    'dashboard.quickActions': 'Quick Actions',
    'dashboard.quickActionsSub': 'Direct navigation for daily desk operations.',
    'dashboard.statusBreakdown': 'Status Breakdown',
    'dashboard.statusBreakdownSub': 'Share of total parcels by lifecycle stage.',

    // Parcels Page
    'parcels.eyebrow': 'Consignment Manifest',
    'parcels.title': 'Parcels Management',
    'parcels.subtitle': 'Search, filter, and inspect all registered parcels across agency corridors.',
    'parcels.searchPlaceholder':
      'Search by tracking ID, origin, destination, description, sender, or recipient...',
    'parcels.filterAll': 'All',
    'parcels.filterRegistered': 'Registered',
    'parcels.filterInTransit': 'In Transit',
    'parcels.filterArrived': 'Arrived',
    'parcels.filterCollected': 'Collected',

    // Register Parcel Page
    'register.backToParcels': 'Back to Parcels',
    'register.title': 'Register New Parcel',
    'register.subtitle':
      'Record sender, recipient, route, and package contents to issue a tracking code.',
    'register.senderSection': 'Sender Details',
    'register.senderSectionSub': 'Consignor depositing the parcel',
    'register.senderName': 'Sender Full Name',
    'register.senderPhone': 'Sender Phone',
    'register.recipientSection': 'Recipient Details',
    'register.recipientSectionSub': 'Consignee collecting at destination',
    'register.recipientName': 'Recipient Full Name',
    'register.recipientPhone': 'Recipient Phone',
    'register.routeSection': 'Route & Consignment Details',
    'register.routeSectionSub': 'Specify origin branch, destination branch, and package contents',
    'register.originLabel': 'Origin Branch / City',
    'register.destinationLabel': 'Destination Branch / City',
    'register.descriptionLabel': 'Package Description',
    'register.clearForm': 'Clear Form',
    'register.submit': 'Register Parcel',
    'register.submitting': 'Registering Parcel...',

    // Settings Page
    'settings.eyebrow': 'Workspace Configuration',
    'settings.title': 'Agency Settings',
    'settings.subtitle':
      'Customize your agency identity, language, active branch hubs, and operational defaults.',
    'settings.identityTitle': 'Agency Identity & Avatar',
    'settings.identitySub': 'Brand name, logo badge, waybill prefix, and customer support contact.',
    'settings.agencyName': 'Agency Name',
    'settings.avatarLabel': 'Agency Avatar / Logo',
    'settings.uploadLogo': 'Upload Logo',
    'settings.removeLogo': 'Remove',
    'settings.avatarHint': 'PNG, JPG, SVG, or WebP up to 2 MB. Displays in the sidebar header.',
    'settings.waybillPrefix': 'Waybill Prefix',
    'settings.supportPhone': 'Agency Support Phone',
    'settings.regionalTitle': 'Language & Regional Preferences',
    'settings.regionalSub': 'Instant workspace language switching and regional billing defaults.',
    'settings.languageLabel': 'Interface Language',
    'settings.currencyLabel': 'Currency',
    'settings.timezoneLabel': 'Timezone',
    'settings.branchesTitle': 'Branches & Active Cities',
    'settings.branchesSub':
      'Define your primary desk label and valid cities used in parcel intake.',
    'settings.primaryBranch': 'Primary Branch Name',
    'settings.activeCities': 'Active City Hubs',
    'settings.addCityPlaceholder': 'Add a city hub (e.g., Kribi)',
    'settings.addCity': 'Add City',
    'settings.operationsTitle': 'Operations & Alerts',
    'settings.operationsSub': 'Control payment handling and automated customer notifications.',
    'settings.enableCod': 'Enable Cash on Delivery (CoD)',
    'settings.enableCodDesc':
      'Allow clerks to collect shipping fees upon parcel handover at the destination branch.',
    'settings.autoWhatsapp': 'Auto-Send WhatsApp Status Alerts',
    'settings.autoWhatsappDesc':
      'Notify senders and recipients automatically when parcels are dispatched or arrive.',
    'settings.saveButton': 'Save Configuration',
    'settings.saving': 'Saving...',
    'settings.resetChanges': 'Reset',
    'settings.savedToast': 'Agency configuration saved successfully.',
    'settings.savedLocalToast':
      'Saved locally (offline fallback). Changes will sync once the server is reachable.',

    // Support Page
    'support.eyebrow': 'Operator Enablement',
    'support.title': 'Help & Support',
    'support.subtitle':
      'Everything branch clerks need to run smooth daily parcel intake, transit, and handover operations.',
    'support.guideTitle': 'Desk Operator Quick-Start Guide',
    'support.guideSub': 'Standard 3-step custody workflow for every consignment.',
    'support.faqTitle': 'Operational FAQ',
    'support.faqSub': 'Answers to the most frequent branch desk questions.',
    'support.contactTitle': 'Contact Nexora Engineering Support',
    'support.contactSub':
      'Reach our technical team on WhatsApp or open a tracked support ticket.',
    'support.whatsappCta': 'Chat on WhatsApp',
    'support.ticketFormTitle': 'Submit Support Ticket',
    'support.ticketSubmit': 'Submit Support Ticket',
    'support.ticketSubmitting': 'Submitting Ticket...',

    // Trip Manifests Page
    'manifests.eyebrow': 'Fleet Dispatch & Batch Operations',
    'manifests.title': 'Trip Manifests',
    'manifests.subtitle':
      'Group registered parcels onto departing coaches, dispatch in one click, and print driver sheets.',
    'manifests.createNew': 'New Trip Manifest',
    'manifests.filterAll': 'All Manifests',
    'manifests.filterLoading': 'Loading',
    'manifests.filterInTransit': 'In Transit',
    'manifests.filterArrived': 'Arrived',
    'manifests.dispatchBtn': 'Dispatch Bus (Mark All In Transit)',
    'manifests.arriveBtn': 'Confirm Bus Arrival (Mark All Arrived)',
    'manifests.printDriverSheet': 'Print Driver Manifest',

    // Reconciliation Page
    'reconciliation.eyebrow': 'Daily Treasury & Branch Audit',
    'reconciliation.title': 'Daily Cash Reconciliation',
    'reconciliation.subtitle':
      'Compare live system collections across Cash, MTN MoMo, and Orange Money against physical drawer counts.',
    'reconciliation.cashDrawer': 'Cash Drawer',
    'reconciliation.mtnMomo': 'MTN MoMo',
    'reconciliation.orangeMoney': 'Orange Money',
    'reconciliation.pendingCod': 'Pending Collection',
    'reconciliation.closeShiftTitle': 'Close Shift & Audit Cash Drawer',
    'reconciliation.closeShiftSub':
      'Enter counted drawer cash and verified Mobile Money totals to lock an immutable shift audit record.',
    'reconciliation.submitShift': 'Close Shift & Record Audit',
    'reconciliation.historyTitle': 'Shift Audit History',
    'reconciliation.historySub':
      'Immutable record of closed desk shifts and cash variance audits.',
  },
  fr: {
    // Navigation & Shell
    'nav.operations': 'Opérations',
    'nav.dashboard': 'Tableau de bord',
    'nav.parcels': 'Colis',
    'nav.manifests': 'Manifestes de bus',
    'nav.reconciliation': 'Caisse & Clôture',
    'nav.registerParcel': 'Enregistrer un colis',
    'nav.trackParcel': 'Suivre un colis',
    'nav.settings': 'Paramètres',
    'nav.helpSupport': 'Aide & Support',
    'nav.agencyAdmin': "Administrateur d'agence",
    'topbar.searchPlaceholder': 'Rechercher un code de suivi...',
    'topbar.dashboardTitle': 'Tableau de bord',
    'topbar.dashboardSubtitle': 'Supervisez et gérez vos opérations colis.',
    'topbar.parcelsTitle': 'Gestion des colis',
    'topbar.parcelsSubtitle': 'Manifeste des expéditions sur tous les axes interurbains.',
    'topbar.manifestsTitle': 'Manifestes de bus',
    'topbar.manifestsSubtitle':
      "Groupez les colis par départ, expédiez les bus et confirmez l'arrivée.",
    'topbar.reconciliationTitle': 'Caisse & Clôture',
    'topbar.reconciliationSubtitle':
      'Auditez les encaissements Espèces, MTN MoMo et Orange Money et clôturez la caisse.',
    'topbar.registerTitle': 'Enregistrer un colis',
    'topbar.registerSubtitle': 'Guichet de dépôt et émission du bordereau de suivi.',
    'topbar.detailsTitle': 'Détails du colis',
    'topbar.detailsSubtitle': 'Suivi en temps réel et progression du cycle de vie.',
    'topbar.settingsTitle': "Paramètres de l'agence",
    'topbar.settingsSubtitle':
      'Configurez votre identité, langue, agences et alertes opérationnelles.',
    'topbar.supportTitle': 'Aide & Support',
    'topbar.supportSubtitle':
      'Guide rapide opérateur, FAQ et assistance technique Nexora.',
    'topbar.defaultTitle': "Opérations d'agence",
    'topbar.defaultSubtitle': 'Portail central de logistique interurbaine.',

    // Dashboard
    'dashboard.eyebrow': "Vue d'ensemble des opérations",
    'dashboard.title': "Tableau de bord d'agence",
    'dashboard.subtitle': 'Compteurs en direct et colis récents dans vos agences.',
    'dashboard.refresh': 'Actualiser',
    'dashboard.publicTracking': 'Suivi public',
    'dashboard.registerNew': 'Enregistrer un colis',
    'dashboard.kpi.total': 'Total des colis',
    'dashboard.kpi.totalSub': 'Toutes les expéditions enregistrées',
    'dashboard.kpi.registered': 'Enregistrés',
    'dashboard.kpi.registeredSub': 'En attente de départ',
    'dashboard.kpi.inTransit': 'En transit',
    'dashboard.kpi.inTransitSub': 'En route entre agences',
    'dashboard.kpi.arrived': 'Arrivés',
    'dashboard.kpi.arrivedSub': 'Prêts pour le retrait',
    'dashboard.kpi.collected': 'Retirés',
    'dashboard.kpi.collectedSub': 'Remises finalisées',
    'dashboard.kpi.revenue': 'Recettes du jour',
    'dashboard.kpi.pendingCollection': 'CoD en attente',
    'dashboard.recentTitle': 'Colis récents',
    'dashboard.recentSubtitle': 'Dernières expéditions enregistrées, du plus récent au plus ancien.',
    'dashboard.viewAll': 'Voir tous les colis',
    'dashboard.quickActions': 'Actions rapides',
    'dashboard.quickActionsSub': 'Accès direct aux opérations quotidiennes du guichet.',
    'dashboard.statusBreakdown': 'Répartition des statuts',
    'dashboard.statusBreakdownSub': 'Part des colis par étape du cycle de vie.',

    // Parcels Page
    'parcels.eyebrow': 'Manifeste des colis',
    'parcels.title': 'Gestion des colis',
    'parcels.subtitle':
      'Recherchez, filtrez et consultez tous les colis enregistrés sur vos corridors.',
    'parcels.searchPlaceholder':
      'Rechercher par code de suivi, origine, destination, description, expéditeur ou destinataire...',
    'parcels.filterAll': 'Tous',
    'parcels.filterRegistered': 'Enregistrés',
    'parcels.filterInTransit': 'En transit',
    'parcels.filterArrived': 'Arrivés',
    'parcels.filterCollected': 'Retirés',

    // Register Parcel Page
    'register.backToParcels': 'Retour aux colis',
    'register.title': 'Enregistrer un nouveau colis',
    'register.subtitle':
      "Saisissez l'expéditeur, le destinataire, le trajet et le contenu pour générer un code de suivi.",
    'register.senderSection': "Détails de l'expéditeur",
    'register.senderSectionSub': 'Client déposant le colis au guichet',
    'register.senderName': "Nom complet de l'expéditeur",
    'register.senderPhone': "Téléphone de l'expéditeur",
    'register.recipientSection': 'Détails du destinataire',
    'register.recipientSectionSub': "Personne retirant le colis à l'arrivée",
    'register.recipientName': 'Nom complet du destinataire',
    'register.recipientPhone': 'Téléphone du destinataire',
    'register.routeSection': 'Trajet & Détails du colis',
    'register.routeSectionSub': "Indiquez la ville d'origine, la destination et le contenu du colis",
    'register.originLabel': "Agence / Ville d'origine",
    'register.destinationLabel': 'Agence / Ville de destination',
    'register.descriptionLabel': 'Description du colis',
    'register.clearForm': 'Effacer',
    'register.submit': 'Enregistrer le colis',
    'register.submitting': 'Enregistrement...',

    // Settings Page
    'settings.eyebrow': "Configuration de l'espace",
    'settings.title': "Paramètres de l'agence",
    'settings.subtitle':
      "Personnalisez votre identité visuelle, la langue, les villes desservies et les options opérationnelles.",
    'settings.identityTitle': "Identité de l'agence & Logo",
    'settings.identitySub':
      'Nom commercial, logo, préfixe de bordereau et téléphone du support client.',
    'settings.agencyName': "Nom de l'agence",
    'settings.avatarLabel': "Logo / Avatar de l'agence",
    'settings.uploadLogo': 'Importer un logo',
    'settings.removeLogo': 'Supprimer',
    'settings.avatarHint':
      'PNG, JPG, SVG ou WebP jusqu’à 2 Mo. Affiché dans la barre latérale.',
    'settings.waybillPrefix': 'Préfixe de bordereau',
    'settings.supportPhone': 'Téléphone du support',
    'settings.regionalTitle': 'Langue & Préférences régionales',
    'settings.regionalSub':
      "Changement instantané de langue et paramètres régionaux par défaut.",
    'settings.languageLabel': "Langue de l'interface",
    'settings.currencyLabel': 'Devise',
    'settings.timezoneLabel': 'Fuseau horaire',
    'settings.branchesTitle': 'Agences & Villes actives',
    'settings.branchesSub':
      "Définissez votre guichet principal et les villes proposées lors de l'enregistrement.",
    'settings.primaryBranch': 'Nom de la succursale principale',
    'settings.activeCities': 'Villes desservies',
    'settings.addCityPlaceholder': 'Ajouter une ville (ex. Kribi)',
    'settings.addCity': 'Ajouter',
    'settings.operationsTitle': 'Opérations & Alertes',
    'settings.operationsSub':
      'Gérez le paiement à la livraison et les alertes WhatsApp automatiques.',
    'settings.enableCod': 'Activer le paiement à la livraison (CoD)',
    'settings.enableCodDesc':
      'Autoriser les agents à encaisser les frais lors du retrait à destination.',
    'settings.autoWhatsapp': 'Alertes WhatsApp automatiques',
    'settings.autoWhatsappDesc':
      "Informer automatiquement l'expéditeur et le destinataire à l'expédition et à l'arrivée.",
    'settings.saveButton': 'Enregistrer la configuration',
    'settings.saving': 'Enregistrement...',
    'settings.resetChanges': 'Réinitialiser',
    'settings.savedToast': "Configuration de l'agence enregistrée avec succès.",
    'settings.savedLocalToast':
      'Enregistré localement (mode hors ligne). Synchronisation dès que le serveur est disponible.',

    // Support Page
    'support.eyebrow': 'Assistance opérationnelle',
    'support.title': 'Aide & Support',
    'support.subtitle':
      'Guide pratique pour les agents de guichet, questions fréquentes et support technique Nexora.',
    'support.guideTitle': 'Guide rapide opérateur',
    'support.guideSub': 'Procédure standard en 3 étapes pour chaque expédition.',
    'support.faqTitle': 'FAQ opérationnelle',
    'support.faqSub': 'Réponses rapides aux questions courantes au guichet.',
    'support.contactTitle': 'Contacter le support Nexora Engineering',
    'support.contactSub':
      'Écrivez-nous sur WhatsApp ou ouvrez un ticket de support suivi.',
    'support.whatsappCta': 'Discuter sur WhatsApp',
    'support.ticketFormTitle': 'Soumettre un ticket de support',
    'support.ticketSubmit': 'Envoyer le ticket',
    'support.ticketSubmitting': 'Envoi en cours...',

    // Trip Manifests Page
    'manifests.eyebrow': 'Expédition par bus & Lots',
    'manifests.title': 'Manifestes de bus',
    'manifests.subtitle':
      'Chargez les colis enregistrés par départ, expédiez en un clic et imprimez la feuille chauffeur.',
    'manifests.createNew': 'Nouveau manifeste',
    'manifests.filterAll': 'Tous',
    'manifests.filterLoading': 'En chargement',
    'manifests.filterInTransit': 'En transit',
    'manifests.filterArrived': 'Arrivés',
    'manifests.dispatchBtn': 'Expédier le bus (Tout en transit)',
    'manifests.arriveBtn': "Confirmer l'arrivée (Tout arrivé)",
    'manifests.printDriverSheet': 'Imprimer feuille chauffeur',

    // Reconciliation Page
    'reconciliation.eyebrow': 'Trésorerie & Audit de guichet',
    'reconciliation.title': 'Clôture de caisse journalière',
    'reconciliation.subtitle':
      'Comparez les encaissements système (Espèces, MTN MoMo, Orange Money) avec le comptage physique.',
    'reconciliation.cashDrawer': 'Caisse espèces',
    'reconciliation.mtnMomo': 'MTN MoMo',
    'reconciliation.orangeMoney': 'Orange Money',
    'reconciliation.pendingCod': 'Paiements en attente',
    'reconciliation.closeShiftTitle': 'Clôturer la session & Auditer la caisse',
    'reconciliation.closeShiftSub':
      'Saisissez les espèces comptées et le solde Mobile Money vérifié pour enregistrer un audit immuable.',
    'reconciliation.submitShift': 'Clôturer & Enregistrer',
    'reconciliation.historyTitle': 'Historique des clôtures',
    'reconciliation.historySub':
      "Journal immuable des clôtures de caisse et écarts d'agence.",
  },
};

export function createTranslator(language = 'en') {
  const lang = language === 'fr' ? 'fr' : 'en';
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  return (key, fallback = '') => dict[key] ?? TRANSLATIONS.en[key] ?? fallback ?? key;
}

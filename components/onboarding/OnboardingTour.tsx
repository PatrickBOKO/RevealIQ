'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Bell,
  Settings,
  Upload,
  CreditCard,
  TrendingUp,
  X,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  CheckCircle2,
  LucideIcon,
} from 'lucide-react';
import { useTranslation } from '@/contexts/language-context';

interface TourStep {
  id: string;
  icon: LucideIcon;
  color: string;
  bgGradient: string;
}

const TOUR_STORAGE_KEY = 'revealiq-onboarding-complete';

const tourSteps: TourStep[] = [
  { id: 'welcome', icon: Sparkles, color: 'text-indigo-400', bgGradient: 'from-indigo-600 to-purple-700' },
  { id: 'dashboard', icon: LayoutDashboard, color: 'text-blue-400', bgGradient: 'from-blue-600 to-cyan-700' },
  { id: 'pipeline', icon: Briefcase, color: 'text-purple-400', bgGradient: 'from-purple-600 to-pink-700' },
  { id: 'contacts', icon: Users, color: 'text-green-400', bgGradient: 'from-green-600 to-emerald-700' },
  { id: 'followups', icon: Bell, color: 'text-orange-400', bgGradient: 'from-orange-600 to-red-700' },
  { id: 'import', icon: Upload, color: 'text-cyan-400', bgGradient: 'from-cyan-600 to-blue-700' },
  { id: 'billing', icon: CreditCard, color: 'text-pink-400', bgGradient: 'from-pink-600 to-rose-700' },
  { id: 'settings', icon: Settings, color: 'text-slate-300', bgGradient: 'from-slate-600 to-gray-700' },
  { id: 'ready', icon: CheckCircle2, color: 'text-emerald-400', bgGradient: 'from-emerald-600 to-green-700' },
];

const tourContent: Record<string, { en: { title: string; description: string }; fr: { title: string; description: string }; es: { title: string; description: string } }> = {
  welcome: {
    en: { title: 'Welcome to RevealIQ!', description: 'Your all-in-one revenue intelligence platform. Let us give you a quick tour of the key features that will help you close more deals and grow your business.' },
    fr: { title: 'Bienvenue sur RevealIQ !', description: 'Votre plateforme d\'intelligence commerciale tout-en-un. Laissez-nous vous faire un tour rapide des fonctionnalités clés qui vous aideront à conclure plus de deals.' },
    es: { title: '¡Bienvenido a RevealIQ!', description: 'Tu plataforma integral de inteligencia de ingresos. Permítenos darte un recorrido rápido por las funciones clave que te ayudarán a cerrar más tratos.' },
  },
  dashboard: {
    en: { title: 'Dashboard & KPIs', description: 'Get a bird\'s-eye view of your business. Track pipeline value, revenue forecasts, win rates, and key metrics — all updated in real time.' },
    fr: { title: 'Tableau de Bord & KPIs', description: 'Obtenez une vue d\'ensemble de votre activité. Suivez la valeur du pipeline, les prévisions de revenus, les taux de réussite et les métriques clés — en temps réel.' },
    es: { title: 'Panel de Control & KPIs', description: 'Obtén una vista panorámica de tu negocio. Rastrea el valor del pipeline, pronósticos de ingresos, tasas de éxito y métricas clave — todo en tiempo real.' },
  },
  pipeline: {
    en: { title: 'Deal Pipeline', description: 'Manage your sales pipeline with a powerful Kanban board. Drag deals between stages, track progress, and never miss an opportunity.' },
    fr: { title: 'Pipeline de Ventes', description: 'Gérez votre pipeline avec un tableau Kanban puissant. Déplacez les deals entre les étapes, suivez la progression et ne manquez jamais une opportunité.' },
    es: { title: 'Pipeline de Ventas', description: 'Gestiona tu pipeline de ventas con un potente tablero Kanban. Arrastra tratos entre etapas, rastrea el progreso y nunca pierdas una oportunidad.' },
  },
  contacts: {
    en: { title: 'Contacts & WhatsApp', description: 'Manage all your contacts in one place. Reach out instantly via WhatsApp, email, or phone — with one-click actions right from the contact list.' },
    fr: { title: 'Contacts & WhatsApp', description: 'Gérez tous vos contacts en un seul endroit. Contactez-les instantanément via WhatsApp, email ou téléphone — en un clic depuis la liste de contacts.' },
    es: { title: 'Contactos & WhatsApp', description: 'Gestiona todos tus contactos en un solo lugar. Comunícate al instante por WhatsApp, email o teléfono — con acciones de un clic desde la lista.' },
  },
  followups: {
    en: { title: 'Smart Follow-ups', description: 'Never lose a deal due to missed follow-ups. Get intelligent reminders and email notifications to keep your pipeline moving forward.' },
    fr: { title: 'Relances Intelligentes', description: 'Ne perdez jamais un deal à cause d\'un suivi manqué. Recevez des rappels intelligents et des notifications par email pour faire avancer votre pipeline.' },
    es: { title: 'Seguimientos Inteligentes', description: 'Nunca pierdas un trato por seguimientos perdidos. Recibe recordatorios inteligentes y notificaciones por email para mantener tu pipeline en movimiento.' },
  },
  import: {
    en: { title: 'Bulk Data Import', description: 'Import your existing data in seconds. Download CSV templates, follow the quick guide, and get started with your contacts, deals, and organizations instantly.' },
    fr: { title: 'Import en Masse', description: 'Importez vos données existantes en quelques secondes. Téléchargez les modèles CSV, suivez le guide rapide et démarrez avec vos contacts, deals et organisations.' },
    es: { title: 'Importación Masiva', description: 'Importa tus datos existentes en segundos. Descarga plantillas CSV, sigue la guía rápida y comienza con tus contactos, tratos y organizaciones al instante.' },
  },
  billing: {
    en: { title: 'Multi-Currency Billing', description: 'Choose your preferred currency — USD, EUR, ZAR, or CFA. View pricing, manage subscriptions, and apply discount codes — all in your local currency.' },
    fr: { title: 'Facturation Multi-Devises', description: 'Choisissez votre devise — USD, EUR, ZAR ou CFA. Consultez les tarifs, gérez vos abonnements et appliquez des codes de réduction — dans votre devise locale.' },
    es: { title: 'Facturación Multi-Moneda', description: 'Elige tu moneda preferida — USD, EUR, ZAR o CFA. Consulta precios, gestiona suscripciones y aplica códigos de descuento — todo en tu moneda local.' },
  },
  settings: {
    en: { title: 'Settings & Preferences', description: 'Customize your experience. Set your language, currency, notification preferences, WhatsApp number, and manage your profile — all from one place.' },
    fr: { title: 'Paramètres & Préférences', description: 'Personnalisez votre expérience. Définissez votre langue, devise, préférences de notification, numéro WhatsApp et gérez votre profil — en un seul endroit.' },
    es: { title: 'Configuración & Preferencias', description: 'Personaliza tu experiencia. Configura tu idioma, moneda, preferencias de notificación, número de WhatsApp y gestiona tu perfil — todo desde un lugar.' },
  },
  ready: {
    en: { title: 'You\'re All Set!', description: 'You\'re ready to start using RevealIQ. Explore the platform, close more deals, and grow your revenue. We\'re here to help you succeed!' },
    fr: { title: 'Vous Êtes Prêt !', description: 'Vous êtes prêt à utiliser RevealIQ. Explorez la plateforme, concluez plus de deals et augmentez vos revenus. Nous sommes là pour vous aider à réussir !' },
    es: { title: '¡Todo Listo!', description: 'Estás listo para comenzar a usar RevealIQ. Explora la plataforma, cierra más tratos y haz crecer tus ingresos. ¡Estamos aquí para ayudarte a triunfar!' },
  },
};

export default function OnboardingTour() {
  const [isVisible, setIsVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const { language } = useTranslation();

  useEffect(() => {
    const completed = localStorage.getItem(TOUR_STORAGE_KEY);
    if (!completed) {
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const completeTour = useCallback(() => {
    localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    setIsVisible(false);
  }, []);

  const nextStep = useCallback(() => {
    if (currentStep < tourSteps.length - 1) {
      setDirection(1);
      setCurrentStep((prev) => prev + 1);
    } else {
      completeTour();
    }
  }, [currentStep, completeTour]);

  const prevStep = useCallback(() => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep((prev) => prev - 1);
    }
  }, [currentStep]);

  if (!isVisible) return null;

  const step = tourSteps[currentStep];
  const Icon = step.icon;
  const lang = (language as 'en' | 'fr' | 'es') || 'en';
  const content = tourContent[step.id][lang];
  const progress = ((currentStep + 1) / tourSteps.length) * 100;

  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 300 : -300, opacity: 0, scale: 0.9 }),
    center: { x: 0, opacity: 1, scale: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -300 : 300, opacity: 0, scale: 0.9 }),
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={completeTour} />

          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: 40 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 40 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-lg bg-slate-900 rounded-2xl shadow-2xl border border-slate-700/50 overflow-hidden"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${step.bgGradient} opacity-10`} />

            <button
              onClick={completeTour}
              className="absolute top-4 right-4 z-10 p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative p-6 sm:p-8">
              <div className="w-full bg-slate-800 rounded-full h-1.5 mb-8">
                <motion.div
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                />
              </div>

              <AnimatePresence custom={direction} mode="wait">
                <motion.div
                  key={currentStep}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  className="text-center"
                >
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', damping: 15, stiffness: 200, delay: 0.1 }}
                    className={`mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br ${step.bgGradient} flex items-center justify-center mb-6 shadow-lg`}
                  >
                    <Icon className="w-10 h-10 text-white" />
                  </motion.div>

                  <motion.h2
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                    className="text-2xl font-bold text-white mb-3"
                  >
                    {content.title}
                  </motion.h2>

                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 }}
                    className="text-slate-300 text-base leading-relaxed max-w-md mx-auto"
                  >
                    {content.description}
                  </motion.p>
                </motion.div>
              </AnimatePresence>

              <div className="flex justify-center gap-1.5 mt-8 mb-6">
                {tourSteps.map((_, idx) => (
                  <motion.button
                    key={idx}
                    onClick={() => { setDirection(idx > currentStep ? 1 : -1); setCurrentStep(idx); }}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      idx === currentStep ? 'bg-indigo-500 w-6' : idx < currentStep ? 'bg-indigo-500/50 w-2' : 'bg-slate-600 w-2'
                    }`}
                    whileHover={{ scale: 1.3 }}
                    whileTap={{ scale: 0.9 }}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={completeTour}
                  className="text-sm text-slate-500 hover:text-slate-300 transition-colors px-3 py-2"
                >
                  {lang === 'fr' ? 'Passer' : lang === 'es' ? 'Omitir' : 'Skip Tour'}
                </button>

                <div className="flex gap-2">
                  {currentStep > 0 && (
                    <motion.button
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      onClick={prevStep}
                      className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      {lang === 'fr' ? 'Précédent' : lang === 'es' ? 'Anterior' : 'Back'}
                    </motion.button>
                  )}
                  <motion.button
                    onClick={nextStep}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl shadow-lg shadow-indigo-600/25 transition-all"
                  >
                    {currentStep === tourSteps.length - 1
                      ? (lang === 'fr' ? 'Commencer' : lang === 'es' ? 'Empezar' : 'Get Started')
                      : (lang === 'fr' ? 'Suivant' : lang === 'es' ? 'Siguiente' : 'Next')}
                    <ChevronRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>

              <p className="text-center text-xs text-slate-600 mt-4">
                {currentStep + 1} / {tourSteps.length}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
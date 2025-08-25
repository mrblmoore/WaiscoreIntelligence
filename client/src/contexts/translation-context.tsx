import { createContext, useContext, ReactNode } from "react";
import { useLanguage, type LanguageCode } from "@/contexts/language-context";

// Translation keys and content
const translations = {
  en: {
    // Auth page
    "auth.title": "The Animus Project",
    "auth.subtitle": "Professional Cognitive Assessment Platform",
    "auth.getStarted": "Get Started",
    "auth.signInDescription": "Sign in to track your progress or continue as guest",
    "auth.signIn": "Sign In",
    "auth.signUp": "Sign Up", 
    "auth.email": "Email",
    "auth.password": "Password",
    "auth.username": "Username",
    "auth.continueAsGuest": "Continue as Guest",
    "auth.orSignUpWith": "Or sign up with",
    "auth.orSignInWith": "Or sign in with",
    "auth.accountBenefits": "Account Benefits:",
    "auth.benefit1": "Save and track your test scores over time",
    "auth.benefit2": "Compare progress with previous assessments", 
    "auth.benefit3": "Get personalized improvement recommendations",
    "auth.benefit4": "Retake every 30 days to monitor improvement",
    "auth.selectLanguage": "Select Language",
    "auth.enterEmail": "Enter your email",
    "auth.enterPassword": "Enter your password",
    "auth.chooseUsername": "Choose a username", 
    "auth.createPassword": "Create a password (min 6 characters)",
    "auth.createAccount": "Create Account",
    "auth.creatingAccount": "Creating Account...",
    "auth.signingIn": "Signing in...",
    "auth.orContinueWith": "Or continue with",
    
    // Common
    "common.loading": "Loading...",
    "common.next": "Next",
    "common.previous": "Previous", 
    "common.submit": "Submit",
    "common.cancel": "Cancel",
    "common.save": "Save",
    "common.continue": "Continue",
  },
  es: {
    // Auth page
    "auth.title": "El Proyecto Animus",
    "auth.subtitle": "Plataforma de Evaluación Cognitiva Profesional",
    "auth.getStarted": "Comenzar",
    "auth.signInDescription": "Inicia sesión para seguir tu progreso o continúa como invitado",
    "auth.signIn": "Iniciar Sesión",
    "auth.signUp": "Registrarse",
    "auth.email": "Correo Electrónico",
    "auth.password": "Contraseña", 
    "auth.username": "Nombre de Usuario",
    "auth.continueAsGuest": "Continuar como Invitado",
    "auth.orSignUpWith": "O regístrate con",
    "auth.orSignInWith": "O inicia sesión con",
    "auth.accountBenefits": "Beneficios de la Cuenta:",
    "auth.benefit1": "Guarda y rastrea tus puntajes de prueba a lo largo del tiempo",
    "auth.benefit2": "Compara el progreso con evaluaciones anteriores",
    "auth.benefit3": "Recibe recomendaciones de mejora personalizadas",
    "auth.benefit4": "Repite cada 30 días para monitorear la mejora",
    "auth.selectLanguage": "Seleccionar Idioma",
    "auth.enterEmail": "Ingresa tu correo electrónico",
    "auth.enterPassword": "Ingresa tu contraseña",
    "auth.chooseUsername": "Elige un nombre de usuario",
    "auth.createPassword": "Crea una contraseña (mínimo 6 caracteres)",
    "auth.createAccount": "Crear Cuenta",
    "auth.creatingAccount": "Creando Cuenta...",
    "auth.signingIn": "Iniciando sesión...",
    "auth.orContinueWith": "O continúa con",
    
    // Common
    "common.loading": "Cargando...",
    "common.next": "Siguiente",
    "common.previous": "Anterior",
    "common.submit": "Enviar",
    "common.cancel": "Cancelar", 
    "common.save": "Guardar",
    "common.continue": "Continuar",
  },
  hi: {
    // Auth page
    "auth.title": "एनिमस प्रोजेक्ट",
    "auth.subtitle": "व्यावसायिक संज्ञानात्मक मूल्यांकन मंच",
    "auth.getStarted": "शुरू करें",
    "auth.signInDescription": "अपनी प्रगति को ट्रैक करने के लिए साइन इन करें या अतिथि के रूप में जारी रखें",
    "auth.signIn": "साइन इन करें",
    "auth.signUp": "साइन अप करें",
    "auth.email": "ईमेल",
    "auth.password": "पासवर्ड",
    "auth.username": "उपयोगकर्ता नाम",
    "auth.continueAsGuest": "अतिथि के रूप में जारी रखें",
    "auth.orSignUpWith": "या इसके साथ साइन अप करें",
    "auth.orSignInWith": "या इसके साथ साइन इन करें",
    "auth.accountBenefits": "खाता लाभ:",
    "auth.benefit1": "समय के साथ अपने परीक्षा स्कोर सहेजें और ट्रैक करें",
    "auth.benefit2": "पिछले मूल्यांकनों के साथ प्रगति की तुलना करें",
    "auth.benefit3": "व्यक्तिगत सुधार सिफारिशें प्राप्त करें",
    "auth.benefit4": "सुधार की निगरानी के लिए हर 30 दिन में दोबारा लें",
    "auth.selectLanguage": "भाषा चुनें",
    "auth.enterEmail": "अपना ईमेल दर्ज करें",
    "auth.enterPassword": "अपना पासवर्ड दर्ज करें",
    "auth.chooseUsername": "एक उपयोगकर्ता नाम चुनें",
    "auth.createPassword": "एक पासवर्ड बनाएं (न्यूनतम 6 अक्षर)",
    "auth.createAccount": "खाता बनाएं",
    "auth.creatingAccount": "खाता बना रहे हैं...",
    "auth.signingIn": "साइन इन कर रहे हैं...",
    "auth.orContinueWith": "या इसके साथ जारी रखें",
    
    // Common
    "common.loading": "लोड हो रहा है...",
    "common.next": "अगला",
    "common.previous": "पिछला",
    "common.submit": "जमा करें",
    "common.cancel": "रद्द करें",
    "common.save": "सहेजें",
    "common.continue": "जारी रखें",
  },
  pt: {
    // Auth page
    "auth.title": "O Projeto Animus",
    "auth.subtitle": "Plataforma de Avaliação Cognitiva Profissional",
    "auth.getStarted": "Começar",
    "auth.signInDescription": "Faça login para acompanhar seu progresso ou continue como convidado",
    "auth.signIn": "Entrar",
    "auth.signUp": "Cadastrar",
    "auth.email": "E-mail",
    "auth.password": "Senha",
    "auth.username": "Nome de Usuário",
    "auth.continueAsGuest": "Continuar como Convidado",
    "auth.orSignUpWith": "Ou cadastre-se com",
    "auth.orSignInWith": "Ou entre com",
    "auth.accountBenefits": "Benefícios da Conta:",
    "auth.benefit1": "Salve e acompanhe suas pontuações de teste ao longo do tempo",
    "auth.benefit2": "Compare o progresso com avaliações anteriores",
    "auth.benefit3": "Receba recomendações de melhoria personalizadas",
    "auth.benefit4": "Refaça a cada 30 dias para monitorar a melhoria",
    "auth.selectLanguage": "Selecionar Idioma",
    "auth.enterEmail": "Digite seu email",
    "auth.enterPassword": "Digite sua senha",
    "auth.chooseUsername": "Escolha um nome de usuário",
    "auth.createPassword": "Crie uma senha (mínimo 6 caracteres)",
    "auth.createAccount": "Criar Conta",
    "auth.creatingAccount": "Criando Conta...",
    "auth.signingIn": "Entrando...",
    "auth.orContinueWith": "Ou continue com",
    
    // Common
    "common.loading": "Carregando...",
    "common.next": "Próximo",
    "common.previous": "Anterior",
    "common.submit": "Enviar",
    "common.cancel": "Cancelar",
    "common.save": "Salvar", 
    "common.continue": "Continuar",
  },
  zh: {
    // Auth page
    "auth.title": "心灵计划",
    "auth.subtitle": "专业认知评估平台",
    "auth.getStarted": "开始使用",
    "auth.signInDescription": "登录以跟踪您的进度或作为访客继续",
    "auth.signIn": "登录",
    "auth.signUp": "注册",
    "auth.email": "电子邮箱",
    "auth.password": "密码",
    "auth.username": "用户名",
    "auth.continueAsGuest": "作为访客继续",
    "auth.orSignUpWith": "或使用以下方式注册",
    "auth.orSignInWith": "或使用以下方式登录",
    "auth.accountBenefits": "账户优势：",
    "auth.benefit1": "随时间保存和跟踪您的测试分数",
    "auth.benefit2": "与之前的评估比较进度",
    "auth.benefit3": "获得个性化改进建议",
    "auth.benefit4": "每30天重新测试以监控改进",
    "auth.selectLanguage": "选择语言",
    "auth.enterEmail": "输入您的邮箱",
    "auth.enterPassword": "输入您的密码",
    "auth.chooseUsername": "选择用户名",
    "auth.createPassword": "创建密码（至少6个字符）",
    "auth.createAccount": "创建账户",
    "auth.creatingAccount": "正在创建账户...",
    "auth.signingIn": "正在登录...",
    "auth.orContinueWith": "或继续使用",
    
    // Common
    "common.loading": "加载中...",
    "common.next": "下一步",
    "common.previous": "上一步",
    "common.submit": "提交",
    "common.cancel": "取消",
    "common.save": "保存",
    "common.continue": "继续",
  },
  fr: {
    // Auth page
    "auth.title": "Le Projet Animus",
    "auth.subtitle": "Plateforme d'Évaluation Cognitive Professionnelle",
    "auth.getStarted": "Commencer",
    "auth.signInDescription": "Connectez-vous pour suivre vos progrès ou continuez en tant qu'invité",
    "auth.signIn": "Se Connecter",
    "auth.signUp": "S'inscrire",
    "auth.email": "E-mail",
    "auth.password": "Mot de passe",
    "auth.username": "Nom d'utilisateur",
    "auth.continueAsGuest": "Continuer en tant qu'Invité",
    "auth.orSignUpWith": "Ou inscrivez-vous avec",
    "auth.orSignInWith": "Ou connectez-vous avec", 
    "auth.accountBenefits": "Avantages du Compte :",
    "auth.benefit1": "Sauvegardez et suivez vos scores de test dans le temps",
    "auth.benefit2": "Comparez les progrès avec les évaluations précédentes",
    "auth.benefit3": "Recevez des recommandations d'amélioration personnalisées",
    "auth.benefit4": "Reprenez tous les 30 jours pour surveiller l'amélioration",
    "auth.selectLanguage": "Sélectionner la Langue",
    "auth.enterEmail": "Entrez votre email",
    "auth.enterPassword": "Entrez votre mot de passe",
    "auth.chooseUsername": "Choisissez un nom d'utilisateur",
    "auth.createPassword": "Créez un mot de passe (minimum 6 caractères)",
    "auth.createAccount": "Créer un compte",
    "auth.creatingAccount": "Création du compte...",
    "auth.signingIn": "Connexion...",
    "auth.orContinueWith": "Ou continuez avec",
    
    // Common
    "common.loading": "Chargement...",
    "common.next": "Suivant",
    "common.previous": "Précédent",
    "common.submit": "Soumettre",
    "common.cancel": "Annuler",
    "common.save": "Sauvegarder",
    "common.continue": "Continuer",
  },
  de: {
    // Auth page
    "auth.title": "Das Animus-Projekt",
    "auth.subtitle": "Professionelle Kognitive Bewertungsplattform",
    "auth.getStarted": "Loslegen",
    "auth.signInDescription": "Melden Sie sich an, um Ihren Fortschritt zu verfolgen, oder fahren Sie als Gast fort",
    "auth.signIn": "Anmelden",
    "auth.signUp": "Registrieren",
    "auth.email": "E-Mail",
    "auth.password": "Passwort",
    "auth.username": "Benutzername",
    "auth.continueAsGuest": "Als Gast fortfahren",
    "auth.orSignUpWith": "Oder registrieren Sie sich mit",
    "auth.orSignInWith": "Oder melden Sie sich an mit",
    "auth.accountBenefits": "Konto-Vorteile:",
    "auth.benefit1": "Speichern und verfolgen Sie Ihre Testergebnisse im Laufe der Zeit",
    "auth.benefit2": "Vergleichen Sie den Fortschritt mit früheren Bewertungen",
    "auth.benefit3": "Erhalten Sie personalisierte Verbesserungsempfehlungen",
    "auth.benefit4": "Wiederholen Sie alle 30 Tage, um Verbesserungen zu überwachen",
    "auth.selectLanguage": "Sprache auswählen",
    "auth.enterEmail": "E-Mail eingeben",
    "auth.enterPassword": "Passwort eingeben",
    "auth.chooseUsername": "Benutzername wählen",
    "auth.createPassword": "Passwort erstellen (mindestens 6 Zeichen)",
    "auth.createAccount": "Konto erstellen",
    "auth.creatingAccount": "Konto wird erstellt...",
    "auth.signingIn": "Anmelden...",
    "auth.orContinueWith": "Oder fortfahren mit",
    
    // Common  
    "common.loading": "Wird geladen...",
    "common.next": "Weiter",
    "common.previous": "Zurück",
    "common.submit": "Absenden",
    "common.cancel": "Abbrechen",
    "common.save": "Speichern",
    "common.continue": "Fortfahren",
  },
  ar: {
    // Auth page
    "auth.title": "مشروع الأنيما",
    "auth.subtitle": "منصة التقييم المعرفي المهنية",
    "auth.getStarted": "ابدأ",
    "auth.signInDescription": "قم بتسجيل الدخول لتتبع تقدمك أو تابع كضيف",
    "auth.signIn": "تسجيل الدخول",
    "auth.signUp": "إنشاء حساب",
    "auth.email": "البريد الإلكتروني",
    "auth.password": "كلمة المرور",
    "auth.username": "اسم المستخدم",
    "auth.continueAsGuest": "متابعة كضيف",
    "auth.orSignUpWith": "أو أنشئ حسابًا باستخدام",
    "auth.orSignInWith": "أو سجل الدخول باستخدام",
    "auth.accountBenefits": "مزايا الحساب:",
    "auth.benefit1": "احفظ وتتبع نتائج اختبارك عبر الزمن",
    "auth.benefit2": "قارن التقدم مع التقييمات السابقة",
    "auth.benefit3": "احصل على توصيات تحسين شخصية",
    "auth.benefit4": "أعد الاختبار كل 30 يومًا لمراقبة التحسن",
    "auth.selectLanguage": "اختيار اللغة",
    "auth.enterEmail": "أدخل بريدك الإلكتروني",
    "auth.enterPassword": "أدخل كلمة المرور",
    "auth.chooseUsername": "اختر اسم مستخدم",
    "auth.createPassword": "إنشاء كلمة مرور (على الأقل 6 أحرف)",
    "auth.createAccount": "إنشاء حساب",
    "auth.creatingAccount": "جارٍ إنشاء الحساب...",
    "auth.signingIn": "جارٍ تسجيل الدخول...",
    "auth.orContinueWith": "أو استمر باستخدام",
    
    // Common
    "common.loading": "جارٍ التحميل...",
    "common.next": "التالي",
    "common.previous": "السابق",
    "common.submit": "إرسال",
    "common.cancel": "إلغاء",
    "common.save": "حفظ",
    "common.continue": "متابعة",
  },
  sw: {
    // Auth page
    "auth.title": "Mradi wa Animus",
    "auth.subtitle": "Jukwaa la Tathmini ya Utambuzi wa Kitaalamu",
    "auth.getStarted": "Anza",
    "auth.signInDescription": "Ingia ili ufuatilie maendeleo yako au endelea kama mgeni",
    "auth.signIn": "Ingia",
    "auth.signUp": "Jiandikishe",
    "auth.email": "Barua pepe",
    "auth.password": "Nenosiri",
    "auth.username": "Jina la mtumiaji",
    "auth.continueAsGuest": "Endelea kama Mgeni",
    "auth.orSignUpWith": "Au jiandikishe na",
    "auth.orSignInWith": "Au ingia na",
    "auth.accountBenefits": "Faida za Akaunti:",
    "auth.benefit1": "Hifadhi na ufuatilie alama za mtihani wako kwa muda",
    "auth.benefit2": "Linganisha maendeleo na tathmini za awali",
    "auth.benefit3": "Pata mapendekezo ya uimarishaji yanayokufaa",
    "auth.benefit4": "Rudia kila siku 30 kufuatilia uimarishaji",
    "auth.selectLanguage": "Chagua Lugha",
    "auth.enterEmail": "Weka barua pepe yako",
    "auth.enterPassword": "Weka nenosiri lako",
    "auth.chooseUsername": "Chagua jina la mtumiaji",
    "auth.createPassword": "Unda nenosiri (angalau herufi 6)",
    "auth.createAccount": "Unda Akaunti",
    "auth.creatingAccount": "Inaunda Akaunti...",
    "auth.signingIn": "Inaingia...",
    "auth.orContinueWith": "Au endelea na",
    
    // Common
    "common.loading": "Inapakia...",
    "common.next": "Ifuatayo",
    "common.previous": "Iliyotangulia",
    "common.submit": "Wasilisha",
    "common.cancel": "Ghairi",
    "common.save": "Hifadhi",
    "common.continue": "Endelea",
  },
} as const;

type TranslationKey = keyof typeof translations.en;

interface TranslationContextType {
  t: (key: TranslationKey) => string;
  currentLanguage: LanguageCode;
}

const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

interface TranslationProviderProps {
  children: ReactNode;
}

export function TranslationProvider({ children }: TranslationProviderProps) {
  const { currentLanguage } = useLanguage();
  
  const t = (key: TranslationKey): string => {
    const langTranslations = translations[currentLanguage];
    return langTranslations?.[key] || translations.en[key] || key;
  };

  const value: TranslationContextType = {
    t,
    currentLanguage,
  };

  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(TranslationContext);
  if (context === undefined) {
    throw new Error("useTranslation must be used within a TranslationProvider");
  }
  return context;
}
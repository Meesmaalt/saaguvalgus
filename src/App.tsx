import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  Check,
  Copy,
  Volume2,
  VolumeX,
  Lock,
  FileText,
  Eye,
  EyeOff,
  Send,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Menu,
  X,
  ArrowRight
} from 'lucide-react';
import { INITIAL_SITE_CONTENT, INITIAL_PUBLICATIONS } from './data';
import { SiteContent, OrderItem, ContactMessage, PublicationItem } from './types';
import { AdminDashboard } from './AdminDashboard';
import { PublicationsModal } from './PublicationsModal';
import { LegalModal, LegalTab } from './LegalModal';
import { BrandLogo } from './BrandLogo';
import { api } from './api';
import { normalizeDesign, designStyle } from './design';
import { copyText } from './clipboard';
import { SITE_CONTENT_EN, UI_TRANSLATIONS, Language } from './translations';
import { initGA, analytics } from './analytics';

import kairiOjaPhoto from './assets/images/kairi_oja_portrait_1791059785550.jpg';

const ORANGE_BIBLE_PHOTO = '/assets/aistudio/1000106753_7c048bd7.jpg';
const MATTHEW_CARD_PHOTO = '/assets/aistudio/1000106754_2d4a0f8d.jpg';
const JAMES_MAGNET_PHOTO = '/assets/aistudio/1000106755_6e775a48.jpg';

const STORAGE_KEY = 'saaguvalgus_site_content_v11';
const ADMIN_SESSION_KEY = 'saaguvalgus_admin_session_v1';
const LANG_STORAGE_KEY = 'saaguvalgus_lang';

const INITIAL_ORDERS: OrderItem[] = [];
const INITIAL_MESSAGES: ContactMessage[] = [];

const isScriptureParagraph = (trimmed: string) =>
  trimmed.startsWith('“') ||
  trimmed.startsWith('«') ||
  trimmed.startsWith('"') ||
  trimmed.includes('Piibel') ||
  trimmed.includes('Bible') ||
  trimmed.startsWith('Jeesus ütles') ||
  trimmed.startsWith('Jesus said') ||
  trimmed.startsWith('Ma kutsun täna') ||
  trimmed.startsWith('I call heaven') ||
  trimmed.includes('5. Ms') ||
  trimmed.includes('5.Ms') ||
  trimmed.includes('(5 Mos') ||
  trimmed.includes('(5. Mos') ||
  trimmed.includes('(5Ms') ||
  trimmed.includes('(5.Ms') ||
  trimmed.includes('Deuteronomy') ||
  trimmed.includes('Ilm.') ||
  trimmed.includes('(Ilmutuse') ||
  trimmed.includes('Revelation') ||
  trimmed.includes('2. Kr') ||
  trimmed.includes('2 Corinthians') ||
  trimmed.includes('Rm.') ||
  trimmed.includes('(Rm 6:12') ||
  trimmed.includes('(Gl 6:7') ||
  trimmed.includes('(1 Joh 1:9') ||
  trimmed.includes('(Lk 15:7') ||
  trimmed.includes('(Mt 11:28') ||
  trimmed.includes('(Ps 103:2') ||
  trimmed.includes('(Õp 18:21') ||
  trimmed.includes('(Mt 7:26-27') ||
  trimmed.includes('Romans');

const renderAuthorParagraphs = (fullText: string) => {
  if (!fullText) return null;
  const paragraphs = fullText.split(/\n\s*\n/);
  return (
    <div className="reading-prose space-y-5 font-serif text-[1.0625rem] sm:text-[1.125rem] leading-[1.82] text-[#2B2824]">
      {paragraphs.map((p, idx) => {
        const trimmed = p.trim();
        if (!trimmed) return null;
        if (isScriptureParagraph(trimmed)) {
          return (
            <blockquote
              key={idx}
              className="my-7 py-5 border-y border-[#E2DDD3] font-serif italic text-[1.125rem] sm:text-[1.225rem] leading-[1.7] text-[#16472A]"
            >
              {trimmed}
            </blockquote>
          );
        }
        return (
          <p key={idx} className="text-[#2B2824]">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
};

const renderTestimonyParagraphs = (fullStory: string, isExpanded: boolean) => {
  if (!fullStory) return null;
  const rawParagraphs = fullStory.split(/\n\s*\n/).filter((p) => p.trim());
  const visibleParagraphs = isExpanded ? rawParagraphs : rawParagraphs.slice(0, 4);

  return (
    <div className="reading-prose space-y-5 font-serif text-[1.0625rem] sm:text-[1.125rem] leading-[1.84] text-[#2B2824]">
      {visibleParagraphs.map((p, idx) => {
        const trimmed = p.trim();
        if (isScriptureParagraph(trimmed)) {
          return (
            <blockquote
              key={idx}
              className="my-7 py-5 border-y border-[#E2DDD3] font-serif italic text-[1.125rem] sm:text-[1.2rem] leading-[1.7] text-[#16472A]"
            >
              {trimmed}
            </blockquote>
          );
        }
        return (
          <p key={idx} className={idx === 0 ? 'drop-cap text-[#2B2824]' : 'text-[#2B2824]'}>
            {trimmed}
          </p>
        );
      })}
    </div>
  );
};

const PhotoFrame: React.FC<{
  src: string;
  alt: string;
  caption?: string;
  aspectClass?: string;
  objectPositionClass?: string;
  className?: string;
}> = ({
  src,
  alt,
  caption,
  aspectClass = 'aspect-[4/3]',
  objectPositionClass = 'object-center',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={`m-0 ${className}`}>
      <div className={`w-full overflow-hidden bg-[#ECE7DE] border border-[#E2DDD3] ${aspectClass}`}>
        {failed ? (
          <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm font-serif italic text-[#5A5650]">
            {caption || alt}
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`w-full h-full object-cover ${objectPositionClass}`}
          />
        )}
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-[0.8125rem] font-serif italic text-[#5A5650] leading-snug">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'et') return saved;
    } catch {}
    return 'et';
  });

  const t = UI_TRANSLATIONS[lang] || UI_TRANSLATIONS.et;

  const [content, setContent] = useState<SiteContent>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_SITE_CONTENT;
  });

  const activeContent: SiteContent = React.useMemo(() => {
    const active = JSON.parse(JSON.stringify(content)) as SiteContent;

    if (lang === 'en') {
      const enFallback = SITE_CONTENT_EN;
      const enOverrides = content.en || {};

      active.brandName = enOverrides.brandName || enFallback.brandName || active.brandName;
      active.brandTagline = enOverrides.brandTagline || enFallback.brandTagline || active.brandTagline;
      active.heroBadge = enOverrides.heroBadge || enFallback.heroBadge || active.heroBadge;
      active.heroTitle = enOverrides.heroTitle || enFallback.heroTitle || active.heroTitle;
      active.heroHighlight = enOverrides.heroHighlight || enFallback.heroHighlight || active.heroHighlight;
      active.heroDescription = enOverrides.heroDescription || enFallback.heroDescription || active.heroDescription;

      if (active.primaryVerse) {
        const enVerse = enOverrides.primaryVerse || enFallback.primaryVerse || {};
        active.primaryVerse = {
          ...active.primaryVerse,
          ref: enVerse.ref || active.primaryVerse.ref,
          text: enVerse.text || active.primaryVerse.text,
          theme: enVerse.theme || active.primaryVerse.theme
        };
      }

      if (Array.isArray(active.coreVerses)) {
        active.coreVerses = active.coreVerses.map((v, i) => {
          const enVerse = enOverrides.coreVerses?.[i] || enFallback.coreVerses?.[i] || {};
          return {
            ...v,
            ref: enVerse.ref || v.ref,
            text: enVerse.text || v.text,
            theme: enVerse.theme || v.theme
          };
        });
      }

      if (Array.isArray(active.centralQuestions)) {
        active.centralQuestions = active.centralQuestions.map((q, i) => {
          const enQ =
            enOverrides.centralQuestions?.[i] ||
            enFallback.centralQuestions?.find((eq: any) => eq.id === q.id) ||
            enFallback.centralQuestions?.[i] ||
            {};
          return {
            ...q,
            question: enQ.question || q.question,
            fullText: enQ.fullText || q.fullText,
            practicalSteps: enQ.practicalSteps || q.practicalSteps,
            summary: enQ.summary || q.summary,
            tractQuote: enQ.tractQuote || q.tractQuote,
            biblicalAnswer: enQ.biblicalAnswer || q.biblicalAnswer
          };
        });
      }

      active.cleanlinessTitle = enOverrides.cleanlinessTitle || enFallback.cleanlinessTitle || active.cleanlinessTitle;
      active.cleanlinessSubtitle = enOverrides.cleanlinessSubtitle || enFallback.cleanlinessSubtitle || active.cleanlinessSubtitle;
      active.cleanlinessDescription = enOverrides.cleanlinessDescription || enFallback.cleanlinessDescription || active.cleanlinessDescription;
      if (Array.isArray(active.cleanlinessSteps)) {
        active.cleanlinessSteps = active.cleanlinessSteps.map((s, i) => {
          const enStep = enOverrides.cleanlinessSteps?.[i] || enFallback.cleanlinessSteps?.[i] || {};
          return {
            ...s,
            title: enStep.title || s.title,
            desc: enStep.desc || s.desc
          };
        });
      }

      if (active.support) {
        const enSupport = enOverrides.support || enFallback.support || {};
        active.support = {
          ...active.support,
          title: enSupport.title || active.support.title,
          subtitle: enSupport.subtitle || active.support.subtitle,
          description: enSupport.description || active.support.description,
          reference: enSupport.reference || active.support.reference,
          explanation: enSupport.explanation || active.support.explanation,
          supportGoals: enSupport.supportGoals || active.support.supportGoals
        };
      }

      active.salvationPrayerTitle = enOverrides.salvationPrayerTitle || enFallback.salvationPrayerTitle || active.salvationPrayerTitle;
      active.salvationPrayerSubtitle = enOverrides.salvationPrayerSubtitle || enFallback.salvationPrayerSubtitle || active.salvationPrayerSubtitle;
      active.salvationPrayerIntro = enOverrides.salvationPrayerIntro || enFallback.salvationPrayerIntro || active.salvationPrayerIntro;
      active.salvationPrayerText = enOverrides.salvationPrayerText || enFallback.salvationPrayerText || active.salvationPrayerText;

      if (active.lordPrayer) {
        const enPrayer = enOverrides.lordPrayer || enFallback.lordPrayer || {};
        active.lordPrayer = {
          ...active.lordPrayer,
          title: enPrayer.title || active.lordPrayer.title,
          subtitle: enPrayer.subtitle || active.lordPrayer.subtitle,
          intro: enPrayer.intro || active.lordPrayer.intro,
          text: enPrayer.text || active.lordPrayer.text,
          ref: enPrayer.ref || active.lordPrayer.ref
        };
      }

      if (Array.isArray(active.testimonials)) {
        active.testimonials = active.testimonials.map((item, i) => {
          const enT =
            enOverrides.testimonials?.[i] ||
            enFallback.testimonials?.find((et: any) => et.id === item.id) ||
            enFallback.testimonials?.[i] ||
            {};
          return {
            ...item,
            title: enT.title || item.title,
            person: enT.person || item.person,
            summary: enT.summary || item.summary,
            fullStory: enT.fullStory || item.fullStory,
            facebookPageTitle: enT.facebookPageTitle || item.facebookPageTitle
          };
        });
      }
    }

    if (Array.isArray(active.testimonials)) {
      active.testimonials = active.testimonials
        .filter((item) => item.id !== 'vabanemine-esoteerikast' && item.id !== 'ime-ja-tervenemine')
        .map((item) => ({
          ...item,
          facebookUrl:
            !item.facebookUrl || item.facebookUrl === 'https://www.facebook.com/saaguvalgus'
              ? 'https://www.facebook.com/share/1DUothVLCF/'
              : item.facebookUrl,
          image: item.image && !item.image.startsWith('/src/assets/') ? item.image : kairiOjaPhoto
        }));
    }

    return active;
  }, [content, lang]);

  const [orders, setOrders] = useState<OrderItem[]>(INITIAL_ORDERS);
  const [messages, setMessages] = useState<ContactMessage[]>(INITIAL_MESSAGES);
  const [publications, setPublications] = useState<PublicationItem[]>(INITIAL_PUBLICATIONS);
  const [isPublicationsOpen, setIsPublicationsOpen] = useState(() => window.location.hash === '#trukised');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState('');
  const saveQueue = useRef(Promise.resolve());
  const saveRevision = useRef(0);

  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalTab>('privacy');

  const openLegalModal = (tab: LegalTab) => {
    setLegalModalTab(tab);
    setIsLegalModalOpen(true);
  };

  const [activeCentralQuestion, setActiveCentralQuestion] = useState<string>('noidade-selgeltnagijate-vagi');

  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPrayer, setCopiedPrayer] = useState(false);
  const [copiedLordPrayer, setCopiedLordPrayer] = useState(false);
  const [copiedIban, setCopiedIban] = useState(false);
  const [copiedPaypal, setCopiedPaypal] = useState(false);
  const [isTestimonyExpanded, setIsTestimonyExpanded] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSpeakingLordPrayer, setIsSpeakingLordPrayer] = useState(false);
  const [formSent, setFormSent] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSendingForm, setIsSendingForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [actionNotice, setActionNotice] = useState('');

  const [isAdminView, setIsAdminView] = useState(() => typeof window !== 'undefined' && window.location.hash === '#admin');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState(false);
  const [adminAuthErrorMsg, setAdminAuthErrorMsg] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const showNotice = (message: string) => {
    setActionNotice(message);
    setTimeout(() => setActionNotice(''), 3000);
  };

  const handleSetLanguage = (newLang: Language) => {
    setLang(newLang);
    analytics.trackLanguageSwitch(newLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, newLang);
    } catch {}
  };

  useEffect(() => {
    initGA(activeContent.googleAnalyticsId);
  }, [activeContent.googleAnalyticsId]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === 'en'
        ? 'Let There Be Light | Light or darkness?'
        : activeContent.metaTitle || 'Saagu Valgus | Valgus või pimedus?';
    const description = document.querySelector('meta[name="description"]');
    if (description && activeContent.metaDescription) {
      description.setAttribute('content', activeContent.metaDescription);
    }
  }, [lang, activeContent.metaTitle, activeContent.metaDescription]);

  useEffect(() => {
    api.fetchContent().then(setContent).catch(console.error);
    api.fetchPublications().then(setPublications).catch(console.error);

    const token = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (token) {
      api
        .verifySession(token)
        .then((valid) => {
          setIsAdminAuthenticated(valid);
          if (!valid) sessionStorage.removeItem(ADMIN_SESSION_KEY);
        })
        .catch(() => {
          setIsAdminAuthenticated(false);
        });
    }
  }, []);

  useEffect(() => {
    if (!isAdminAuthenticated) return;
    api.fetchOrders().then(setOrders).catch(console.error);
    api.fetchMessages().then(setMessages).catch(console.error);
  }, [isAdminAuthenticated]);

  useEffect(() => {
    const handleHashChange = () => {
      setIsAdminView(window.location.hash === '#admin');
      if (window.location.hash === '#trukised') setIsPublicationsOpen(true);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const openAdmin = () => {
    setIsAdminView(true);
    window.location.hash = '#admin';
  };

  const closeAdmin = () => {
    setIsAdminView(false);
    if (window.location.hash === '#admin') {
      window.history.pushState('', document.title, window.location.pathname + window.location.search);
    }
  };

  const handleAdminLogout = () => {
    setIsAdminAuthenticated(false);
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch (e) {
      console.error('Logout error:', e);
    }
    closeAdmin();
  };

  const handleChangeAdminPassword = async (currentPwd: string, newPwd: string) => {
    try {
      const res = await api.changeAdminPassword(currentPwd, newPwd);
      if (res.success) {
        if (res.token) {
          try {
            sessionStorage.setItem(ADMIN_SESSION_KEY, res.token);
          } catch (e) {
            console.error(e);
          }
        }
        return { success: true };
      }
      return { success: false, error: res.error || 'Parooli muutmine ebaõnnestus' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Ühenduse viga serveriga' };
    }
  };

  const saveContent = (newContent: SiteContent) => {
    setContent(newContent);
    const revision = ++saveRevision.current;
    setSaveStatus('saving');
    saveQueue.current = saveQueue.current
      .catch(() => {})
      .then(async () => {
        if (revision !== saveRevision.current) return;
        try {
          await api.saveContent(newContent);
          if (revision === saveRevision.current) setSaveStatus('saved');
        } catch (error) {
          if (revision === saveRevision.current) {
            setSaveStatus('error');
            setSaveError((error as Error).message);
          }
        }
      });
  };

  const saveOrders = (newOrders: OrderItem[]) => setOrders(newOrders);
  const saveMessages = (newMessages: ContactMessage[]) => setMessages(newMessages);
  const savePublications = (newPubs: PublicationItem[]) => setPublications(newPubs);

  const handleUploadPublication = async (data: {
    title: string;
    author?: string;
    category?: string;
    description?: string;
    pages?: number;
    fileName?: string;
    fileSize?: string;
    pdfBase64?: string;
    contentPages?: any[];
  }) => {
    const created = await api.uploadPublication(data);
    setPublications((prev) => [created, ...prev]);
    return created;
  };

  const handleDeletePublication = async (id: string) => {
    await api.deletePublication(id);
    setPublications((prev) => prev.filter((p) => p.id !== id));
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.message) return;
    setFormError('');
    setIsSendingForm(true);
    analytics.trackContactMessage();
    try {
      const created = await api.createMessage({
        name: formData.name,
        email: formData.email,
        message: formData.message
      });
      setMessages((prev) => [created, ...prev]);
      setFormSent(true);
      setFormData({ name: '', email: '', message: '' });
    } catch (err) {
      setFormError((err as Error).message || 'Sõnumi saatmine ebaõnnestus. Palun proovi uuesti.');
    } finally {
      setIsSendingForm(false);
    }
  };

  const handleResetToDefault = async () => {
    if (window.confirm('Kas oled kindel, et soovid taastada lehe esialgse sisu?')) {
      try {
        const resetContent = await api.resetContent();
        setContent(resetContent);
      } catch (err) {
        showNotice((err as Error).message);
      }
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = adminPasswordInput.trim();
    if (!input) return;

    setIsLoggingIn(true);
    setAdminAuthError(false);
    setAdminAuthErrorMsg('');

    try {
      const res = await api.loginAdmin(input);
      if (res.success) {
        setIsAdminAuthenticated(true);
        setAdminAuthError(false);
        setAdminAuthErrorMsg('');
        if (res.token) {
          try {
            sessionStorage.setItem(ADMIN_SESSION_KEY, res.token);
          } catch (err) {
            console.error(err);
          }
        }
      } else {
        setAdminAuthError(true);
        setAdminAuthErrorMsg(res.error || 'Vale parool!');
      }
    } catch {
      setAdminAuthError(true);
      setAdminAuthErrorMsg('Vale parool!');
    } finally {
      setIsLoggingIn(false);
    }
  };

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const scrollTo = (id: string) => {
    setMobileNavOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCopyEmail = async () => {
    try {
      await copyText(activeContent.contactEmail);
      setCopiedEmail(true);
      analytics.trackBankDetailsCopy('email');
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch (error) {
      showNotice((error as Error).message);
    }
  };

  const handleCopyIban = async () => {
    try {
      await copyText(activeContent.support.iban);
      setCopiedIban(true);
      analytics.trackBankDetailsCopy('iban');
      setTimeout(() => setCopiedIban(false), 2000);
    } catch (error) {
      showNotice((error as Error).message);
    }
  };

  const handleCopyPaypal = async () => {
    try {
      await copyText(activeContent.support.paypalEmail || 'kairioja777@proton.me');
      setCopiedPaypal(true);
      analytics.trackBankDetailsCopy('paypal');
      setTimeout(() => setCopiedPaypal(false), 2000);
    } catch (error) {
      showNotice((error as Error).message);
    }
  };

  const handleCopyPrayer = async () => {
    try {
      await copyText(activeContent.salvationPrayerText);
      setCopiedPrayer(true);
      analytics.trackPrayerCopy('salvation');
      setTimeout(() => setCopiedPrayer(false), 2000);
    } catch (error) {
      showNotice((error as Error).message);
    }
  };

  const handleCopyLordPrayer = async () => {
    try {
      await copyText(activeContent.lordPrayer.text);
      setCopiedLordPrayer(true);
      analytics.trackPrayerCopy('lords_prayer');
      setTimeout(() => setCopiedLordPrayer(false), 2000);
    } catch (error) {
      showNotice((error as Error).message);
    }
  };

  const toggleSpeech = () => {
    if ('speechSynthesis' in window) {
      setIsSpeakingLordPrayer(false);
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      } else {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(activeContent.salvationPrayerText);
        utterance.lang = lang === 'en' ? 'en-US' : 'et-EE';
        utterance.rate = 0.9;
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
        setIsSpeaking(true);
      }
    }
  };

  const toggleSpeechLordPrayer = () => {
    if ('speechSynthesis' in window) {
      setIsSpeaking(false);
      if (isSpeakingLordPrayer) {
        window.speechSynthesis.cancel();
        setIsSpeakingLordPrayer(false);
      } else {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(activeContent.lordPrayer.text);
        utterance.lang = lang === 'en' ? 'en-US' : 'et-EE';
        utterance.rate = 0.9;
        utterance.onend = () => setIsSpeakingLordPrayer(false);
        utterance.onerror = () => setIsSpeakingLordPrayer(false);
        window.speechSynthesis.speak(utterance);
        setIsSpeakingLordPrayer(true);
      }
    }
  };

  const design = normalizeDesign(content.design);

  if (isAdminView) {
    if (!isAdminAuthenticated) {
      return (
        <div className="min-h-screen bg-[#FBF9F5] flex flex-col items-center justify-center p-4">
          <div className="bg-white border border-[#E2DDD3] p-8 sm:p-10 max-w-md w-full space-y-6 text-center">
            <div className="w-11 h-11 bg-[#16472A] text-white flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>

            <div className="space-y-1">
              <h2 className="text-3xl font-editorial font-semibold text-[#1F1D1A]">
                {lang === 'en' ? 'Let There Be Light' : 'Saagu Valgus'}
              </h2>
              <p className="text-xs text-[#5A5650] font-sans">Admin</p>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-4 text-left">
              <div>
                <label className="block text-xs font-medium text-[#1F1D1A] mb-1.5">
                  Admin parool
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Sisesta administraatori parool"
                    value={adminPasswordInput}
                    onChange={(e) => {
                      setAdminPasswordInput(e.target.value);
                      if (adminAuthError) setAdminAuthError(false);
                    }}
                    className="w-full pl-3.5 pr-11 py-2.5 border border-[#D4CEC2] text-sm focus:border-[#16472A] focus:outline-none bg-[#FBF9F5]"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5A5650] hover:text-[#1F1D1A] cursor-pointer"
                    aria-label={showPassword ? 'Peida parool' : 'Näita parooli'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {adminAuthError && (
                  <p role="alert" className="mt-2 text-xs text-red-700">
                    {adminAuthErrorMsg}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-2.5 bg-[#16472A] hover:bg-[#113821] text-white font-medium text-sm transition-colors cursor-pointer"
              >
                {isLoggingIn ? 'Kontrollin...' : 'Logi sisse'}
              </button>
            </form>

            <div className="pt-4 border-t border-[#E2DDD3]">
              <button
                onClick={closeAdmin}
                className="text-xs text-[#5A5650] hover:text-[#16472A] cursor-pointer"
              >
                ← Tagasi lehele
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <AdminDashboard
        content={content}
        saveStatus={saveStatus}
        saveError={saveError}
        onRetrySave={() => saveContent(content)}
        saveContent={saveContent}
        orders={orders}
        saveOrders={saveOrders}
        messages={messages}
        saveMessages={saveMessages}
        publications={publications}
        savePublications={savePublications}
        onUploadPublication={handleUploadPublication}
        onDeletePublication={handleDeletePublication}
        onChangePassword={handleChangeAdminPassword}
        onLogout={handleAdminLogout}
        onClose={closeAdmin}
        onResetToDefault={handleResetToDefault}
      />
    );
  }

  const currentQuestion =
    activeContent.centralQuestions.find((q) => q.id === activeCentralQuestion) ||
    activeContent.centralQuestions[0];

  const primaryVerse = activeContent.primaryVerse;
  const secondaryVerses = (activeContent.coreVerses || []).slice(1);

  return (
    <div
      style={designStyle(design)}
      data-body-font={design.bodyFont}
      data-heading-font={design.headingFont}
      className="min-h-screen bg-[#FBF9F5] text-[#1F1D1A] flex flex-col font-sans selection:bg-[#16472A]/15 selection:text-[#16472A] relative overflow-x-hidden public-site"
    >
      <a href="#kusimused" className="skip-link">
        {lang === 'en' ? 'Skip to content' : 'Liigu sisuni'}
      </a>

      {/* Quiet Editorial Top Bar — 3 clean zones */}
      <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E2DDD3]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-[4.5rem] site-header-inner flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Clean single-line wordmark */}
          <a href="#" className="hover:opacity-80 transition-opacity shrink-0">
            <BrandLogo size="md" />
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label={lang === 'en' ? 'Main navigation' : 'Peamenüü'}
            className="hidden md:flex items-center gap-6 lg:gap-7 text-[0.875rem] font-medium text-[#3F3B36]"
          >
            <button onClick={() => scrollTo('kusimused')} className="nav-link hover:text-[#16472A] cursor-pointer">
              {t.nav.topics}
            </button>
            <button onClick={() => scrollTo('tunnistused')} className="nav-link hover:text-[#16472A] cursor-pointer">
              {t.nav.testimonials}
            </button>
            <button onClick={() => scrollTo('paastepalve')} className="nav-link hover:text-[#16472A] cursor-pointer">
              {t.nav.prayer}
            </button>
            <button onClick={() => scrollTo('toetus')} className="nav-link hover:text-[#16472A] cursor-pointer">
              {t.nav.support}
            </button>
            <button onClick={() => scrollTo('kontakt')} className="nav-link hover:text-[#16472A] cursor-pointer">
              {t.nav.contact}
            </button>
          </nav>

          {/* Zone 3: Language switcher + prominent Warning Tract CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center text-xs text-[#5A5650] gap-1.5 mr-1">
              <button
                onClick={() => handleSetLanguage('et')}
                className={`cursor-pointer whitespace-nowrap px-1 py-0.5 transition-colors ${
                  lang === 'et' ? 'text-[#16472A] font-semibold underline underline-offset-4' : 'hover:text-[#1F1D1A]'
                }`}
              >
                ET
              </button>
              <span aria-hidden="true" className="text-[#C8C1B4]">/</span>
              <button
                onClick={() => handleSetLanguage('en')}
                className={`cursor-pointer whitespace-nowrap px-1 py-0.5 transition-colors ${
                  lang === 'en' ? 'text-[#16472A] font-semibold underline underline-offset-4' : 'hover:text-[#1F1D1A]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              onClick={() => setIsPublicationsOpen(true)}
              className="px-4 py-2 bg-[#16472A] hover:bg-[#113821] text-[#FBF9F5] text-[0.8125rem] sm:text-[0.875rem] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-2"
            >
              <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.nav.publications}</span>
            </button>

            <button
              type="button"
              className="md:hidden mobile-menu-button cursor-pointer"
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-navigation"
              aria-label={lang === 'en' ? 'Menu' : 'Menüü'}
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
            >
              {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <nav
            id="mobile-navigation"
            className="md:hidden mobile-navigation"
            aria-label={lang === 'en' ? 'Navigation' : 'Navigeerimine'}
          >
            <button
              onClick={() => {
                setMobileNavOpen(false);
                setIsPublicationsOpen(true);
              }}
              className="font-medium text-[#16472A] cursor-pointer"
            >
              {t.nav.publications}
            </button>
            {[
              ['kusimused', t.nav.topics],
              ['puhas-kodu', t.nav.cleanHome],
              ['tunnistused', t.nav.testimonials],
              ['paastepalve', t.nav.prayer],
              ['toetus', t.nav.support],
              ['kontakt', t.nav.contact]
            ].map(([id, label]) => (
              <a key={id} href={`#${id}`} onClick={() => setMobileNavOpen(false)}>
                {label}
              </a>
            ))}
            <div className="col-span-2 flex items-center gap-3 pt-2.5 text-xs text-[#5A5650]">
              <button
                onClick={() => handleSetLanguage('et')}
                className={`border-0 py-1 cursor-pointer ${lang === 'et' ? 'text-[#16472A] font-semibold underline underline-offset-4' : ''}`}
              >
                Eesti
              </button>
              <span aria-hidden="true" className="text-[#C8C1B4]">/</span>
              <button
                onClick={() => handleSetLanguage('en')}
                className={`border-0 py-1 cursor-pointer ${lang === 'en' ? 'text-[#16472A] font-semibold underline underline-offset-4' : ''}`}
              >
                English
              </button>
            </div>
          </nav>
        )}
      </header>

      {actionNotice && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1F1D1A] text-[#FBF9F5] px-5 py-2.5 text-sm shadow-sm"
        >
          {actionNotice}
        </div>
      )}

      <main className="flex-1">
        {/* HERO + 3 CORE QUESTIONS */}
        <section id="kusimused" className="site-hero bg-[#FBF9F5] border-b border-[#E2DDD3]">
          <div className="site-container max-w-6xl mx-auto px-5 sm:px-8">
            {/* Quiet centered editorial masthead — no automatic prefix label */}
            <div className="max-w-3xl mx-auto text-center pb-12 sm:pb-16 space-y-6">
              <h1 className="font-editorial font-medium text-[#1F1D1A] tracking-[-0.02em] leading-[1.06]">
                {activeContent.heroTitle}{' '}
                <span className="italic text-[#16472A]">{activeContent.heroHighlight}</span>
              </h1>
              <p className="font-serif text-[1.0625rem] sm:text-[1.1875rem] leading-[1.78] text-[#45413B] max-w-[58ch] mx-auto">
                {activeContent.heroDescription}
              </p>
            </div>

            {/* 3 Core Questions Selector — clean broadsheet columns, no numbers, no "Põhiküsimus" labels */}
            <div className="border-t border-[#1F1D1A]/15 pt-8 sm:pt-10">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-6">
                <h2 className="font-editorial text-2xl sm:text-[1.85rem] font-semibold text-[#1F1D1A]">
                  {lang === 'en' ? 'Three core questions' : 'Kolm põhiküsimust'}
                </h2>
                <p className="text-[0.8125rem] text-[#5A5650] font-sans">
                  {lang === 'en' ? 'Select a question to read the full answer below' : 'Vali küsimus vastuse lugemiseks'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 border-y border-[#E2DDD3] md:divide-x divide-y md:divide-y-0 divide-[#E2DDD3]">
                {activeContent.centralQuestions.map((q) => {
                  const isSelected = activeCentralQuestion === q.id;
                  return (
                    <button
                      key={q.id}
                      aria-pressed={isSelected}
                      aria-controls="question-answer"
                      onClick={() => setActiveCentralQuestion(q.id)}
                      className={`group text-left py-7 sm:py-8 md:px-7 first:md:pl-0 last:md:pr-0 transition-colors cursor-pointer flex flex-col justify-between gap-6 relative ${
                        isSelected
                          ? 'text-[#1F1D1A]'
                          : 'text-[#5A5650] hover:text-[#1F1D1A]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`hidden md:block absolute left-0 right-0 bottom-0 h-[2px] transition-opacity ${
                          isSelected ? 'bg-[#16472A] opacity-100' : 'opacity-0'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`md:hidden inline-block w-8 h-[2px] ${
                          isSelected ? 'bg-[#16472A]' : 'bg-transparent'
                        }`}
                      />
                      <h3
                        className={`font-serif text-[1.0625rem] sm:text-[1.125rem] leading-[1.45] ${
                          isSelected ? 'font-semibold text-[#16472A]' : 'font-normal text-[#35322D]'
                        }`}
                      >
                        {q.question}
                      </h3>
                      <span
                        className={`text-[0.8125rem] font-sans inline-flex items-center gap-1.5 transition-colors ${
                          isSelected
                            ? 'text-[#16472A] font-medium'
                            : 'text-[#6A655E] group-hover:text-[#16472A]'
                        }`}
                      >
                        <span>{isSelected ? (lang === 'en' ? 'Reading' : 'Loed praegu') : (lang === 'en' ? 'Read answer' : 'Loe vastust')}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Clean Full Answer Reader — no "Põhiküsimus 01." or "Vaimulik tõde & Piibellik vastus" */}
              {currentQuestion && (
                <article
                  id="question-answer"
                  className="py-12 sm:py-16 border-b border-[#E2DDD3]"
                >
                  <div className="max-w-[68ch] mx-auto space-y-8 text-left">
                    <h3 className="font-editorial text-3xl sm:text-[2.35rem] font-semibold text-[#1F1D1A] leading-[1.18]">
                      {currentQuestion.question}
                    </h3>

                    {renderAuthorParagraphs(currentQuestion.fullText)}

                    {currentQuestion.id === 'jooga-tegelik-olemus' && (
                      <div className="pt-2">
                        <a
                          href="https://www.facebook.com/share/v/1C2nsJErpn/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 border-b border-[#16472A] pb-1 text-[0.9375rem] font-serif text-[#16472A] hover:opacity-75 transition-opacity"
                        >
                          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {lang === 'en' ? 'Watch the video on Facebook' : 'Vaata videot Facebookis'}
                          </span>
                        </a>
                      </div>
                    )}

                    {currentQuestion.practicalSteps && currentQuestion.practicalSteps.length > 0 && (
                      <div className="pt-8 border-t border-[#E2DDD3] space-y-4">
                        <h4 className="font-editorial text-xl sm:text-2xl font-semibold text-[#16472A]">
                          {t.questions.practicalSteps}
                        </h4>
                        <ol className="space-y-3 font-serif text-[1rem] sm:text-[1.0625rem] leading-[1.68] text-[#2B2824]">
                          {currentQuestion.practicalSteps.map((step, i) => (
                            <li key={i} className="flex items-baseline gap-4">
                              <span className="font-editorial text-lg font-semibold text-[#516B54] tabular-nums shrink-0">
                                {i + 1}.
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                </article>
              )}
            </div>

            {/* Scripture & Orange Bible Photo Spread */}
            <div className="pt-12 sm:pt-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-6 space-y-8 text-left">
                {primaryVerse && (
                  <div className="space-y-3">
                    <p className="font-editorial text-3xl sm:text-[2.15rem] font-medium italic text-[#1F1D1A] leading-[1.28]">
                      «{primaryVerse.text}»
                    </p>
                    <p className="text-[0.8125rem] font-sans text-[#5A5650]">
                      {primaryVerse.ref}
                    </p>
                  </div>
                )}

                {secondaryVerses.length > 0 && (
                  <div className="border-t border-[#E2DDD3] pt-7 grid grid-cols-1 sm:grid-cols-2 gap-7">
                    {secondaryVerses.map((v, i) => (
                      <div key={i} className="space-y-2">
                        <p className="font-serif italic text-[0.9375rem] leading-[1.65] text-[#2B2824]">
                          «{v.text}»
                        </p>
                        <p className="text-[0.75rem] font-sans text-[#5A5650]">
                          {v.ref}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-6">
                <PhotoFrame
                  src={ORANGE_BIBLE_PHOTO}
                  alt={
                    lang === 'en'
                      ? 'Orange cloth-bound Bible with golden cross on a woven mat'
                      : 'Oranžide kaante ja kuldse ristiga Piibel laual'
                  }
                  caption={
                    lang === 'en'
                      ? '“And it shall come to pass that whoever calls on the name of the Lord shall be saved.” — Joel 2:32'
                      : '«Ja sünnib, et igaüks, kes hüüab appi Issanda nime, pääseb.» — Joeli 3:5'
                  }
                  aspectClass="aspect-[4/3]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* CLEAN HOME SECTION + James 3:18 blossom photo */}
        <section id="puhas-kodu" className="bg-[#FFFFFF] border-b border-[#E2DDD3]">
          <div className="site-container max-w-6xl mx-auto px-5 sm:px-8 space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-7 space-y-6 text-left">
                <h2 className="font-editorial text-4xl sm:text-[2.75rem] font-semibold text-[#1F1D1A] leading-[1.12]">
                  {activeContent.cleanlinessTitle}
                </h2>
                <p className="font-serif text-[1.0625rem] leading-[1.8] text-[#2B2824] max-w-[60ch]">
                  {activeContent.cleanlinessDescription}
                </p>

                <blockquote className="py-5 border-y border-[#E2DDD3] space-y-2 max-w-[60ch]">
                  <p className="font-serif italic text-[1.0625rem] leading-[1.72] text-[#16472A]">
                    {lang === 'en'
                      ? '“You shall burn the carved images of their gods with fire; you shall not covet the silver or gold that is on them, nor take it for yourselves, lest you be snared by it; for it is an abomination to the Lord your God. Nor shall you bring an abomination into your house, lest you be doomed to destruction like it.”'
                      : '«Nende jumalakujud põletage tules; ära himusta hõbedat ja kulda nende pealt ja ära võta seda enesele, et sind sellega ei võrgutataks, sest see on jäledus Issandale, su Jumalale! Ära vii niisugust jäledust oma kotta, et sinagi ei saaks neetuks nagu see; sa pead seda ülimalt põlgama ja jälestama, sest see on neetud asi!»'}
                  </p>
                  <cite className="block not-italic text-[0.8125rem] font-sans text-[#5A5650]">
                    {lang === 'en' ? 'Deuteronomy 7:25–26' : '5. Moosese 7:25–26'}
                  </cite>
                </blockquote>
              </div>

              <div className="lg:col-span-5">
                <PhotoFrame
                  src={JAMES_MAGNET_PHOTO}
                  alt={
                    lang === 'en'
                      ? 'Card with blossoms and Estonian Bible verse James 3:18'
                      : 'Piiblisalmiga kaart: Rahutegijaile külvatakse rahus õiguse vilja. Jk 3:18'
                  }
                  caption={
                    lang === 'en'
                      ? '“Now the fruit of righteousness is sown in peace by those who make peace.” — James 3:18'
                      : '«Rahutegijaile külvatakse rahus õiguse vilja.» — Jk 3:18'
                  }
                  aspectClass="aspect-[4/3]"
                />
              </div>
            </div>

            {/* 4 Practical Steps on hairline grid */}
            <div className="border-t border-[#E2DDD3] pt-10">
              <h3 className="font-editorial text-2xl sm:text-[1.8rem] font-semibold text-[#1F1D1A] mb-8">
                {lang === 'en' ? 'Practical steps' : 'Praktilised sammud'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
                {activeContent.cleanlinessSteps.map((step, idx) => (
                  <div key={idx} className="space-y-2.5 text-left border-t border-[#16472A]/25 pt-5">
                    <span className="font-editorial text-2xl font-medium text-[#516B54] tabular-nums block">
                      {idx + 1}.
                    </span>
                    <h4 className="font-serif text-[1.0625rem] font-semibold text-[#1F1D1A] leading-snug">
                      {step.title}
                    </h4>
                    <p className="font-serif text-[0.9375rem] leading-[1.68] text-[#45413B]">
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS */}
        <section id="tunnistused" className="bg-[#FBF9F5] border-b border-[#E2DDD3]">
          <div className="site-container max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1F1D1A]/15 pb-7">
              <div className="space-y-2 max-w-2xl">
                <h2 className="font-editorial text-4xl sm:text-[2.85rem] font-semibold text-[#1F1D1A] leading-[1.1]">
                  {t.testimonials.title}
                </h2>
                <p className="font-serif text-[1.0625rem] text-[#45413B]">
                  {t.testimonials.subtitle}
                </p>
              </div>
            </div>

            {activeContent.testimonials.map((test) => (
              <article key={test.id} className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start text-left">
                {/* Author column */}
                <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
                  {test.image && (
                    <div className="w-full max-w-[280px] aspect-[4/5] overflow-hidden bg-[#ECE7DE] border border-[#E2DDD3]">
                      <img
                        src={test.image}
                        alt={test.person}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[0.8125rem] text-[#5A5650] font-sans">
                      <span>
                        {test.type === 'vabanemine'
                          ? lang === 'en' ? 'Deliverance' : 'Vabanemislugu'
                          : lang === 'en' ? 'Healing' : 'Tervenemine'}
                      </span>
                      {test.date && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{test.date}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-editorial text-3xl font-semibold text-[#1F1D1A]">
                      {test.person}
                    </h3>
                  </div>

                  {test.facebookUrl && (
                    <a
                      href={test.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 border-b border-[#16472A] pb-1 text-[0.875rem] font-sans text-[#16472A] hover:opacity-75 transition-opacity"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{test.facebookPageTitle || 'Facebook'}</span>
                    </a>
                  )}
                </div>

                {/* Reading column */}
                <div className="lg:col-span-8 space-y-7">
                  <h3 className="font-editorial text-3xl sm:text-[2.25rem] font-semibold text-[#1F1D1A] leading-[1.18]">
                    {test.title}
                  </h3>

                  {test.summary && (
                    <blockquote className="py-5 border-y border-[#E2DDD3] font-serif italic text-[1.125rem] sm:text-[1.225rem] leading-[1.7] text-[#16472A]">
                      «{test.summary}»
                    </blockquote>
                  )}

                  <div className="relative">
                    {renderTestimonyParagraphs(test.fullStory || '', isTestimonyExpanded)}
                    {!isTestimonyExpanded && (
                      <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-[#FBF9F5] via-[#FBF9F5]/90 to-transparent pointer-events-none" />
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={() => {
                        if (isTestimonyExpanded) {
                          setIsTestimonyExpanded(false);
                          const el = document.getElementById('tunnistused');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        } else {
                          setIsTestimonyExpanded(true);
                          analytics.trackTestimonyExpand(test.person);
                        }
                      }}
                      className="px-6 py-3 bg-[#16472A] hover:bg-[#113821] text-[#FBF9F5] font-sans text-sm font-medium transition-colors cursor-pointer inline-flex items-center gap-2.5"
                    >
                      {isTestimonyExpanded ? (
                        <>
                          <ChevronUp className="w-4 h-4" aria-hidden="true" />
                          <span>{lang === 'en' ? 'Close testimony' : 'Sulge tunnistus'}</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4" aria-hidden="true" />
                          <span>{lang === 'en' ? 'Read full testimony' : 'Loe kogu tunnistust'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            ))}

            {/* Share your testimony invitation — exact wording: "Kirjuta meile" */}
            <div className="border-t border-[#E2DDD3] pt-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-2xl text-left">
                <h4 className="font-editorial text-2xl sm:text-[1.9rem] font-semibold text-[#1F1D1A]">
                  {lang === 'en'
                    ? 'Do you have a story of the living God\'s work?'
                    : 'Kas sul on oma lugu elava Jumala tööst?'}
                </h4>
                <p className="font-serif text-[1rem] text-[#45413B] leading-relaxed">
                  {lang === 'en'
                    ? 'Write to us and share your testimony to encourage others and bear witness to the truth.'
                    : 'Kirjuta meile ja jaga oma tunnistust teiste inimeste julgustuseks ning tõe tunnistuseks.'}
                </p>
              </div>
              <button
                onClick={() => scrollTo('kontakt')}
                className="px-6 py-3 border border-[#16472A] text-[#16472A] hover:bg-[#16472A] hover:text-[#FBF9F5] font-sans text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {lang === 'en' ? 'Send your testimony' : 'Saada oma tunnistus'}
              </button>
            </div>
          </div>
        </section>

        {/* WARNING TRACT SECTION — prominent, calm PDF download feature */}
        <section id="trukis" className="bg-[#F3EFE8] border-b border-[#E2DDD3]">
          <div className="site-container max-w-6xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-2.5 max-w-2xl text-left">
              <p className="text-[0.8125rem] font-sans text-[#5A5650]">
                {t.publicationsBanner.sub}
              </p>
              <h2 className="font-editorial text-4xl sm:text-[2.6rem] font-semibold text-[#1F1D1A] leading-[1.12]">
                {t.publicationsBanner.title}
              </h2>
              <p className="font-serif text-[1.0625rem] leading-[1.75] text-[#35322D]">
                {t.publicationsBanner.desc}
              </p>
            </div>

            <button
              onClick={() => setIsPublicationsOpen(true)}
              className="px-7 py-3.5 bg-[#16472A] hover:bg-[#113821] text-[#FBF9F5] font-sans text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2.5"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.publicationsBanner.openBtn}</span>
            </button>
          </div>
        </section>

        {/* SALVATION PRAYER & LORD'S PRAYER + Matthew 6:34 card photo */}
        <section id="paastepalve" className="bg-[#FFFFFF] border-b border-[#E2DDD3]">
          <div className="site-container max-w-6xl mx-auto px-5 sm:px-8 space-y-16">
            {/* Salvation Prayer */}
            <div className="max-w-[68ch] mx-auto space-y-7 text-left">
              <div className="space-y-2">
                <h2 className="font-editorial text-4xl sm:text-[2.85rem] font-semibold text-[#1F1D1A] leading-[1.1]">
                  {activeContent.salvationPrayerTitle}
                </h2>
                <p className="font-serif italic text-[1.0625rem] text-[#5A5650]">
                  {activeContent.salvationPrayerIntro}
                </p>
              </div>

              <div className="py-7 border-y border-[#E2DDD3] font-serif text-[1.0625rem] sm:text-[1.125rem] leading-[1.85] text-[#1F1D1A] whitespace-pre-line">
                {activeContent.salvationPrayerText}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  onClick={toggleSpeech}
                  className="px-5 py-2.5 bg-[#16472A] hover:bg-[#113821] text-[#FBF9F5] text-sm font-sans font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>
                    {isSpeaking
                      ? lang === 'en' ? 'Stop audio' : 'Peata heli'
                      : lang === 'en' ? 'Listen to prayer' : 'Kuula palvet'}
                  </span>
                </button>

                <button
                  onClick={handleCopyPrayer}
                  className="px-5 py-2.5 border border-[#D4CEC2] hover:border-[#16472A] text-[#1F1D1A] hover:text-[#16472A] text-sm font-sans font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  {copiedPrayer ? <Check className="w-4 h-4 text-[#16472A]" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedPrayer ? t.salvation.copied : t.salvation.copyPrayer}</span>
                </button>
              </div>

              <div className="pt-8 border-t border-[#E2DDD3] space-y-5">
                <h3 className="font-editorial text-2xl font-semibold text-[#1F1D1A]">
                  {t.salvation.nextStepsTitle}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {activeContent.salvationPrayerNextSteps.map((s, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <span className="font-sans text-[0.875rem] font-semibold text-[#16472A] block">
                        {s.title}
                      </span>
                      <p className="font-serif text-[0.9375rem] leading-[1.65] text-[#45413B]">
                        {s.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Lord's Prayer paired with Matthew 6:34 poppy card photo */}
            <div className="border-t border-[#E2DDD3] pt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-7 space-y-6 text-left">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-editorial text-3xl sm:text-[2.25rem] font-semibold text-[#1F1D1A]">
                      {activeContent.lordPrayer.title}
                    </h3>
                    <p className="text-[0.8125rem] font-sans text-[#5A5650]">
                      {t.lordPrayer.badge} · {activeContent.lordPrayer.ref}
                    </p>
                  </div>
                  <button
                    onClick={toggleSpeechLordPrayer}
                    className="p-2.5 border border-[#D4CEC2] text-[#16472A] hover:border-[#16472A] transition-colors cursor-pointer shrink-0"
                    aria-label={isSpeakingLordPrayer ? 'Peata heli' : 'Kuula Meie Isa palvet'}
                  >
                    {isSpeakingLordPrayer ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>

                <blockquote className="py-5 border-y border-[#E2DDD3] font-serif italic text-[1.125rem] sm:text-[1.25rem] leading-[1.82] text-[#1F1D1A] whitespace-pre-line">
                  {activeContent.lordPrayer.text}
                </blockquote>

                <button
                  onClick={handleCopyLordPrayer}
                  className="text-sm font-sans font-medium text-[#16472A] border-b border-[#16472A] pb-0.5 hover:opacity-75 transition-opacity cursor-pointer inline-flex items-center gap-1.5"
                >
                  {copiedLordPrayer ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLordPrayer ? t.salvation.copied : lang === 'en' ? 'Copy prayer' : 'Kopeeri palve'}</span>
                </button>
              </div>

              <div className="lg:col-span-5">
                <PhotoFrame
                  src={MATTHEW_CARD_PHOTO}
                  alt={
                    lang === 'en'
                      ? 'Poppy card with Estonian Bible verse Matthew 6:34'
                      : 'Moonidega kaart piiblisalmiga: Ärge siis olge mures homse pärast, sest küll homne päev muretseb enese eest. Matteuse 6:34'
                  }
                  caption={
                    lang === 'en'
                      ? '“Therefore do not worry about tomorrow, for tomorrow will worry about its own things.” — Matthew 6:34'
                      : '«Ärge siis olge mures homse pärast, sest küll homne päev muretseb enese eest.» — Matteuse 6:34'
                  }
                  aspectClass="aspect-[4/3]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* SUPPORT SECTION — clean institutional ledger */}
        <section id="toetus" className="bg-[#F3EFE8] border-b border-[#E2DDD3]">
          <div className="site-container max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-3 text-left">
              <h2 className="font-editorial text-3xl sm:text-[2.25rem] font-semibold text-[#1F1D1A] leading-[1.18]">
                {lang === 'en'
                  ? 'If this website has been a blessing to You, You may support its work here:'
                  : 'Kui see lehekülg on olnud Sulle õnnistuseks, saad selle toimimist toetada nii:'}
              </h2>
            </div>

            <div className="lg:col-span-7 border-t border-[#1F1D1A]/20 divide-y divide-[#D6CFC2] text-left">
              <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-[0.8125rem] font-sans text-[#5A5650]">
                  {lang === 'en' ? 'Recipient' : 'Saaja'}
                </span>
                <span className="font-serif text-lg font-medium text-[#1F1D1A]">
                  {activeContent.support.recipientName || 'Kairi Oja'}
                </span>
              </div>

              <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[0.8125rem] font-sans text-[#5A5650] block">
                    {lang === 'en' ? 'Bank account (IBAN)' : 'Pangakonto (IBAN)'} · {activeContent.support.bankName || 'LHV Pank'}
                  </span>
                  <span className="font-serif text-lg sm:text-xl text-[#16472A] tabular-nums tracking-wide">
                    {activeContent.support.iban || 'EE537700771000431636'}
                  </span>
                </div>
                <button
                  onClick={handleCopyIban}
                  className="px-4 py-2 border border-[#16472A] text-[#16472A] hover:bg-[#16472A] hover:text-[#FBF9F5] text-xs font-sans font-medium transition-colors cursor-pointer self-start sm:self-center whitespace-nowrap"
                >
                  {copiedIban ? (lang === 'en' ? 'Copied' : 'Kopeeritud') : (lang === 'en' ? 'Copy IBAN' : 'Kopeeri')}
                </button>
              </div>

              <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[0.8125rem] font-sans text-[#5A5650] block">
                    {activeContent.support.paypalNote || (lang === 'en' ? 'or via PayPal:' : 'või tehes annetuse PayPal kontole:')}
                  </span>
                  <span className="font-serif text-lg text-[#16472A]">
                    {activeContent.support.paypalEmail || 'kairioja777@proton.me'}
                  </span>
                </div>
                <button
                  onClick={handleCopyPaypal}
                  className="px-4 py-2 border border-[#16472A] text-[#16472A] hover:bg-[#16472A] hover:text-[#FBF9F5] text-xs font-sans font-medium transition-colors cursor-pointer self-start sm:self-center whitespace-nowrap"
                >
                  {copiedPaypal ? (lang === 'en' ? 'Copied' : 'Kopeeritud') : (lang === 'en' ? 'Copy email' : 'Kopeeri')}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* CONTACT SECTION */}
        <section id="kontakt" className="bg-[#FBF9F5]">
          <div className="site-container max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-6 text-left">
              <div className="space-y-2.5">
                <h2 className="font-editorial text-4xl sm:text-[2.75rem] font-semibold text-[#1F1D1A] leading-[1.1]">
                  {t.contact.title}
                </h2>
                <p className="font-serif text-[1.0625rem] leading-[1.75] text-[#45413B]">
                  {t.contact.subtitle}
                </p>
              </div>

              <div className="pt-5 border-t border-[#E2DDD3] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <a
                    href={`mailto:${activeContent.contactEmail}`}
                    className="inline-flex items-center gap-2 font-serif text-lg text-[#16472A] hover:underline underline-offset-4"
                  >
                    <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{activeContent.contactEmail}</span>
                  </a>
                  <button
                    onClick={handleCopyEmail}
                    className="text-xs font-sans text-[#5A5650] hover:text-[#16472A] cursor-pointer inline-flex items-center gap-1"
                    aria-label={t.contact.copyEmail}
                  >
                    {copiedEmail ? <Check className="w-3.5 h-3.5 text-[#16472A]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedEmail ? t.contact.copiedEmail : lang === 'en' ? 'Copy' : 'Kopeeri'}</span>
                  </button>
                </div>
                <p className="text-[0.875rem] font-serif text-[#5A5650]">
                  {t.contact.responseTime}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 text-left">
              {formSent ? (
                <div className="py-10 border-y border-[#E2DDD3] space-y-4">
                  <h3 className="font-editorial text-3xl font-semibold text-[#16472A]">
                    {t.contact.formSuccess}
                  </h3>
                  <button
                    onClick={() => setFormSent(false)}
                    className="text-sm font-sans font-medium text-[#16472A] border-b border-[#16472A] pb-0.5 cursor-pointer"
                  >
                    {t.contact.sendAnother}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="contact-name" className="block text-[0.8125rem] font-sans font-medium text-[#35322D] mb-2">
                        {t.contact.nameLabel}
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        placeholder={t.contact.namePlaceholder}
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-0 py-2.5 bg-transparent border-0 border-b border-[#CFC8BB] text-[1rem] font-serif text-[#1F1D1A] placeholder:text-[#8A8378] focus:border-[#16472A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-[0.8125rem] font-sans font-medium text-[#35322D] mb-2">
                        {t.contact.emailLabel}
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        placeholder={t.contact.emailPlaceholder}
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-0 py-2.5 bg-transparent border-0 border-b border-[#CFC8BB] text-[1rem] font-serif text-[#1F1D1A] placeholder:text-[#8A8378] focus:border-[#16472A] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="contact-message" className="block text-[0.8125rem] font-sans font-medium text-[#35322D] mb-2">
                      {t.contact.msgLabel}
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      placeholder={t.contact.msgPlaceholder}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full px-0 py-2.5 bg-transparent border-0 border-b border-[#CFC8BB] text-[1rem] font-serif text-[#1F1D1A] placeholder:text-[#8A8378] focus:border-[#16472A] focus:outline-none resize-y"
                    />
                  </div>
                  {formError && (
                    <p role="alert" className="text-sm text-red-700 font-sans">
                      {formError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={isSendingForm}
                    className="px-7 py-3 bg-[#16472A] hover:bg-[#113821] text-[#FBF9F5] font-sans font-medium text-sm transition-colors cursor-pointer inline-flex items-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isSendingForm ? t.contact.sending : t.contact.sendBtn}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-[#FFFFFF] border-t border-[#E2DDD3] py-10">
        <div className="site-container max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-5 text-[0.8125rem] text-[#5A5650] font-sans">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
            <BrandLogo size="sm" />
            <span aria-hidden="true" className="hidden sm:inline text-[#C8C1B4]">·</span>
            <span>info@saaguvalgus.eu</span>
            <span aria-hidden="true" className="hidden sm:inline text-[#C8C1B4]">·</span>
            <span className="tabular-nums">© {new Date().getFullYear()}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button
              onClick={() => setIsPublicationsOpen(true)}
              className="hover:text-[#16472A] cursor-pointer"
            >
              {t.nav.publications}
            </button>
            <button
              onClick={() => openLegalModal('privacy')}
              className="hover:text-[#16472A] cursor-pointer"
            >
              Privaatsuspoliitika
            </button>
            <button
              onClick={() => openLegalModal('terms')}
              className="hover:text-[#16472A] cursor-pointer"
            >
              Kasutustingimused
            </button>
            <button
              onClick={openAdmin}
              className="text-[#78726A] hover:text-[#16472A] cursor-pointer"
            >
              {t.footer.adminLink}
            </button>
          </div>
        </div>
      </footer>

      <PublicationsModal
        isOpen={isPublicationsOpen}
        onClose={() => setIsPublicationsOpen(false)}
        publications={publications}
        lang={lang}
      />

      <LegalModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        initialTab={legalModalTab}
      />
    </div>
  );
}

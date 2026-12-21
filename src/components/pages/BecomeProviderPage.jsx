import { safeGoBack } from '../utils/navigation.js';
import VisitFeeField from '../forms/VisitFeeField';
import { visitFeeToPayload } from '../utils/visitFee';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Car,
  Check,
  CheckCircle2,
  GraduationCap,
  Hammer,
  HeartHandshake,
  Home,
  Info,
  Loader2,
  Palette,
  Sparkles,
  Search,
  SprayCan,
  User,
  Users,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import {
  createServiceProvider,
  getServiceTaxonomy,
  uploadServiceMedia,
} from '../services/serviceProviders';

import MediaUploader from '../MediaUploader';
import SuccessModal from '../common/SuccessModal.jsx';
import AITextEnhanceButton from '../common/AITextEnhanceButton.jsx';

import '../../styles/becomeProvider.css';
import '../../styles/aienhance.css';

import { T } from '../utils/T';
/* ============================================================
   YO‘NALISHLAR (label + icon)
   Backend taxonomy bilan bir xil sluglar.
   API ishlamasa ham fallback sifatida ishlaydi.
   ============================================================ */

const DIRECTIONS = {
  'maishiy-va-uy-xizmatlari': {
    label: T('Maishiy va uy xizmatlari'),
    icon: Home,
    color: '#1573FF',
    categories: {
      konditsioner: 'Konditsionerchi',
      'bir-soatga-usta': 'Bir soatga mutaxassis',
      santexnik: 'Santexnik',
      elektrik: 'Elektrik',
      'maishiy-texnika': 'Maishiy texnika',
      'lift-ustasi': 'Lift mutaxassissi',
      'qulf-ustasi': 'Qulf mutaxassissi',
      'mebel-montaj-va-tamirlash': 'Mebel montaj / ta’mirlash',
      'akvarium-xizmatlari': 'Akvarium xizmatlari',
      ventilyatsiya: 'Ventilyatsiya',
      elektronika: 'Elektronika',
    },
  },

  'tozalash-va-sanitariya': {
    label: T('Tozalash va sanitariya'),
    icon: SprayCan,
    color: '#1573FF',
    categories: {
      'tozalash-klining': 'Tozalash (Klining)',
      ximchistka: 'Ximchistka',
      'gilam-tozalash': 'Gilam tozalash',
      'gilam-va-fasad-tozalash': 'Gilam va fasad tozalash',
      dezinfeksiya: 'Dezinfeksiya',
      'chiqindilarni-olib-tashlash': 'Chiqindilarni olib tashlash',
    },
  },

  'qurilish-va-tamirlash': {
    label: T('Qurilish va ta’mirlash'),
    icon: Hammer,
    color: '#ff8a1f',
    categories: {
      'tamirlash-remont': 'Ta’mirlash (Remont)',
      'qurilish-ishlari': 'Qurilish ishlari',
      molyarchi: 'Molyarchi',
      'kafelchi': 'Kafel va plitka ustasi',
      'betonchi': 'Beton ishlari (betonchi)',
      'perforator-ishlari': 'Perforator va buzish ishlari',
      'duradgor': 'Duradgor (yog‘och ishlari)',
      'suvoqchi': 'Suvoqchi (shtukaturka)',
      'gipsokartonchi': 'Gipsokarton va shift (potolok)',
      'payvandchi': 'Payvandchi (svarka)',
      'tom-yopish': 'Tom yopish (krovlya)',
      'eshik-deraza-ornatish': 'Eshik va deraza o‘rnatish',
      'pol-yotqizish': 'Pol yotqizish (laminat, parket)',
      'oboychi': 'Gulqog‘oz (oboy) yopishtirish',
      'kunlik-ishchi-mardikor': 'Kunlik ishchi (Mardikor)',
    },
  },

  'talim-va-psixologiya': {
    label: T('Ta’lim va psixologiya'),
    icon: GraduationCap,
    color: '#ffc21c',
    categories: {
      repetitorlar: 'Repetitorlar',
      'tillar-va-repetitorlik': 'Tillar va repetitorlik',
      psixolog: 'Psixolog',
      'murabbiylar-va-kouchlar': 'Murabbiylar, kouchlar',
    },
  },

  'oila-va-parvarish': {
    label: T('Oila va parvarish'),
    icon: HeartHandshake,
    color: '#ff6357',
    categories: {
      enaga: 'Enaga',
      veterinar: 'Veterinar',
    },
  },

  'transport-va-maxsus-texnika': {
    label: T('Transport va maxsus texnika'),
    icon: Car,
    color: '#438bff',
    categories: {
      'yuk-tashish': 'Yuk tashish',
      'qishloq-xojaligi-texnikasi': 'Qishloq xo‘jaligi texnikasi',
      'maxsus-texnika': 'Maxsus texnika',
      'avto-xizmat': 'Avto xizmat',
    },
  },

  'biznes-huquq-va-it': {
    label: T('Biznes, huquq va IT'),
    icon: Briefcase,
    color: '#0A5BD8',
    categories: {
      'it-xizmatlari': 'IT',
      marketing: 'Marketing',
      advokat: 'Advokat',
      buxgalter: 'Buxgalter',
      'advokat-va-buxgalter': 'Advokat va buxgalter',
      notarius: 'Notarius',
      'rieltorlik-xizmatlari': 'Rieltorlik xizmatlari',
      tarjimon: 'Tarjimon',
      poligrafiya: 'Poligrafiya',
    },
  },

  'gozallik-moda-va-tadbirlar': {
    label: T('Go‘zallik, moda va tadbirlar'),
    icon: Palette,
    color: '#1573FF',
    categories: {
      'shou-biznes': 'Shou-biznes',
      'bazm-xizmatlari': 'Bazm xizmatlari',
      'gozallik-ustalari': 'Go‘zallik mutaxassislari',
      tikuvchilik: 'Tikuvchilik',
      modellar: 'Modellar',
      dizayn: 'Dizayn',
    },
  },

  'boshqa-xizmatlar': {
    label: T('Boshqa xizmatlar'),
    icon: Sparkles,
    color: '#8fb9d8',
    categories: {
      bogdorchilik: 'Bog‘dorchilik',
      'landshaft-dizayni': 'Landshaft dizayni',
      muhandis: 'Muhandis',
      turizm: 'Turizm',
      'yetkazib-berish': 'Yetkazib berish',
      'uyda-ishlash': 'Uyda ishlash',
    },
  },
};

/* Lokal taxonomy (fallback) */

const LOCAL_TAXONOMY = Object.fromEntries(
  Object.entries(DIRECTIONS).map(([slug, value]) => [
    slug,
    Object.keys(value.categories),
  ])
);

const STEPS = [
  { key: 'type', label: T('Tur') },
  { key: 'direction', label: T('Yo‘nalish') },
  { key: 'category', label: T('Kasb') },
  { key: 'details', label: T('Ma’lumot') },
  { key: 'review', label: T('Tasdiq') },
];

const INITIAL_FORM = {
  name: '',
  company: '',
  description: '',
  phone: '',
  price_range: '',
  visit_fee: '',
  area: '',
  email: '',
  website: '',
};

/* ============================================================
   COMPONENT
   ============================================================ */

export default function BecomeProviderPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();

  const [step, setStep] = useState(0);

  const [entityType, setEntityType] = useState('');
  const [direction, setDirection] = useState('');
  const [category, setCategory] = useState('');
  // Qo'shimcha kasblar: ko'p usta bir nechta ishni qiladi (kafelchi + bo'yoqchi + gipsokarton)
  const [extraCategories, setExtraCategories] = useState([]);
  const [categoryQuery, setCategoryQuery] = useState('');
  const [showAllCategories, setShowAllCategories] = useState(false);

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [mediaFiles, setMediaFiles] = useState([]);

  const [taxonomy, setTaxonomy] = useState(LOCAL_TAXONOMY);

  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [successTarget, setSuccessTarget] = useState(null);

  /* ==========================================================
     TAXONOMY
     ========================================================== */

  useEffect(() => {
    let mounted = true;

    getServiceTaxonomy()
      .then((response) => {
        const remoteTaxonomy = response?.data?.taxonomy;

        if (
          mounted &&
          remoteTaxonomy &&
          typeof remoteTaxonomy === 'object'
        ) {
          setTaxonomy(remoteTaxonomy);
        }
      })
      .catch(() => {
        /* Lokal taxonomy ishlatiladi */
      });

    return () => {
      mounted = false;
    };
  }, []);

  /* ==========================================================
     LABEL HELPERS
     ========================================================== */

  const getDirectionLabel = (slug) =>
    t(`svc.dir.${slug}`, {
      defaultValue: DIRECTIONS[slug]?.label || slug,
    });

  const getCategoryLabel = (directionSlug, slug) =>
    t(`svc.cat.${slug}`, {
      defaultValue:
        DIRECTIONS[directionSlug]?.categories?.[slug] || slug,
    });

  const directionList = useMemo(
    () => Object.keys(taxonomy),
    [taxonomy]
  );

  const selectedCount = (category ? 1 : 0) + extraCategories.length;

  /* Ko'p kasbli ustalar uchun: o'z yo'nalishi birinchi, qolganlari "hammasini ko'rsatish"
     yoki qidiruvda. Tanlangan kasblar har doim ko'rinib turadi. */
  const categoryGroups = useMemo(() => {
    const query = categoryQuery.trim().toLowerCase();
    const picked = new Set([category, ...extraCategories].filter(Boolean));
    const matches = (groupSlug, slug) => {
      if (!query) return true;
      const label = String(t(`svc.cat.${slug}`, { defaultValue: slug })).toLowerCase();
      return label.includes(query) || slug.includes(query);
    };
    const order = [direction, ...Object.keys(taxonomy).filter((key) => key !== direction)].filter(Boolean);
    return order
      .map((groupSlug) => {
        const all = taxonomy[groupSlug] || [];
        const visibleGroup = groupSlug === direction || showAllCategories || Boolean(query);
        const items = all.filter((slug) =>
          visibleGroup ? matches(groupSlug, slug) : picked.has(slug)
        );
        return { slug: groupSlug, items };
      })
      .filter((group) => group.items.length > 0);
  }, [taxonomy, direction, categoryQuery, showAllCategories, category, extraCategories, t]);

  /* ==========================================================
     VALIDATION
     ========================================================== */

  const isDetailsValid =
    formData.name.trim() &&
    formData.description.trim() &&
    formData.phone.trim() &&
    (entityType !== 'company' || formData.company.trim());

  const isStepValid = (stepIndex) => {
    switch (stepIndex) {
      case 0:
        return Boolean(entityType);
      case 1:
        return Boolean(direction);
      case 2:
        return Boolean(category);
      case 3:
        return Boolean(isDetailsValid);
      default:
        return true;
    }
  };

  /* ==========================================================
     HANDLERS
     ========================================================== */

  const goNext = () => {
    if (!isStepValid(step)) return;

    setError('');
    setStep((current) =>
      Math.min(current + 1, STEPS.length - 1)
    );
  };

  const goBack = () => {
    setError('');

    if (step === 0) {
      safeGoBack(navigate);
      return;
    }

    setStep((current) => Math.max(current - 1, 0));
  };

  const goToStep = (index) => {
    const canGo =
      index <= step ||
      STEPS.slice(0, index).every((_, i) => isStepValid(i));

    if (canGo) setStep(index);
  };

  const handleSelectEntity = (value) => {
    setEntityType(value);

    if (value === 'individual') {
      setFormData((prev) => ({
        ...prev,
        company: '',
        website: '',
      }));
    }

    window.setTimeout(() => setStep(1), 250);
  };

  const handleSelectDirection = (slug) => {
    if (slug !== direction) {
      setCategory('');
      setExtraCategories([]);
    }

    setDirection(slug);
    window.setTimeout(() => setStep(2), 250);
  };

  /* Birinchi tanlangani — asosiy kasb, keyingilari qo'shimcha (4 tagacha).
     Avtomatik keyingi qadamga o'tmaydi: usta yana kasb qo'shishi mumkin. */
  const MAX_EXTRA_CATEGORIES = 9;

  const handleSelectCategory = (slug) => {
    if (!category) {
      // Asosiy kasb boshqa yo'nalishdan tanlansa, yo'nalish ham shunga o'tadi
      const owner = Object.keys(taxonomy).find((key) => (taxonomy[key] || []).includes(slug));
      if (owner && owner !== direction) setDirection(owner);
      setCategory(slug);
      return;
    }
    if (slug === category) {
      const [nextMain, ...rest] = extraCategories;
      const owner = nextMain && Object.keys(taxonomy).find((key) => (taxonomy[key] || []).includes(nextMain));
      if (owner && owner !== direction) setDirection(owner);
      setCategory(nextMain || '');
      setExtraCategories(rest);
      return;
    }
    setExtraCategories((prev) =>
      prev.includes(slug)
        ? prev.filter((item) => item !== slug)
        : prev.length >= MAX_EXTRA_CATEGORIES
          ? prev
          : [...prev, slug]
    );
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* ==========================================================
     SUBMIT
     ========================================================== */

  const handleSubmit = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (!entityType || !direction || !category || !isDetailsValid) {
      setError(
        t(
          'becomeProvider.errors.incomplete',
          'Iltimos, barcha majburiy maydonlarni to‘ldiring'
        )
      );
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);
    setError('');

    try {
      const payload = {
        entityType,
        company:
          entityType === 'company'
            ? formData.company.trim()
            : '',
        name: formData.name.trim(),
        description: formData.description.trim(),
        phone: formData.phone.trim(),
        price_range: formData.price_range.trim(),
        visit_fee: visitFeeToPayload(formData.visit_fee),
        location: { address: formData.area.trim() },
        email: formData.email.trim(),
        website:
          entityType === 'company'
            ? formData.website.trim()
            : '',
        level1: direction,
        service_category: category,
        serviceTags: [category, ...extraCategories],
      };

      const response = await createServiceProvider(payload);
      const providerId = response?.data?._id;

      if (providerId && mediaFiles.length > 0) {
        const mediaData = new FormData();

        mediaFiles.forEach((mediaFile) => {
          if (mediaFile?.file) {
            mediaData.append('media', mediaFile.file);
          }
        });

        await uploadServiceMedia(
          providerId,
          mediaData,
          (progressEvent) => {
            if (!progressEvent.total) return;

            setUploadProgress(
              Math.round(
                (progressEvent.loaded * 100) /
                  progressEvent.total
              )
            );
          }
        );
      }

      setSuccessTarget(
        providerId
          ? `/service-provider/${providerId}`
          : '/profile'
      );
    } catch (requestError) {
      console.error('Become provider xatosi:', requestError);

      setError(
        requestError?.response?.data?.error ||
          t(
            'becomeProvider.errors.submit',
            'Ro‘yxatdan o‘tishda xatolik yuz berdi'
          )
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* ==========================================================
     RENDER HELPERS
     ========================================================== */

  const selectedDirection = DIRECTIONS[direction];
  const DirectionIcon = selectedDirection?.icon || Sparkles;

  const renderTypeStep = () => (
    <div className="bp-panel">
      <div className="bp-panel__head">
        <h2>
          {t(
            'becomeProvider.type.title',
            'Siz kim sifatida xizmat ko‘rsatasiz?'
          )}
        </h2>
        <p>
          {t(
            'becomeProvider.type.desc',
            'Keyinchalik bu ma’lumotni o‘zgartirishingiz mumkin'
          )}
        </p>
      </div>

      <div className="bp-type-grid">
        <button
          type="button"
          className={`bp-type-card ${
            entityType === 'individual' ? 'is-active' : ''
          }`}
          onClick={() => handleSelectEntity('individual')}
        >
          {entityType === 'individual' && (
            <span className="bp-check">
              <Check size={13} />
            </span>
          )}

          <span className="bp-type-card__icon">
            <User size={28} />
          </span>

          <strong>
            {t('becomeProvider.type.individual', 'Jismoniy shaxs')}
          </strong>

          <span>
            {t(
              'becomeProvider.type.individualDesc',
              'O‘zingiz mustaqil mutaxassis yoki mutaxassis sifatida'
            )}
          </span>
        </button>

        <button
          type="button"
          className={`bp-type-card ${
            entityType === 'company' ? 'is-active' : ''
          }`}
          onClick={() => handleSelectEntity('company')}
        >
          {entityType === 'company' && (
            <span className="bp-check">
              <Check size={13} />
            </span>
          )}

          <span className="bp-type-card__icon">
            <Building2 size={28} />
          </span>

          <strong>{t('becomeProvider.type.company', 'Firma')}</strong>

          <span>
            {t(
              'becomeProvider.type.companyDesc',
              'Jamoa bilan ishlaydigan kompaniya sifatida'
            )}
          </span>
        </button>
      </div>
    </div>
  );

  const renderDirectionStep = () => (
    <div className="bp-panel">
      <div className="bp-panel__head">
        <h2>
          {t('becomeProvider.direction.title', 'Yo‘nalishni tanlang')}
        </h2>
        <p>
          {t(
            'becomeProvider.direction.desc',
            'Xizmatingiz qaysi sohaga tegishli?'
          )}
        </p>
      </div>

      <div className="bp-direction-grid">
        {directionList.map((slug) => {
          const meta = DIRECTIONS[slug] || {};
          const Icon = meta.icon || Sparkles;
          const active = direction === slug;

          return (
            <button
              key={slug}
              type="button"
              className={`bp-direction-card ${
                active ? 'is-active' : ''
              }`}
              style={{
                '--bp-item-color': meta.color || '#1573FF',
              }}
              onClick={() => handleSelectDirection(slug)}
            >
              <span className="bp-direction-card__icon">
                <Icon size={22} />
              </span>

              <span className="bp-direction-card__text">
                <strong>{getDirectionLabel(slug)}</strong>
                <small>
                  {(taxonomy[slug] || []).length}{' '}
                  {t('becomeProvider.direction.count', 'ta kasb')}
                </small>
              </span>

              {active && (
                <span className="bp-direction-card__check">
                  <Check size={14} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderCategoryStep = () => (
    <div className="bp-panel">
      <div className="bp-panel__head">
        <h2>
          {t('becomeProvider.category.title', 'Kasbingizni tanlang')}
        </h2>
        <p>
          <DirectionIcon size={14} />{' '}
          {direction ? getDirectionLabel(direction) : ''}
        </p>
        <p className="bp-panel__hint">
          {t(
            'becomeProvider.category.multiHint',
            'Bir nechta kasbni tanlashingiz mumkin. Birinchi tanlangani asosiy kasb bo‘ladi.'
          )}
        </p>
      </div>

      <label className="bp-cat-search">
        <Search size={16} />
        <input
          type="search"
          value={categoryQuery}
          onChange={(event) => setCategoryQuery(event.target.value)}
          placeholder={t('becomeProvider.category.search', 'Kasbni qidiring: elektrik, svarka, kafel...')}
        />
      </label>

      {selectedCount > 0 && (
        <p className="bp-cat-count">
          {t('becomeProvider.category.selected', 'Tanlandi: {{count}} ta kasb', { count: selectedCount })}
        </p>
      )}

      {categoryGroups.map(({ slug: groupSlug, items }) => (
        <div key={groupSlug} className="bp-cat-group">
          {groupSlug !== direction && (
            <h3 className="bp-cat-group__title">{getDirectionLabel(groupSlug)}</h3>
          )}
          <div className="bp-chip-grid">
            {items.map((slug) => {
              const isMain = category === slug;
              const active = isMain || extraCategories.includes(slug);
              return (
                <button
                  key={slug}
                  type="button"
                  className={`bp-chip ${active ? 'is-active' : ''}`}
                  onClick={() => handleSelectCategory(slug)}
                >
                  {active && <Check size={14} />}
                  <span>{getCategoryLabel(groupSlug, slug)}</span>
                  {isMain && extraCategories.length > 0 && (
                    <small className="bp-chip__main">
                      {t('becomeProvider.category.main', 'asosiy')}
                    </small>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {!showAllCategories && !categoryQuery.trim() && (
        <button
          type="button"
          className="bp-cat-more"
          onClick={() => setShowAllCategories(true)}
        >
          {t('becomeProvider.category.showAll', 'Boshqa yo‘nalishlardagi kasblarni ham qo‘shish')}
        </button>
      )}
    </div>
  );

  const renderDetailsStep = () => (
    <div className="bp-panel">
      <div className="bp-panel__head">
        <h2>
          {t('becomeProvider.details.title', 'Xizmat ma’lumotlari')}
        </h2>
        <p>
          {t(
            'becomeProvider.details.desc',
            'Mijozlar sizni shu ma’lumotlar orqali topadi'
          )}
        </p>
      </div>

      {entityType === 'company' && (
        <>
          <div className="bp-field">
            <label htmlFor="bp-company">
              {t('becomeProvider.fields.company', 'Firma nomi')} *
            </label>
            <input
              id="bp-company"
              name="company"
              value={formData.company}
              onChange={handleChange}
              maxLength={200}
              placeholder={t(
                'becomeProvider.fields.companyPlaceholder',
                'Masalan: ZUMO Service MCHJ'
              )}
            />
          </div>

          <div className="bp-note">
            <Users size={17} />
            <span>
              {t(
                'becomeProvider.companyStaffNote',
                'Firma yaratilgandan keyin xodimlarni qo‘shishingiz mumkin. Arizalar barcha xodimlarga yuboriladi.'
              )}
            </span>
          </div>
        </>
      )}

      <div className="bp-field">
        <label htmlFor="bp-name">
          {t('becomeProvider.fields.name', 'Xizmat nomi')} *
        </label>
        <input
          id="bp-name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          maxLength={150}
          placeholder={t(
            'becomeProvider.fields.namePlaceholder',
            'Masalan: Tez va sifatli santexnika xizmati'
          )}
        />
      </div>

      <div className="bp-field">
        <label htmlFor="bp-description">
          {t('becomeProvider.fields.description', 'Tavsif')} *
        </label>

        <AITextEnhanceButton
          value={formData.description}
          onChange={(newText) =>
            setFormData((prev) => ({
              ...prev,
              description: newText,
            }))
          }
        />

        <textarea
          id="bp-description"
          name="description"
          rows={5}
          value={formData.description}
          onChange={handleChange}
          maxLength={5000}
          placeholder={t(
            'becomeProvider.fields.descriptionPlaceholder',
            'Tajribangiz, ish sharoitlari va afzalliklaringiz haqida yozing'
          )}
        />
      </div>

      <div className="bp-row">
        <div className="bp-field">
          <label htmlFor="bp-phone">
            {t('becomeProvider.fields.phone', 'Telefon')} *
          </label>
          <input
            id="bp-phone"
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            maxLength={50}
            placeholder="+998 90 123 45 67"
          />
        </div>

        <div className="bp-field">
          <label htmlFor="bp-price">
            {t('becomeProvider.fields.priceRange', 'Narx oralig‘i')}
          </label>
          <input
            id="bp-price"
            name="price_range"
            value={formData.price_range}
            onChange={handleChange}
            maxLength={200}
            placeholder={t(
              'becomeProvider.fields.pricePlaceholder',
              'Masalan: 100 000 – 300 000 so‘m'
            )}
          />
        </div>
      </div>

      <VisitFeeField
        id="bp-visit-fee"
        value={formData.visit_fee}
        onChange={(v) => setFormData((prev) => ({ ...prev, visit_fee: v }))}
      />

      <div className="bp-field">
        <label htmlFor="bp-area">
          {t('becomeProvider.fields.area', 'Qaysi hududda ishlaysiz?')}
        </label>
        <input
          id="bp-area"
          name="area"
          value={formData.area}
          onChange={handleChange}
          maxLength={200}
          placeholder={t('becomeProvider.fields.areaPlaceholder', 'Masalan: Toshkent, Chilonzor va Yunusobod')}
        />
      </div>

      <div className="bp-row">
        <div className="bp-field">
          <label htmlFor="bp-email">
            {t('becomeProvider.fields.email', 'Email')}
          </label>
          <input
            id="bp-email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            maxLength={200}
            placeholder="example@mail.com"
          />
        </div>

        {entityType === 'company' && (
          <div className="bp-field">
            <label htmlFor="bp-website">
              {t('becomeProvider.fields.website', 'Veb-sayt')}
            </label>
            <input
              id="bp-website"
              type="url"
              name="website"
              value={formData.website}
              onChange={handleChange}
              maxLength={500}
              placeholder="https://..."
            />
          </div>
        )}
      </div>
    </div>
  );

  const renderReviewStep = () => (
    <div className="bp-panel">
      <div className="bp-panel__head">
        <h2>
          {t('becomeProvider.review.title', 'Media va tasdiqlash')}
        </h2>
        <p>
          {t(
            'becomeProvider.review.desc',
            'Ishlaringizdan rasm yoki video qo‘shing (ixtiyoriy)'
          )}
        </p>
      </div>

      <MediaUploader
        mediaFiles={mediaFiles}
        setMediaFiles={setMediaFiles}
        label={t('becomeProvider.fields.media', 'Rasm va videolar')}
      />

      <div className="bp-summary">
        <div className="bp-summary__row">
          <span>{t('becomeProvider.summary.type', 'Tur')}</span>
          <strong>
            {entityType === 'company'
              ? t('becomeProvider.type.company', 'Firma')
              : t('becomeProvider.type.individual', 'Jismoniy shaxs')}
          </strong>
        </div>

        {entityType === 'company' && (
          <div className="bp-summary__row">
            <span>{t('becomeProvider.fields.company', 'Firma nomi')}</span>
            <strong>{formData.company}</strong>
          </div>
        )}

        <div className="bp-summary__row">
          <span>{t('becomeProvider.summary.direction', 'Yo‘nalish')}</span>
          <strong>{getDirectionLabel(direction)}</strong>
        </div>

        <div className="bp-summary__row">
          <span>{t('becomeProvider.summary.category', 'Kasb')}</span>
          <strong>
            {[category, ...extraCategories]
              .map((slug) => getCategoryLabel(direction, slug))
              .join(', ')}
          </strong>
        </div>

        <div className="bp-summary__row">
          <span>{t('becomeProvider.fields.name', 'Xizmat nomi')}</span>
          <strong>{formData.name}</strong>
        </div>

        <div className="bp-summary__row">
          <span>{t('becomeProvider.fields.phone', 'Telefon')}</span>
          <strong>{formData.phone}</strong>
        </div>
      </div>

      {submitting && uploadProgress > 0 && (
        <div className="bp-progress">
          <div
            className="bp-progress__fill"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}
    </div>
  );

  const renderStep = () => {
    switch (step) {
      case 0:
        return renderTypeStep();
      case 1:
        return renderDirectionStep();
      case 2:
        return renderCategoryStep();
      case 3:
        return renderDetailsStep();
      default:
        return renderReviewStep();
    }
  };

  const isLastStep = step === STEPS.length - 1;

  /* ==========================================================
     RENDER
     ========================================================== */

  return (
    <main className="bp-page">
      <button
        type="button"
        className="bp-back-btn"
        onClick={() => safeGoBack(navigate)}
        disabled={submitting}
      >
        <ArrowLeft size={16} />
        <span>{t('common.back', 'Orqaga')}</span>
      </button>

      <header className="bp-hero">
        <span className="bp-hero__eyebrow">
          {t('becomeProvider.eyebrow', 'ZUMO Xizmatlar')}
        </span>

        <h1>
          {t('becomeProvider.title', 'Xizmat ko‘rsatuvchi bo‘lish')}
        </h1>

        <p>
          {t(
            'becomeProvider.subtitle',
            'Hunaringizni ko‘rsating — mijozlar sizni o‘zlari topsin'
          )}
        </p>
      </header>

      <section className="bp-card">
        {/* Progress */}
        <nav className="bp-steps" aria-label={T('Qadamlar')}>
          {STEPS.map((item, index) => {
            const state =
              index < step
                ? 'done'
                : index === step
                  ? 'active'
                  : 'upcoming';

            return (
              <button
                key={item.key}
                type="button"
                className={`bp-step bp-step--${state}`}
                onClick={() => goToStep(index)}
                disabled={submitting}
              >
                <span className="bp-step__dot">
                  {state === 'done' ? (
                    <Check size={13} />
                  ) : (
                    index + 1
                  )}
                </span>

                <span className="bp-step__label">
                  {t(`becomeProvider.steps.${item.key}`, item.label)}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="bp-steps-bar">
          <div
            className="bp-steps-bar__fill"
            style={{
              width: `${(step / (STEPS.length - 1)) * 100}%`,
            }}
          />
        </div>

        {/* Body */}
        <div className="bp-body" key={step}>
          {renderStep()}
        </div>

        {error && (
          <div className="bp-error" role="alert">
            <Info size={17} />
            <span>{error}</span>
          </div>
        )}

        {/* Footer */}
        <footer className="bp-footer">
          <button
            type="button"
            className="bp-btn bp-btn--ghost"
            onClick={goBack}
            disabled={submitting}
          >
            <ArrowLeft size={16} />
            <span>{t('becomeProvider.buttons.back', 'Orqaga')}</span>
          </button>

          {isLastStep ? (
            <button
              type="button"
              className="bp-btn bp-btn--primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="bp-spin" />
                  <span>
                    {t('becomeProvider.buttons.submitting', 'Yuborilmoqda...')}
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={17} />
                  <span>
                    {t(
                      'becomeProvider.buttons.submit',
                      'Ro‘yxatdan o‘tish'
                    )}
                  </span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              className="bp-btn bp-btn--primary"
              onClick={goNext}
              disabled={!isStepValid(step)}
            >
              <span>{t('becomeProvider.buttons.next', 'Keyingi')}</span>
              <ArrowRight size={16} />
            </button>
          )}
        </footer>
      </section>

      {successTarget && (
        <SuccessModal
          message={t(
            'becomeProvider.success',
            'Tabriklaymiz! Siz endi xizmat ko‘rsatuvchisiz'
          )}
          onDone={() => navigate(successTarget, { replace: true })}
        />
      )}
    </main>
  );
}

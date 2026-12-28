import { safeGoBack } from '../utils/navigation.js';
// src/components/forms/EditServiceForm.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getServiceProviderById, getServiceTaxonomy, updateServiceProvider, uploadServiceMedia } from '../services/serviceProviders';
import VisitFeeField from './VisitFeeField';
import PriceField from './PriceField';
import { EMPTY_PRICE, pricePayload, priceFromProvider } from '../utils/price';
import { visitFeeToPayload } from '../utils/visitFee';
import { directionLabel, serviceLabel } from '../utils/i18nHelpers';
import { getImageUrl } from '../utils/imageUrl';
import { Upload, X } from 'lucide-react';
import '../../styles/forms.css';

import { T } from '../utils/T';

// Serverdagi cheklovlar bilan bir xil (routes/serviceProviders.js)
const MAX_FILES = 10;
const MAX_FILE_MB = 50;
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

export default function EditServiceForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  // { yo'nalish: [kasblar] } — server aynan shu ro'yxat bo'yicha tekshiradi
  const [taxonomy, setTaxonomy] = useState({});
  const [saved, setSaved] = useState({ category: '', tags: [], images: [], videos: [] });
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    phone: '',
    price_range: '',
    price: EMPTY_PRICE,
    visit_fee: '',
    service_category: '',
    level1: '',
    company: '',
    email: '',
    website: ''
  });
  const [mediaFiles, setMediaFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    Promise.all([
      getServiceTaxonomy(),
      getServiceProviderById(id)
    ]).then(([taxonomyRes, providerRes]) => {
      setTaxonomy(taxonomyRes.data?.taxonomy || {});
      const data = providerRes.data;
      setSaved({
        category: data.service_category || '',
        tags: data.serviceTags || [],
        images: data.images || [],
        videos: data.media || [],
      });
      setFormData({
        name: data.name || '',
        description: data.description || '',
        phone: data.phone || '',
        price_range: data.price_range || '',
        price: priceFromProvider(data),
        visit_fee: data.visit_fee === null || data.visit_fee === undefined ? '' : String(data.visit_fee),
        service_category: data.service_category || '',
        level1: data.level1 || '',
        company: data.company || '',
        email: data.email || '',
        website: data.website || ''
      });
      setLoading(false);
    }).catch(err => {
      console.error(err);
      alert(T('Maʼlumot yuklashda xatolik'));
      safeGoBack(navigate);
    });
  }, [id]);

  const categoryList = taxonomy[formData.level1] || [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Yo'nalish almashsa, eski kasb endi unga tegishli emas
    setFormData((prev) => ({ ...prev, [name]: value, ...(name === 'level1' ? { service_category: '' } : {}) }));
  };

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files);
    e.target.value = ''; // o'sha faylni qayta tanlash ham ishlasin
    const supported = picked.filter((f) => f.type.startsWith('image/') || VIDEO_TYPES.includes(f.type));
    const fits = supported.filter((f) => f.size <= MAX_FILE_MB * 1024 * 1024);
    const accepted = fits.slice(0, MAX_FILES - mediaFiles.length);
    if (supported.length < picked.length) alert(T('Faqat rasm, MP4, WebM yoki MOV video yuklash mumkin'));
    else if (fits.length < supported.length) alert(T('Har bir fayl {{mb}} MB dan oshmasligi kerak', { mb: MAX_FILE_MB }));
    else if (accepted.length < fits.length) alert(T('Bir martada {{count}} tagacha fayl yuklash mumkin', { count: MAX_FILES }));
    const newFiles = accepted.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      type: file.type.startsWith('image/') ? 'image' : 'video'
    }));
    setMediaFiles(prev => [...prev, ...newFiles]);
  };

  const removeMedia = (index) => {
    URL.revokeObjectURL(mediaFiles[index].preview);
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      alert(T('Iltimos, avval tizimga kiring'));
      navigate('/login');
      return;
    }
    setSubmitting(true);
    setUploadProgress(0);
    try {
      const { price, ...rest } = formData;
      // Usta yangi narx kiritmagan bo'lsa eski matn o'zgarmaydi
      const priceFields = price.min || price.max || price.negotiable ? pricePayload(price) : {};
      const payload = { ...rest, ...priceFields, visit_fee: visitFeeToPayload(formData.visit_fee) };
      if (formData.service_category !== saved.category) {
        // Asosiy kasb almashdi: eskisining o'rniga yangisi, qo'shimcha kasblar qoladi
        payload.serviceTags = [formData.service_category, ...saved.tags.filter((tag) => tag !== saved.category && tag !== formData.service_category)];
      }
      await updateServiceProvider(id, payload);
      if (mediaFiles.length) {
        const formDataMedia = new FormData();
        mediaFiles.forEach(mf => formDataMedia.append('media', mf.file));
        await uploadServiceMedia(id, formDataMedia, (progressEvent) => {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percent);
        });
      }
      alert(T('Xizmat muvaffaqiyatli yangilandi!'));
      navigate(`/service-provider/${id}`, { replace: true });
    } catch (err) {
      console.error(err);
      alert(T('Xatolik') + ': ' + (err.response?.data?.error || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading-spinner">{T('Yuklanmoqda...')}</div>;

  return (
    <div className="add-service-form-container">
      <form onSubmit={handleSubmit} className="add-service-form">
        <h2>{T('Xizmatni tahrirlash')}</h2>
        
        <div className="form-group">
          <label>{T('Xizmat nomi *')}</label>
          <input type="text" name="name" value={formData.name} onChange={handleChange} required />
        </div>
        
        <div className="form-group">
          <label>{T('Tavsif')} *</label>
          <textarea name="description" rows="4" value={formData.description} onChange={handleChange} required />
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label>{T('Yo‘nalish (level1) *')}</label>
            <select name="level1" value={formData.level1} onChange={handleChange} required>
              <option value="">{T('Tanlang')}</option>
              {Object.keys(taxonomy).map((slug) => <option key={slug} value={slug}>{directionLabel(slug)}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>{T('Kategoriya (level2) *')}</label>
            <select name="service_category" value={formData.service_category} onChange={handleChange} required disabled={!formData.level1}>
              <option value="">{T('Tanlang')}</option>
              {categoryList.map((slug) => <option key={slug} value={slug}>{serviceLabel(slug)}</option>)}
            </select>
          </div>
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label>{T('Kompaniya nomi (ixtiyoriy)')}</label>
            <input type="text" name="company" value={formData.company} onChange={handleChange} />
          </div>
        </div>

        <PriceField
          id="edit-price"
          value={formData.price}
          legacyText={formData.price_range}
          onChange={(v) => setFormData((prev) => ({ ...prev, price: v }))}
        />

        <VisitFeeField
          id="edit-visit-fee"
          value={formData.visit_fee}
          onChange={(v) => setFormData((prev) => ({ ...prev, visit_fee: v }))}
        />

        <div className="form-group">
          <label>{T('Telefon raqam *')}</label>
          <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required />
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label>{T('Email')}</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>{T('Veb-sayt')}</label>
            <input type="url" name="website" value={formData.website} onChange={handleChange} placeholder="https://..." />
          </div>
        </div>
        
        <div className="form-group">
          <label>{T('Rasmlar va videolar')}</label>
          <div className="media-upload-area">
            <label className="upload-btn">
              <Upload size={20} /> {T('Fayl yuklash')}
              <input type="file" multiple accept="image/*,video/*" onChange={handleFileChange} style={{ display: 'none' }} />
            </label>
            <div className="media-previews">
              {saved.images.map((url) => (
                <div key={url} className="media-preview"><img src={getImageUrl(url)} alt="" /></div>
              ))}
              {saved.videos.map((url) => (
                <div key={url} className="media-preview"><video src={`${getImageUrl(url)}#t=0.1`} preload="metadata" muted playsInline /></div>
              ))}
              {mediaFiles.map((mf, idx) => (
                <div key={idx} className="media-preview">
                  {mf.type === 'image' ? <img src={mf.preview} alt="" /> : <video src={`${mf.preview}#t=0.1`} preload="metadata" muted playsInline />}
                  <button type="button" onClick={() => removeMedia(idx)} className="remove-media"><X size={16} /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {uploadProgress > 0 && uploadProgress < 100 && (
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${uploadProgress}%` }}></div></div>
        )}
        
        <button type="submit" disabled={submitting} className="submit-btn">
          {submitting ? T('Yangilanmoqda...') : T('Saqlash')}
        </button>
      </form>
    </div>
  );
}

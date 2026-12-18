import { useState } from 'react';
import { get, patch, post } from '../../api';
import { useApp } from '../../store';
import { Badge, Chips, Field, Loader, Modal, PageHead, Phone, useAction, useLoad } from '../../components/ui';
import I from '../../components/Icon';

export default function Team() {
  const { t, me, meta } = useApp();
  const { data, loading, reload } = useLoad(() => get('/company/members'), []);
  const [form, setForm] = useState(null);
  const [busy, run] = useAction();
  const districts = me.company?.districts?.length ? me.company.districts : meta.districts;
  const roles = me.role === 'owner' ? ['agent', 'manager'] : ['agent'];

  if (loading && !data) return <Loader />;

  const save = () => run(async () => {
    if (form._id) await patch(`/company/members/${form._id}`, form);
    else await post('/company/members', form);
    setForm(null);
    reload();
  }, t('saved'));

  return (
    <div className="page">
      <PageHead title={t('team_title')} right={<button type="button" className="btn btn--primary btn--sm" onClick={() => setForm({ name: '', phone: '+998 ', role: 'agent', districts: [] })}>+ {t('add_member')}</button>} />
      <div className="list">
        {data.members.map((m) => (
          <div key={m._id} className={`card ${m.active ? '' : 'faded'}`}>
            <div className="row between">
              <b><I n={m.role === 'agent' ? 'truck' : m.role === 'manager' ? 'calculator' : 'building'} /> {m.name || m.phone}</b>
              <Badge color="blue">{t(`role_${m.role}`)}</Badge>
            </div>
            <div className="row between small muted">
              <span>{m.districts.join(', ') || '—'}</span>
              <Phone phone={m.phone} />
            </div>
            {!m.joined && <Badge color="amber">{t('not_joined')}</Badge>}
            {m.role !== 'owner' && !(me.role === 'manager' && m.role === 'manager') && (
              <div className="row gap">
                <button type="button" className="btn btn--sm" onClick={() => setForm({ ...m })}>{t('edit')}</button>
                <button type="button" className="btn btn--sm" disabled={busy} onClick={() => run(async () => { await patch(`/company/members/${m._id}`, { active: !m.active }); reload(); }, t('saved'))}>{m.active ? t('deactivate') : t('activate')}</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {form && (
        <Modal title={form._id ? t('edit') : t('add_member')} onClose={() => setForm(null)} footer={<button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={save}>{t('save')}</button>}>
          <Field label={t('login_name')}><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          {!form._id && <Field label={t('phone')} hint={t('member_hint')}><input inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>}
          <Field label={t('role')}>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {roles.map((r) => <option key={r} value={r}>{t(`role_${r}`)}</option>)}
            </select>
          </Field>
          <Field label={t('district')}>
            <Chips multi value={form.districts} onChange={(v) => setForm({ ...form, districts: v })} options={districts.map((d) => ({ value: d, label: d }))} />
          </Field>
        </Modal>
      )}
    </div>
  );
}

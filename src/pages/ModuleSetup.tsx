import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import ModuleSettings from '../components/ModuleSettings';
import Icon from '../components/Icon';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { saveRestaurantSettings } from '../services/operations';
import type { ModuleConfiguration } from '../types';

export default function ModuleSetup() {
  const { db, settings, ready, moduleSetupReady, moduleSetupComplete } = useRestaurantData();
  const navigate = useNavigate();
  const [name, setName] = useState(settings.name);
  const [modules, setModules] = useState<ModuleConfiguration>(settings.modules);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setName(settings.name); setModules(settings.modules); }, [settings.name, settings.modules]);

  async function complete(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      await saveRestaurantSettings(db, { ...settings, name, modules });
      await db.meta.put({ key: 'module-setup-complete', value: true });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a configuração inicial.');
    } finally { setSaving(false); }
  }

  if (!ready || !moduleSetupReady) return <div className="auth-loading" role="status"><span className="spinner" /> Preparando o estabelecimento…</div>;
  if (moduleSetupComplete) return <Navigate to="/" replace />;

  return <main className="module-setup-page">
    <header className="module-setup-brand"><span className="brand-mark"><Icon name="utensils" /></span><span><strong>Painel Delivery</strong><small>Configuração inicial</small></span></header>
    <form className="module-setup-card" onSubmit={(event) => void complete(event)}>
      <span className="section-kicker">Primeiro acesso</span>
      <h1>Configure sua operação</h1>
      <p className="module-setup-intro">Informe o nome do estabelecimento e escolha como atende. Você poderá alterar tudo depois em Configurações.</p>
      {error && <p className="error-message" role="alert">{error}</p>}
      <div className="field module-setup-name"><label htmlFor="setup-name">Nome do estabelecimento</label><input id="setup-name" value={name} onChange={(event) => setName(event.target.value)} required /></div>
      <ModuleSettings value={modules} onChange={setModules} />
      <div className="module-setup-actions"><span>Os registros de demonstração e históricos não serão apagados.</span><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar e continuar'}</button></div>
    </form>
  </main>;
}

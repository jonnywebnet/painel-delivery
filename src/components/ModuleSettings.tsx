import type { FeatureModule, ModuleConfiguration, ServiceMode } from '../types';
import { FEATURE_MODULE_OPTIONS, SERVICE_MODE_OPTIONS } from '../modules/moduleConfig';

interface ModuleSettingsProps {
  value: ModuleConfiguration;
  onChange: (value: ModuleConfiguration) => void;
}

export default function ModuleSettings({ value, onChange }: ModuleSettingsProps) {
  function updateMode(mode: ServiceMode, enabled: boolean) {
    onChange({ ...value, modes: { ...value.modes, [mode]: enabled } });
  }

  function updateFeature(feature: FeatureModule, enabled: boolean) {
    onChange({ ...value, features: { ...value.features, [feature]: enabled } });
  }

  return <section className="panel settings-section module-settings">
    <div className="panel-heading"><div><span className="section-kicker">Plataforma modular</span><h2>Modalidades e módulos</h2><p>Escolha os canais de atendimento e os recursos relevantes para esta operação. As alterações são aplicadas ao salvar.</p></div></div>
    <fieldset className="module-choice-group">
      <legend>Modalidades de atendimento</legend>
      <div className="module-choice-grid">
        {SERVICE_MODE_OPTIONS.map((mode) => <label className="module-choice" key={mode.id}>
          <input type="checkbox" checked={value.modes[mode.id]} onChange={(event) => updateMode(mode.id, event.target.checked)} />
          <span><strong>{mode.label}</strong><small>{mode.description}</small></span>
        </label>)}
      </div>
    </fieldset>
    <fieldset className="module-choice-group">
      <legend>Módulos opcionais</legend>
      <div className="module-choice-grid">
        {FEATURE_MODULE_OPTIONS.map((feature) => <label className="module-choice" key={feature.id}>
          <input type="checkbox" checked={value.features[feature.id]} onChange={(event) => updateFeature(feature.id, event.target.checked)} />
          <span><strong>{feature.label}</strong><small>{feature.description}</small></span>
        </label>)}
      </div>
    </fieldset>
    <p className="field-hint">Mesas e salão depende do atendimento presencial; Comandas depende de Mesas e salão; Delivery e Retirada precisam da modalidade correspondente. O histórico permanece disponível mesmo quando uma opção é desativada. Módulos futuros podem ser configurados, mas suas telas operacionais serão entregues nas fases indicadas.</p>
  </section>;
}

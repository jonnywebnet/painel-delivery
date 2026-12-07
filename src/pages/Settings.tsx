import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { clearAndRestoreDemo, clearOperationalData, createOrder, exportBackup, importBackup, saveRestaurantSettings } from '../services/operations';
import type { OpeningHours } from '../types';
import { DEFAULT_SETTINGS } from '../database/seed';
import { downloadTextFile } from '../utils/download';
import { formatBRL, isRestaurantOpen, WEEKDAYS } from '../utils/operations';
import ModuleSettings from '../components/ModuleSettings';
import { getAvailableFulfillments } from '../modules/moduleConfig';

export default function Settings() {
  const { db, products, settings } = useRestaurantData();
  const [draft, setDraft] = useState(settings);
  const [categoryDraft, setCategoryDraft] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const importInput = useRef<HTMLInputElement>(null);
  const open = isRestaurantOpen(settings);

  useEffect(() => setDraft(settings), [settings]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setNotice(''); setError('');
    try { await saveRestaurantSettings(db, draft); setNotice('Configurações salvas e aplicadas aos módulos.'); }
    catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível salvar as configurações.'); }
    finally { setSaving(false); }
  }

  async function addCategory() {
    const value = categoryDraft.trim();
    if (!value || settings.categories.some((item) => item.toLocaleLowerCase('pt-BR') === value.toLocaleLowerCase('pt-BR'))) { setError('Informe uma categoria nova.'); return; }
    try { await saveRestaurantSettings(db, { ...settings, categories: [...settings.categories, value] }); setCategoryDraft(''); setError(''); setNotice('Categoria adicionada.'); }
    catch { setError('Não foi possível adicionar a categoria.'); }
  }

  async function removeCategory(category: string) {
    const remaining = settings.categories.filter((item) => item !== category);
    if (!remaining.length) { setError('Mantenha ao menos uma categoria.'); return; }
    const linked = await db.products.where('category').equals(category).toArray();
    let target = '';
    if (linked.length) {
      const answer = window.prompt(`A categoria possui ${linked.length} produto(s). Digite a categoria de destino (${remaining.join(', ')}):`, remaining[0]);
      if (answer === null) return;
      target = remaining.find((item) => item.toLocaleLowerCase('pt-BR') === answer.trim().toLocaleLowerCase('pt-BR')) ?? '';
      if (!target) { setError('Escolha uma categoria existente para transferir os produtos.'); return; }
    } else if (!window.confirm(`Excluir a categoria “${category}”?`)) return;
    try {
      await db.transaction('rw', db.products, db.settings, async () => {
        if (linked.length) await db.products.bulkPut(linked.map((product) => ({ ...product, category: target, updatedAt: new Date().toISOString() })));
        await db.settings.put({ key: 'restaurant', value: { ...settings, categories: remaining } });
      });
      setNotice(linked.length ? `Produtos transferidos para ${target}. Categoria removida.` : 'Categoria removida.'); setError('');
    } catch { setError('Não foi possível atualizar a categoria.'); }
  }

  async function backup() {
    try { const file = await exportBackup(db); downloadTextFile(`fjord-fogo-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(file, null, 2), 'application/json;charset=utf-8'); setNotice('Backup JSON exportado. Guarde-o em local seguro.'); }
    catch { setError('Não foi possível exportar o backup.'); }
  }

  async function importFile(file?: File) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setError('O backup excede o limite de 10 MB.'); return; }
    if (!window.confirm('Importar este backup substituirá os dados atuais deste perfil. Deseja continuar?')) return;
    setSaving(true); setError(''); setNotice('');
    try { const parsed: unknown = JSON.parse(await file.text()); await importBackup(db, parsed); setNotice('Backup validado e importado com sucesso.'); }
    catch (err) { setError(err instanceof Error ? err.message : 'JSON inválido; os dados atuais foram preservados.'); }
    finally { setSaving(false); if (importInput.current) importInput.current.value = ''; }
  }

  async function restore() {
    if (!window.confirm('Restaurar a demonstração inicial apagará as alterações deste perfil. Esta ação não pode ser desfeita. Continuar?')) return;
    setSaving(true); setError(''); setNotice('');
    try { await clearAndRestoreDemo(db); setDraft(DEFAULT_SETTINGS); setNotice('Demonstração inicial restaurada.'); }
    catch { setError('Não foi possível restaurar a demonstração. A base anterior foi mantida quando a transação permitiu.'); }
    finally { setSaving(false); }
  }

  async function clearData() {
    if (!window.confirm('Limpar produtos, clientes, pedidos e despesas deste perfil? A base ficará vazia e não será preenchida automaticamente.')) return;
    setSaving(true); setError(''); setNotice('');
    try { await clearOperationalData(db); setNotice('Registros apagados. A base limpa foi preservada sem semeadura automática.'); }
    catch { setError('Não foi possível limpar os dados.'); }
    finally { setSaving(false); }
  }

  async function simulateOnce() {
    const fulfillments = getAvailableFulfillments(settings.modules);
    if (!fulfillments.length) { setError('Ative ao menos uma modalidade de atendimento para simular um pedido.'); return; }
    const fulfillment = fulfillments[Math.floor(Math.random() * fulfillments.length)];
    const available = products.filter((product) => product.available && (product.priceCents > 0 || settings.minimumOrderCents === 0));
    if (!available.length) { setError('Não há produtos disponíveis com preço válido para simular uma venda. Reative ou ajuste um item do cardápio.'); return; }
    const first = available[Math.floor(Math.random() * available.length)];
    const second = available[Math.floor(Math.random() * available.length)];
    const quantity = Math.max(1, first.priceCents > 0 ? Math.ceil(settings.minimumOrderCents / first.priceCents) : 1);
    const items = [{ productId: first.id, quantity }, ...(Math.random() > 0.5 ? [{ productId: second.id, quantity: 1 }] : [])];
    try {
      const order = await createOrder(db, { customerName: 'Pedido simulado', phone: '', address: fulfillment === 'delivery' ? 'Endereço de teste' : '', neighborhood: '', fulfillment, paymentMethod: 'pix', items, notes: 'Pedido criado pelo simulador da demonstração.' });
      setNotice(`Pedido de demonstração #${order.number} registrado na fila.`); setError('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível simular um pedido.'); }
  }

  function updateDay(day: string, value: OpeningHours) { setDraft((current) => ({ ...current, openingHours: { ...current.openingHours, [day]: value } })); }

  return (
    <main className="app-main">
      <div className="topbar"><div><span className="date-label">PERSONALIZE A DEMONSTRAÇÃO</span><h1>Configurações</h1></div><span className={`store-status ${open ? 'store-open' : 'store-closed'}`}><span />{open ? 'Aberto' : 'Fechado'}</span></div>
      {notice && <p className="success-message" role="status"><Icon name="check" />{notice}</p>}{error && <p className="error-message" role="alert">{error}</p>}
      <form className="settings-form" onSubmit={(event) => void save(event)}>
        <ModuleSettings value={draft.modules} onChange={(modules) => setDraft((current) => ({ ...current, modules }))} />
        <section className="panel settings-section"><div className="panel-heading"><div><span className="section-kicker">Identidade</span><h2>Restaurante</h2></div></div><div className="settings-grid"><div className="field"><label htmlFor="restaurant-name">Nome do restaurante</label><input id="restaurant-name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></div><div className="field"><label htmlFor="restaurant-phone">Telefone</label><input id="restaurant-phone" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} /></div><div className="field"><label htmlFor="restaurant-address">Endereço</label><input id="restaurant-address" value={draft.address} onChange={(event) => setDraft({ ...draft, address: event.target.value })} /></div><div className="field"><label htmlFor="restaurant-logo">URL do logotipo (opcional)</label><input id="restaurant-logo" value={draft.logoUrl} onChange={(event) => setDraft({ ...draft, logoUrl: event.target.value })} /></div><div className="field field-wide"><label htmlFor="restaurant-description">Descrição</label><textarea id="restaurant-description" rows={2} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></div></div></section>
        <section className="panel settings-section"><div className="panel-heading"><div><span className="section-kicker">Operação</span><h2>Funcionamento e entrega</h2></div></div><div className="settings-grid"><div className="field"><label htmlFor="manual-open">Controle da loja</label><select id="manual-open" value={draft.manualOpen === null ? 'auto' : String(draft.manualOpen)} onChange={(event) => setDraft({ ...draft, manualOpen: event.target.value === 'auto' ? null : event.target.value === 'true' })}><option value="auto">Automático conforme horários</option><option value="true">Aberta manualmente</option><option value="false">Fechada manualmente</option></select><small className="field-hint">{draft.manualOpen === null ? 'Os horários abaixo determinam se o PDV aceita novos pedidos.' : 'O controle manual prevalece sobre a agenda.'}</small></div><div className="field"><label htmlFor="prep-time">Tempo médio de preparo (min)</label><input id="prep-time" type="number" min="1" value={draft.averagePrepMinutes} onChange={(event) => setDraft({ ...draft, averagePrepMinutes: Number(event.target.value) })} /></div><div className="field"><label htmlFor="delivery-time">Tempo médio de entrega (min)</label><input id="delivery-time" type="number" min="1" value={draft.averageDeliveryMinutes} onChange={(event) => setDraft({ ...draft, averageDeliveryMinutes: Number(event.target.value) })} /></div><div className="field"><label htmlFor="minimum-order">Pedido mínimo (R$)</label><input id="minimum-order" inputMode="decimal" value={(draft.minimumOrderCents / 100).toFixed(2).replace('.', ',')} onChange={(event) => setDraft({ ...draft, minimumOrderCents: Math.max(0, Math.round(Number(event.target.value.replace(',', '.')) * 100) || 0) })} /></div><div className="field"><label htmlFor="default-fee">Taxa padrão de entrega (R$)</label><input id="default-fee" inputMode="decimal" value={(draft.defaultDeliveryFeeCents / 100).toFixed(2).replace('.', ',')} onChange={(event) => setDraft({ ...draft, defaultDeliveryFeeCents: Math.max(0, Math.round(Number(event.target.value.replace(',', '.')) * 100) || 0) })} /></div></div>
          <h3>Horários por dia</h3><div className="hours-grid">{WEEKDAYS.map((day) => { const value = draft.openingHours[day] ?? { open: '11:30', close: '22:00', closed: false }; return <div className="hours-row" key={day}><strong>{day}</strong><label><input type="checkbox" checked={!value.closed} onChange={(event) => updateDay(day, { ...value, closed: !event.target.checked })} /> Aberto</label><label className="hours-time">Abre <input type="time" value={value.open} disabled={value.closed} onChange={(event) => updateDay(day, { ...value, open: event.target.value })} /></label><label className="hours-time">Fecha <input type="time" value={value.close} disabled={value.closed} onChange={(event) => updateDay(day, { ...value, close: event.target.value })} /></label></div>; })}</div>
        </section>
        <section className="panel settings-section"><div className="panel-heading"><div><span className="section-kicker">Preferências</span><h2>Visual e navegação</h2></div></div><div className="settings-grid"><div className="field"><label htmlFor="theme">Tema</label><select id="theme" value={draft.theme} onChange={(event) => setDraft({ ...draft, theme: event.target.value as 'light' | 'dark' })}><option value="light">Claro</option><option value="dark">Escuro</option></select></div><div className="field"><label htmlFor="order-view">Visualização padrão de pedidos</label><select id="order-view" value={draft.defaultOrderView} onChange={(event) => setDraft({ ...draft, defaultOrderView: event.target.value as 'kanban' | 'list' })}><option value="kanban">Kanban</option><option value="list">Lista</option></select></div><div className="field"><label htmlFor="menu-view">Visualização padrão do cardápio</label><select id="menu-view" value={draft.defaultMenuView} onChange={(event) => setDraft({ ...draft, defaultMenuView: event.target.value as 'grid' | 'list' })}><option value="grid">Grade</option><option value="list">Lista</option></select></div><label className="check-line"><input type="checkbox" checked={draft.visualNotifications} onChange={(event) => setDraft({ ...draft, visualNotifications: event.target.checked })} /> Notificações visuais</label></div></section>
        <section className="panel settings-section"><div className="panel-heading"><div><span className="section-kicker">Catálogo</span><h2>Categorias</h2></div></div><div className="category-admin"><div className="category-pills">{settings.categories.map((category) => <span className="category-pill" key={category}>{category}<button type="button" aria-label={`Excluir ${category}`} onClick={() => void removeCategory(category)}>×</button></span>)}</div><div className="category-add"><label className="sr-only" htmlFor="new-category">Nova categoria</label><input id="new-category" value={categoryDraft} onChange={(event) => setCategoryDraft(event.target.value)} placeholder="Nova categoria" /><button type="button" className="button button-secondary" onClick={() => void addCategory()}>Adicionar</button></div></div></section>
        <div className="settings-save"><span>Alterações são aplicadas após salvar.</span><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar configurações'}</button></div>
      </form>
      <section className="panel settings-section simulator-card"><div className="panel-heading"><div><span className="section-kicker">Modo demonstração</span><h2>Simulador de operação</h2><p>Pedidos fictícios entram na fila real deste perfil e podem ser processados pelos módulos.</p></div><span className={`simulator-indicator ${settings.simulatorEnabled ? 'simulator-on' : ''}`}>{settings.simulatorEnabled ? 'Ativo' : 'Desligado'}</span></div><div className="simulator-actions"><label className="check-line simulator-toggle"><input type="checkbox" checked={settings.simulatorEnabled} onChange={(event) => { if (event.target.checked && !open) { setError('Abra a loja para iniciar o simulador.'); return; } void saveRestaurantSettings(db, { ...settings, simulatorEnabled: event.target.checked }).then(() => { setError(''); setNotice(event.target.checked ? 'Simulador ativado; a próxima venda será gerada entre 30 e 90 segundos.' : 'Simulador interrompido.'); }).catch(() => setError('Não foi possível alterar o simulador.')); }} /> Simular movimento automaticamente</label><button type="button" className="button button-secondary" onClick={() => void simulateOnce()}><Icon name="plus" /> Simular novo pedido</button></div><p className="field-hint">Apenas uma aba do navegador mantém o gerador ativo por perfil. Fechar a loja, desligar o controle ou sair da sessão interrompe a geração.</p></section>
      <section className="panel settings-section"><div className="panel-heading"><div><span className="section-kicker">Seus dados locais</span><h2>Backup e restauração</h2><p>Os registros ficam no IndexedDB deste navegador e perfil. Limpar o armazenamento do navegador pode removê-los.</p></div></div><div className="data-actions"><button className="button button-secondary" type="button" onClick={() => void backup()}><Icon name="download" /> Exportar backup JSON</button><button className="button button-secondary" type="button" onClick={() => importInput.current?.click()}><Icon name="upload" /> Importar backup validado</button><input ref={importInput} className="sr-only" type="file" accept="application/json,.json" onChange={(event) => void importFile(event.target.files?.[0])} /><button className="button button-secondary" type="button" disabled={saving} onClick={() => void restore()}>Restaurar dados iniciais</button><button className="button button-danger" type="button" disabled={saving} onClick={() => void clearData()}>Limpar registros</button></div><p className="field-hint">Exportação e importação são locais; nenhum dado é enviado a um serviço pago ou backend próprio.</p></section>
      <p className="demo-data-note">Valores do ponto de venda: pedido mínimo {formatBRL(settings.minimumOrderCents)} · taxa padrão {formatBRL(settings.defaultDeliveryFeeCents)}. {products.length} produtos nesta base.</p>
    </main>
  );
}

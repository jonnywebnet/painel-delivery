import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductForm from '../components/ProductForm';
import type { ProductFormValues } from '../components/ProductForm';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { duplicateProduct, saveProduct } from '../services/operations';
import type { Product } from '../types';
import { formatBRL } from '../utils/operations';

export default function Menu() {
  const { db, products, orders, settings } = useRestaurantData();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todas');
  const [availability, setAvailability] = useState('all');
  const [sort, setSort] = useState('name');
  const [view, setView] = useState<'grid' | 'list'>(settings.defaultMenuView);
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const sales = useMemo(() => {
    const counts = new Map<string, number>();
    orders.filter((order) => order.status === 'completed').forEach((order) => order.items.forEach((line) => counts.set(line.productId, (counts.get(line.productId) ?? 0) + line.quantity)));
    return counts;
  }, [orders]);
  const visible = useMemo(() => products.filter((product) => {
    const matchesText = `${product.name} ${product.description} ${product.category}`.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR'));
    return matchesText && (category === 'Todas' || product.category === category) && (availability === 'all' || (availability === 'available' ? product.available : !product.available));
  }).sort((a, b) => sort === 'price' ? a.priceCents - b.priceCents : sort === 'sales' ? (sales.get(b.id) ?? 0) - (sales.get(a.id) ?? 0) : a.name.localeCompare(b.name, 'pt-BR')), [products, search, category, availability, sort, sales]);

  async function save(values: ProductFormValues) {
    setSaving(true); setError(''); setNotice('');
    try {
      await saveProduct(db, values, editing?.id);
      setNotice(editing ? 'Produto atualizado.' : 'Produto adicionado ao catálogo.');
      setFormOpen(false); setEditing(null);
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível salvar o produto.'); }
    finally { setSaving(false); }
  }

  async function toggleProduct(product: Product, field: 'available' | 'featured') {
    const { id, createdAt: _createdAt, updatedAt: _updatedAt, ...values } = product;
    try { await saveProduct(db, { ...values, [field]: !product[field] }, id); setNotice(field === 'available' ? (product.available ? 'Produto pausado.' : 'Produto reativado.') : (product.featured ? 'Destaque removido.' : 'Produto destacado.')); }
    catch (err) { setError(err instanceof Error ? err.message : 'Falha ao atualizar produto.'); }
  }

  async function remove(product: Product) {
    if (!window.confirm(`Excluir “${product.name}” do catálogo? Os pedidos antigos preservam seu histórico.`)) return;
    try { await db.products.delete(product.id); setNotice('Produto removido.'); }
    catch { setError('Não foi possível excluir o produto. Tente novamente.'); }
  }

  async function copy(product: Product) {
    try { await duplicateProduct(db, product); setNotice(`Cópia de “${product.name}” criada e pausada.`); }
    catch { setError('Não foi possível duplicar o produto.'); }
  }

  return (
    <main className="app-main">
      <div className="topbar"><div><span className="date-label">GESTÃO DO RESTAURANTE</span><h1>Cardápio</h1></div><span className="online-pill"><span /> {settings.name}</span></div>
      <section className="module-intro"><div><span className="section-kicker">Catálogo comercial</span><h2>Produtos da casa</h2><p>Preço e disponibilidade são compartilhados com o ponto de venda.</p></div><Link className="button button-primary" to="/novo-pedido"><Icon name="cart" /> Abrir PDV</Link><button className="button button-primary" type="button" onClick={() => { setEditing(null); setFormOpen(true); }}><Icon name="plus" /> Novo produto</button></section>
      <section className="ops-toolbar" aria-label="Filtros do catálogo">
        <label className="search-box" htmlFor="product-search"><Icon name="search" /><span className="sr-only">Buscar produtos</span><input id="product-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome ou descrição…" /></label>
        <label className="select-box"><span className="sr-only">Categoria</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="Todas">Todas as categorias</option>{settings.categories.map((item) => <option key={item}>{item}</option>)}</select><Icon name="chevron" /></label>
        <label className="select-box"><span className="sr-only">Disponibilidade</span><select value={availability} onChange={(event) => setAvailability(event.target.value)}><option value="all">Qualquer status</option><option value="available">Disponíveis</option><option value="paused">Pausados</option></select><Icon name="chevron" /></label>
        <label className="select-box"><span className="sr-only">Ordenação</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="name">Nome</option><option value="price">Menor preço</option><option value="sales">Mais vendidos</option></select><Icon name="chevron" /></label>
        <div className="view-toggle" aria-label="Modo de visualização"><button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')}>Grade</button><button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>Lista</button></div>
      </section>
      <p className="results-line">{visible.length} {visible.length === 1 ? 'produto' : 'produtos'} · {products.filter((product) => product.available).length} disponíveis</p>
      {notice && <p className="success-message" role="status"><Icon name="check" />{notice}</p>}{error && <p className="error-message" role="alert">{error}</p>}
      {!visible.length ? <div className="empty-state"><div className="empty-icon"><Icon name="menu" /></div><h2>{products.length ? 'Nenhum produto encontrado' : 'Seu catálogo está vazio'}</h2><p>Altere os filtros ou adicione o primeiro item ao cardápio.</p><button className="button button-primary" type="button" onClick={() => { setEditing(null); setFormOpen(true); }}>Adicionar produto</button></div> : (
        <div className={`product-grid ${view === 'list' ? 'product-list' : ''}`}>
          {visible.map((product) => <article className={`product-tile ${!product.available ? 'is-paused' : ''}`} key={product.id}>
            <div className="product-tile-image"><img src={product.image} alt={product.name} loading="lazy" />{product.featured && <span className="featured-tag"><Icon name="star" /> Destaque</span>}<span className={`availability-tag ${product.available ? 'is-available' : 'is-unavailable'}`}>{product.available ? 'Disponível' : 'Pausado'}</span></div>
            <div className="product-tile-body"><span className="recipe-category">{product.category}</span><h3>{product.name}</h3><p>{product.description || product.cuisine}</p><div className="product-price-row"><strong>{formatBRL(product.priceCents)}</strong><span>{product.prepMinutes} min</span></div><div className="product-actions"><button className="button button-secondary" type="button" onClick={() => { setEditing(product); setFormOpen(true); }}><Icon name="edit" /> Editar</button><button className="icon-button" type="button" onClick={() => void toggleProduct(product, 'available')} aria-label={product.available ? 'Pausar vendas' : 'Reativar vendas'} title={product.available ? 'Pausar vendas' : 'Reativar vendas'}>{product.available ? 'Ⅱ' : '▶'}</button><button className="icon-button" type="button" onClick={() => void toggleProduct(product, 'featured')} aria-label={product.featured ? 'Remover destaque' : 'Destacar produto'} title={product.featured ? 'Remover destaque' : 'Destacar produto'}><Icon name="star" /></button><button className="icon-button" type="button" onClick={() => void copy(product)} aria-label="Duplicar produto" title="Duplicar"><Icon name="copy" /></button><button className="icon-button danger-icon" type="button" onClick={() => void remove(product)} aria-label="Excluir produto" title="Excluir"><Icon name="trash" /></button></div></div>
          </article>)}
        </div>
      )}
      {formOpen && <ProductForm product={editing} categories={settings.categories} saving={saving} onSubmit={save} onCancel={() => { if (!saving) setFormOpen(false); }} />}
    </main>
  );
}

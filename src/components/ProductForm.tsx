import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Product } from '../types';
import { formatBRL, parseBRLToCents } from '../utils/operations';
import Icon from './Icon';

export type ProductFormValues = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;
interface ProductFormProps {
  product: Product | null;
  categories: string[];
  saving: boolean;
  onSubmit: (values: ProductFormValues) => Promise<void>;
  onCancel: () => void;
}

const blank: ProductFormValues = { name: '', description: '', image: '', category: 'Pratos principais', cuisine: 'Nórdica', priceCents: 2500, costCents: undefined, prepMinutes: 20, available: true, featured: false };
const priceInput = (cents?: number) => cents === undefined ? '' : (cents / 100).toFixed(2).replace('.', ',');

export default function ProductForm({ product, categories, saving, onSubmit, onCancel }: ProductFormProps) {
  const [values, setValues] = useState<ProductFormValues>(product ? { ...product } : { ...blank, category: categories[0] ?? blank.category });
  const [price, setPrice] = useState(priceInput(product?.priceCents ?? blank.priceCents));
  const [cost, setCost] = useState(priceInput(product?.costCents));
  const [error, setError] = useState('');

  useEffect(() => {
    const next = product ? { ...product } : { ...blank, category: categories[0] ?? blank.category };
    setValues(next); setPrice(priceInput(next.priceCents)); setCost(priceInput(next.costCents)); setError('');
  }, [product, categories]);

  function update<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function handleImageFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Escolha um arquivo de imagem válido.'); return; }
    if (file.size > 2 * 1024 * 1024) { setError('A imagem deve ter no máximo 2 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') { update('image', reader.result); setError(''); } };
    reader.onerror = () => setError('Não foi possível ler a imagem selecionada.');
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!values.name.trim() || !values.category || !values.image.trim()) { setError('Preencha nome, categoria e imagem do produto.'); return; }
    const priceCents = parseBRLToCents(price);
    const costCents = cost.trim() ? parseBRLToCents(cost) : undefined;
    if (priceCents <= 0 || (costCents !== undefined && costCents < 0)) { setError('Informe um preço válido e, se desejar, um custo estimado.'); return; }
    if (!Number.isInteger(values.prepMinutes) || values.prepMinutes < 0) { setError('O tempo de preparo deve ser um inteiro maior ou igual a zero.'); return; }
    setError('');
    await onSubmit({ ...values, name: values.name.trim(), description: values.description.trim(), image: values.image.trim(), cuisine: values.cuisine.trim(), priceCents, costCents });
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onCancel(); }}>
      <section className="modal-card ops-modal" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
        <div className="modal-header"><div><span className="section-kicker">Catálogo comercial</span><h2 id="product-form-title">{product ? 'Editar produto' : 'Novo produto'}</h2></div><button className="icon-button" type="button" onClick={onCancel} disabled={saving} aria-label="Fechar formulário"><Icon name="close" /></button></div>
        <p className="modal-description">Cadastre nome, preço e disponibilidade; o histórico dos pedidos mantém uma cópia dos dados vendidos.</p>
        <form onSubmit={handleSubmit} className="ops-form-grid">
          <div className="field"><label htmlFor="product-name">Nome</label><input id="product-name" value={values.name} onChange={(event) => update('name', event.target.value)} required maxLength={80} /></div>
          <div className="field"><label htmlFor="product-category">Categoria</label><select id="product-category" value={values.category} onChange={(event) => update('category', event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></div>
          <div className="field field-wide"><label htmlFor="product-description">Descrição</label><textarea id="product-description" rows={2} value={values.description} onChange={(event) => update('description', event.target.value)} maxLength={240} /></div>
          <div className="field field-wide"><label htmlFor="product-image">URL ou caminho da imagem</label><input id="product-image" value={values.image} onChange={(event) => update('image', event.target.value)} placeholder="https://… ou /images/…" /><label className="file-field" htmlFor="product-image-file">Selecionar imagem local (até 2 MB)<input id="product-image-file" type="file" accept="image/*" onChange={(event) => handleImageFile(event.target.files?.[0])} /></label>{values.image && <img className="product-preview" src={values.image} alt="Prévia do produto" />}</div>
          <div className="field"><label htmlFor="product-price">Preço (R$)</label><input id="product-price" inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} required placeholder="29,90" /></div>
          <div className="field"><label htmlFor="product-cost">Custo estimado (R$)</label><input id="product-cost" inputMode="decimal" value={cost} onChange={(event) => setCost(event.target.value)} placeholder="Opcional" /></div>
          <div className="field"><label htmlFor="product-cuisine">Tipo de cozinha</label><input id="product-cuisine" value={values.cuisine} onChange={(event) => update('cuisine', event.target.value)} /></div>
          <div className="field"><label htmlFor="product-prep">Tempo de preparo (min)</label><input id="product-prep" type="number" min="0" step="1" value={values.prepMinutes} onChange={(event) => update('prepMinutes', Number(event.target.value))} /></div>
          <div className="ops-checkbox-row field-wide"><label><input type="checkbox" checked={values.available} onChange={(event) => update('available', event.target.checked)} /> Disponível para venda</label><label><input type="checkbox" checked={values.featured} onChange={(event) => update('featured', event.target.checked)} /> Produto em destaque</label></div>
          {error && <p className="error-message field-wide" role="alert">{error}</p>}
          <div className="modal-actions field-wide"><button className="button button-secondary" type="button" onClick={onCancel} disabled={saving}>Cancelar</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Salvando…' : product ? `Salvar · ${formatBRL(parseBRLToCents(price))}` : 'Adicionar produto'}</button></div>
        </form>
      </section>
    </div>
  );
}

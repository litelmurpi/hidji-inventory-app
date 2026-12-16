import { useOutletContext } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Plus, Search, Trash2, X } from 'lucide-react'
import { apiRequest } from '../services/api.js'
import { Notice, Panel } from '../components/gm/GmPrimitives.jsx'
import { fieldClass } from '../components/gm/gmUtils.js'

const categories = [
  { value: 'Semua', label: 'Semua' },
  { value: 'Coffee', label: 'Kopi' },
  { value: 'Matcha', label: 'Matcha' },
  { value: 'Non-Coffee', label: 'Non-Coffee' },
  { value: 'Snack', label: 'Snack' },
]
const emptyIngredient = () => ({ material: '', qty: '', unit: 'gram' })
const menuPath = (id) => '/menus/' + encodeURIComponent(id)
const variantPayload = (variant) => ({
  label: variant.label.trim(),
  price: Number(variant.price),
  active: variant.onSale,
  recipe_verified: true,
  recipe: variant.recipe.map(({ material, qty }) => ({ material_id: material, quantity: Number(qty) })),
})

function MenusPage() {
  const refreshVersion = useOutletContext()
  const [menus, setMenus] = useState([])
  const [materials, setMaterials] = useState([])
  const [demo, setDemo] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Semua')
  const [variants, setVariants] = useState([])
  const [variantErrors, setVariantErrors] = useState({})
  const [notice, setNotice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [saving, setSaving] = useState('')
  const [showCreate, setShowCreate] = useState(false)

  const loadMenus = useCallback(async () => {
    try {
      const response = await apiRequest('/menus')
      const usingDemo = Array.isArray(response?.menus)
      const records = usingDemo ? response.menus : response?.data
      if (!Array.isArray(records)) throw new Error('Data daftar menu tidak valid.')
      const materialList = usingDemo
        ? response.materials.map((name) => ({ id: name, name }))
        : (await apiRequest('/materials')).data
      setDemo(usingDemo)
      setMenus(records)
      setMaterials(materialList)
      const firstMenu = records[0]
      setSelectedId(firstMenu?.id || '')
      setVariants(toVariants(firstMenu))
      setPageError('')
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Menu gagal dimuat.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(loadMenus)
  }, [loadMenus, refreshVersion])

  const selected = menus.find((menu) => menu.id === selectedId)
  const filteredMenus = useMemo(() => menus.filter((menu) => {
    const matchesText = `${menu.name} ${menu.category} ${menu.id}`.toLowerCase().includes(search.toLowerCase().trim())
    return matchesText && (category === 'Semua' || menu.category === category)
  }), [menus, search, category])

  function chooseMenu(menu) {
    setSelectedId(menu.id)
    setVariants(toVariants(menu))
    setVariantErrors({})
    setNotice(null)
  }

  function updateVariant(index, key, value) {
    setVariants((current) => current.map((variant, variantIndex) => (
      variantIndex === index ? { ...variant, [key]: value } : variant
    )))
    setVariantErrors((current) => ({ ...current, [index]: '' }))
  }

  function updateIngredient(variantIndex, ingredientIndex, key, value) {
    setVariants((current) => current.map((variant, index) => (
      index === variantIndex
        ? { ...variant, recipe: variant.recipe.map((ingredient, row) => row === ingredientIndex ? { ...ingredient, [key]: value } : ingredient) }
        : variant
    )))
    setVariantErrors((current) => ({ ...current, [variantIndex]: '' }))
  }

  function saveMenu(menu, updatedVariants, message) {
    const normalizedVariants = updatedVariants.map((variant) => ({
      ...variant,
      price: Number(variant.price),
      recipe: variant.recipe.map((item) => ({ ...item, qty: Number(item.qty) })),
    }))
    const updatedMenu = {
      ...menu,
      variants: normalizedVariants,
      recipe: normalizedVariants[0]?.recipe || [],
      price: normalizedVariants[0]?.price ?? menu.price,
    }
    return apiRequest('/menus', { method: 'POST', body: updatedMenu }).then(() => {
      setMenus((current) => current.map((item) => item.id === menu.id ? updatedMenu : item))
      setVariants(normalizedVariants)
      setNotice({ type: 'success', message })
    })
  }

  async function saveVariant(index) {
    const variant = variants[index]
    if (!selected || !variant) return
    const error = validateVariant(variant)
    if (error) {
      setVariantErrors((current) => ({ ...current, [index]: error }))
      return
    }
    const updatedVariants = variants.map((item, variantIndex) => variantIndex === index ? { ...item, verified: true } : item)
    setSaving(variant.id)
    setNotice(null)
    try {
      if (demo) {
        await saveMenu(selected, updatedVariants, 'Resep ' + variant.label + ' disimpan.')
      } else {
        const path = menuPath(selected.id) + '/variants'
        const response = await apiRequest(variant.isNew ? path : path + '/' + encodeURIComponent(variant.code), {
          method: variant.isNew ? 'POST' : 'PATCH',
          body: variant.isNew ? { code: variant.code, ...variantPayload(variant) } : variantPayload(variant),
        })
        const saved = response.data
        setMenus((current) => current.map((menu) => {
          if (menu.id !== selected.id) return menu
          return { ...menu, variants: variant.isNew
            ? [...menu.variants, saved]
            : menu.variants.map((item) => item.code === saved.code ? saved : item) }
        }))
        setVariants((current) => current.map((item) => item.id === variant.id ? toVariants({ variants: [saved] })[0] : item))
        setNotice({ type: 'success', message: 'Resep ' + saved.label + ' disimpan.' })
      }
    } catch (saveError) {
      setNotice({ type: 'error', message: saveError instanceof Error ? saveError.message : 'Resep gagal disimpan.' })
    } finally {
      setSaving('')
    }
  }

  async function toggleMenuVisibility() {
    if (!selected) return
    const updatedMenu = { ...selected, active: selected.active === false }
    setSaving('visibility')
    try {
      if (demo) await apiRequest('/menus', { method: 'POST', body: updatedMenu })
      else await apiRequest(menuPath(selected.id), { method: 'PATCH', body: { active: updatedMenu.active } })
      setMenus((current) => current.map((menu) => menu.id === selected.id ? updatedMenu : menu))
      setNotice({ type: 'success', message: updatedMenu.active ? 'Menu ditampilkan di kasir.' : 'Menu disembunyikan dari kasir.' })
    } catch (toggleError) {
      setNotice({ type: 'error', message: toggleError instanceof Error ? toggleError.message : 'Status menu gagal diperbarui.' })
    } finally {
      setSaving('')
    }
  }

  return (
    <div>
      {(pageError || notice) && <Notice notice={pageError ? { type: 'error', message: pageError } : notice} onDismiss={() => { setNotice(null); setPageError('') }} />}
      <div className="grid items-start gap-2.5 md:grid-cols-[minmax(180px,0.42fr)_minmax(0,1.58fr)]">
        <Panel
          title="Daftar Menu"
          action={
            <button aria-label="Tambah Menu" disabled={Boolean(saving)} className="flex size-9 items-center justify-center rounded-md border border-border hover:bg-muted" onClick={() => setShowCreate(true)} type="button">
              <Plus className="size-3.5" />
            </button>
          }
        >
          <label className="relative mb-2 block">
            <Search aria-hidden="true" className="absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
            <span className="sr-only">Cari menu</span>
            <input className={`${fieldClass} min-h-10 rounded-md py-1 pl-8 text-sm`} onChange={(event) => setSearch(event.target.value)} placeholder="Cari menu..." value={search} />
          </label>
          <div className="mb-2 flex gap-1 overflow-x-auto pb-1">
            {categories.map((item) => (
              <button aria-pressed={category === item.value} className={`shrink-0 rounded-full px-2 py-1 text-xs ${category === item.value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`} key={item.value} onClick={() => setCategory(item.value)} type="button">{item.label}</button>
            ))}
          </div>
          <div className="max-h-[calc(100dvh-220px)] space-y-0.5 overflow-y-auto">
            {loading && <p className="py-4 text-sm text-muted-foreground">Memuat menu...</p>}
            {!loading && filteredMenus.map((menu) => {
              const status = menu.variants?.some((variant) => variant.verified || variant.bom_status === 'verified') || menu.recipe_verified
              const variantCount = toVariants(menu).length
              return (
                <button aria-pressed={selectedId === menu.id} disabled={Boolean(saving)} className={`w-full rounded-md border px-2 py-2 text-left transition-colors ${selectedId === menu.id ? 'border-brand/30 bg-brand-soft/60' : 'border-transparent hover:bg-muted'}`} key={menu.id} onClick={() => chooseMenu(menu)} type="button">
                  <div className="flex items-start justify-between gap-1">
                    <span className="text-sm font-semibold leading-tight">{menu.name}</span>
                    <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-sm ${status ? 'border-aman/30 text-aman' : 'border-menipis/30 text-menipis'}`}>{status ? '✓ Terverifikasi' : 'Draf resep'}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{menu.id} · {categoryName(menu.category)} · {variantCount} varian</p>
                </button>
              )
            })}
            {!loading && !pageError && !filteredMenus.length && <p className="rounded-md bg-muted p-3 text-center text-xs text-muted-foreground">Menu tidak ditemukan.</p>}
          </div>
        </Panel>

        <div className="min-w-0">
          {!selected ? (
            <Panel title="Resep / Bahan Baku"><p className="py-12 text-center text-sm text-muted-foreground">Pilih menu.</p></Panel>
          ) : (
            <div className="space-y-2.5">
              <Panel
                title={<span className="text-[13px]">{selected.name}</span>}
                subtitle={`${selected.id || 'Menu baru'} · ${categoryName(selected.category)}`}
                action={
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Tampil di kasir</span>
                    <Toggle ariaLabel="Tampilkan menu di kasir" checked={selected.active !== false} disabled={Boolean(saving)} onChange={toggleMenuVisibility} />
                  </div>
                }
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">Resep / Bahan Baku</p>
                  <button className="flex min-h-10 items-center gap-1 rounded-md border border-border px-2 text-xs font-medium hover:bg-muted" onClick={() => setVariants((current) => {
                    let number = current.length + 1
                    while (current.some((variant) => variant.code === 'V' + number)) number += 1
                    const code = 'V' + number
                    return [...current, { id: code, code, label: 'Varian baru', price: '', onSale: true, verified: false, recipe: [], isNew: true }]
                  })} type="button"><Plus className="size-3" />Tambah Varian</button>
                </div>
                {variants.length === 0 && <p className="mb-2 rounded-md border border-dashed border-border p-3 text-center text-xs text-muted-foreground">Belum ada resep.</p>}
              </Panel>
              {variants.map((variant, index) => (
                <VariantCard
                  key={variant.id || index}
                  errors={variantErrors[index]}
                  index={index}
                  demo={demo}
                  materials={materials}
                  onIngredientChange={(ingredientIndex, key, value) => updateIngredient(index, ingredientIndex, key, value)}
                  onRemoveIngredient={(ingredientIndex) => updateVariant(index, 'recipe', variant.recipe.filter((_, row) => row !== ingredientIndex))}
                  onAddIngredient={() => updateVariant(index, 'recipe', [...variant.recipe, emptyIngredient()])}
                  onChange={(key, value) => updateVariant(index, key, value)}
                  onSave={() => saveVariant(index)}
                  saving={saving === variant.id}
                  busy={Boolean(saving)}
                  variant={variant}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      {showCreate && <CreateMenuModal demo={demo} materials={materials} onClose={() => setShowCreate(false)} onCreated={(menu) => {
        setMenus((current) => [menu, ...current])
        setSelectedId(menu.id)
        setVariants(toVariants(menu))
        setShowCreate(false)
        setNotice({ type: 'success', message: 'Menu berhasil ditambahkan.' })
      }} />}
    </div>
  )
}

function VariantCard({ demo, variant, index, materials, errors, onChange, onIngredientChange, onRemoveIngredient, onAddIngredient, onSave, saving, busy }) {
  return (
    <section className="rounded-lg border border-border bg-card p-3 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex size-5 shrink-0 items-center justify-center rounded bg-muted text-xs font-bold">{variant.code || index + 1}</span>
          <span className={`rounded-full border px-1.5 py-0.5 text-sm ${variant.verified ? 'border-aman/30 text-aman' : 'border-border border-dashed text-muted-foreground'}`}>{variant.verified ? <span className="inline-flex items-center gap-1"><CheckCircle2 className="size-2.5" />Terverifikasi</span> : 'Draf resep'}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">Dijual <Toggle ariaLabel={`Jual varian ${variant.label}`} checked={variant.onSale !== false} onChange={(checked) => onChange('onSale', checked)} /></div>
      </div>

      <div className="mb-2 grid gap-2 sm:grid-cols-2">
        <label className="text-xs font-medium text-muted-foreground">Nama Varian
          <input className={`${fieldClass} mt-1 min-h-10 rounded-md px-2 py-1 text-xs`} onChange={(event) => onChange('label', event.target.value)} value={variant.label} />
        </label>
        <label className="text-xs font-medium text-muted-foreground">Harga
          <div className="relative mt-1"><span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">Rp</span><input className={`${fieldClass} min-h-10 rounded-md py-1 pl-7 pr-2 text-xs`} min="1" onChange={(event) => onChange('price', event.target.value)} step="1" type="number" value={variant.price} /></div>
        </label>
      </div>

      <p className="mb-1.5 text-xs text-muted-foreground">Resep / Bahan Baku</p>
      <div className="space-y-1.5">
        {variant.recipe.map((ingredient, ingredientIndex) => (
          <div className="grid grid-cols-[minmax(0,1fr)_76px_84px_32px] gap-1.5 sm:grid-cols-[minmax(0,1fr)_84px_92px_36px]" key={`${variant.id}-${ingredientIndex}`}>
            <select aria-label={`Bahan baku varian ${index + 1} baris ${ingredientIndex + 1}`} className={`${fieldClass} min-h-10 rounded-md px-1.5 py-1 text-xs`} onChange={(event) => onIngredientChange(ingredientIndex, 'material', event.target.value)} value={ingredient.material}>
              <option value="">Pilih bahan baku</option>
              {materials.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
            <input aria-label={`Takaran varian ${index + 1} baris ${ingredientIndex + 1}`} className={`${fieldClass} min-h-10 rounded-md px-1.5 py-1 text-xs`} min="0" onChange={(event) => onIngredientChange(ingredientIndex, 'qty', event.target.value)} placeholder="Takaran" step="any" type="number" value={ingredient.qty} />
            <IngredientUnit demo={demo} ingredient={ingredient} materials={materials} onChange={(value) => onIngredientChange(ingredientIndex, 'unit', value)} />
            <button aria-label={`Hapus bahan varian ${index + 1} baris ${ingredientIndex + 1}`} className="flex min-h-10 items-center justify-center rounded-md text-muted-foreground hover:bg-habis-soft hover:text-habis" onClick={() => onRemoveIngredient(ingredientIndex)} type="button"><Trash2 className="size-3" /></button>
          </div>
        ))}
        {!variant.recipe.length && <p className="rounded-md border border-dashed border-border p-3 text-center text-xs text-muted-foreground">Belum ada bahan.</p>}
      </div>

      <button className="mt-2 flex min-h-10 items-center gap-1 text-xs font-medium text-foreground hover:text-brand" onClick={onAddIngredient} type="button"><Plus className="size-3" />Tambah Bahan</button>
      {errors && <p className="mt-1 text-xs text-habis">{errors}</p>}
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
        <span className="text-xs text-muted-foreground">{variant.verified ? 'Terverifikasi' : 'Draf resep'}</span>
        <button className="min-h-10 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50" disabled={busy} onClick={onSave} type="button">{saving ? 'Menyimpan...' : 'Simpan Resep'}</button>
      </div>
    </section>
  )
}

function IngredientUnit({ demo, ingredient, materials, onChange }) {
  if (!demo) {
    const unit = materials.find((material) => material.id === ingredient.material)?.unit
    return <span className="flex items-center justify-center text-xs text-muted-foreground">{unit || '–'}</span>
  }
  return (
    <select aria-label="Satuan bahan" className={fieldClass} onChange={(event) => onChange(event.target.value)} value={ingredient.unit}>
      <option value="gram">gram</option><option value="ml">ml</option><option value="pcs">pcs</option>
    </select>
  )
}

function Toggle({ checked, onChange, disabled = false, ariaLabel }) {
  return (
    <button aria-checked={checked} aria-label={ariaLabel} className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${checked ? 'bg-primary' : 'bg-muted-foreground/30'}`} disabled={disabled} onClick={() => onChange(!checked)} role="switch" type="button">
      <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  )
}

function CreateMenuModal({ demo, materials, onClose, onCreated }) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Coffee')
  const [price, setPrice] = useState('')
  const [recipe, setRecipe] = useState([emptyIngredient()])
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!name.trim()) nextErrors.name = 'Nama menu wajib diisi.'
    if (!Number.isFinite(Number(price)) || Number(price) <= 0) nextErrors.price = 'Harga harus di atas Rp 0.'
    const recipeError = validateRecipe(recipe)
    if (recipeError) nextErrors.recipe = recipeError
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setBusy(true)
    try {
      const normalizedRecipe = recipe.map((item) => ({ ...item, qty: Number(item.qty) }))
      const variant = { id: 'R', code: 'R', label: 'Regular', price: Number(price), onSale: true, verified: false, recipe: normalizedRecipe }
      const payload = { name: name.trim(), category, price: Number(price), price_regular: Number(price), active: true, recipe: normalizedRecipe, variants: [variant] }
      const response = await apiRequest('/menus', {
        method: 'POST',
        body: demo ? payload : {
          id: 'MENU-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
          name: name.trim(),
          category,
          variants: [{ code: 'R', ...variantPayload(variant), recipe_verified: false }],
        },
      })
      onCreated(demo ? response.menu : response.data)
    } catch (error) {
      setErrors({ submit: error instanceof Error ? error.message : 'Menu gagal disimpan.' })
    } finally {
      setBusy(false)
    }
  }

  function updateRecipe(index, key, value) {
    setRecipe((current) => current.map((item, rowIndex) => rowIndex === index ? { ...item, [key]: value } : item))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <section aria-labelledby="create-menu-title" aria-modal="true" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-xl bg-card p-4 shadow-2xl sm:rounded-xl" onClick={(event) => event.stopPropagation()} role="dialog">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold" id="create-menu-title">Tambah Menu</h2>
          <button aria-label="Tutup form" className="flex size-8 items-center justify-center rounded-md hover:bg-muted" onClick={onClose} type="button"><X className="size-4" /></button>
        </div>
        <form className="space-y-3" onSubmit={submit}>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-xs font-medium">Nama Menu
              <input autoFocus className={`${fieldClass} mt-1 min-h-10 rounded-md px-2 py-1 text-sm`} maxLength={100} onChange={(event) => setName(event.target.value)} placeholder="Contoh: Vanilla Matcha" value={name} />
              {errors.name && <span className="mt-1 block text-xs text-habis">{errors.name}</span>}
            </label>
            <label className="text-xs font-medium">Kategori
              <select className={`${fieldClass} mt-1 min-h-10 rounded-md px-2 py-1 text-sm`} onChange={(event) => setCategory(event.target.value)} value={category}>{categories.slice(1).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
            </label>
            <label className="text-xs font-medium sm:col-span-2">Harga Regular (Rp)
              <input className={`${fieldClass} mt-1 min-h-10 rounded-md px-2 py-1 text-sm`} min="1" onChange={(event) => setPrice(event.target.value)} placeholder="25000" step="1" type="number" value={price} />
              {errors.price && <span className="mt-1 block text-xs text-habis">{errors.price}</span>}
            </label>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Resep / Bahan Baku</h3><button className="text-xs font-semibold text-brand" onClick={() => setRecipe((current) => [...current, emptyIngredient()])} type="button">+ Tambah Bahan</button></div>
            <div className="space-y-1.5">
              {recipe.map((item, index) => <div className="grid grid-cols-[minmax(0,1fr)_76px_84px_32px] gap-1.5" key={`new-bom-${index}`}>
                <select aria-label={`Bahan baku baru ${index + 1}`} className={`${fieldClass} min-h-10 rounded-md px-1.5 py-1 text-xs`} onChange={(event) => updateRecipe(index, 'material', event.target.value)} value={item.material}>
                  <option value="">Pilih bahan baku</option>{materials.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
                <input aria-label={`Takaran baru ${index + 1}`} className={`${fieldClass} min-h-10 rounded-md px-1 py-1 text-xs`} min="0" onChange={(event) => updateRecipe(index, 'qty', event.target.value)} placeholder="Takaran" step="any" type="number" value={item.qty} />
                <IngredientUnit demo={demo} ingredient={item} materials={materials} onChange={(value) => updateRecipe(index, 'unit', value)} />
                <button aria-label={`Hapus baris bahan ${index + 1}`} className="flex min-h-10 items-center justify-center rounded-md hover:bg-habis-soft hover:text-habis" onClick={() => setRecipe((current) => current.filter((_, rowIndex) => rowIndex !== index))} type="button"><Trash2 className="size-3" /></button>
              </div>)}
            </div>
            {errors.recipe && <p className="mt-1 text-xs text-habis">{errors.recipe}</p>}
          </div>
          {errors.submit && <Notice notice={{ type: 'error', message: errors.submit }} />}
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <button className="min-h-10 rounded-md border border-border px-3 text-xs font-medium" onClick={onClose} type="button">Batal</button>
            <button className="min-h-10 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50" disabled={busy} type="submit">{busy ? 'Menyimpan...' : 'Simpan Menu'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}

function toVariants(menu) {
  if (!menu) return []
  if (Array.isArray(menu.variants)) {
    return menu.variants.map((variant, index) => ({
      id: variant.id || variant.code || `variant-${index}`,
      code: variant.code || (index === 0 ? 'R' : 'L'),
      label: variant.label || (index === 0 ? 'Regular' : `Varian ${index + 1}`),
      price: variant.price ?? '',
      onSale: variant.onSale ?? variant.active ?? true,
      verified: variant.bom_status === 'verified' || Boolean(variant.verified),
      recipe: toIngredients(variant.recipe || variant.bom || []),
    }))
  }

  const recipe = toIngredients(menu.recipe || menu.bom || [])
  const regularPrice = menu.price_regular ?? menu.priceRegular ?? menu.price ?? menu.selling_price ?? 0
  const largePrice = menu.price_large ?? menu.priceLarge ?? (
    ['Coffee', 'Matcha'].includes(menu.category) ? Number(regularPrice) + 4000 : null
  )
  const regular = { id: 'R', code: 'R', label: 'Regular', price: regularPrice, onSale: menu.active !== false, verified: Boolean(menu.recipe_verified), recipe }
  if (largePrice === null || largePrice === undefined || largePrice === '') return [regular]
  return [
    regular,
    {
      id: 'L',
      code: 'L',
      label: 'Large',
      price: largePrice,
      onSale: menu.active !== false,
      verified: Boolean(menu.recipe_verified),
      recipe: recipe.map((item) => ({ ...item, qty: Number(item.qty) ? Number((Number(item.qty) * 1.3).toFixed(1)) : item.qty })),
    },
  ]
}

function toIngredients(ingredients) {
  return ingredients.map((item) => ({
    material: item.material_id || item.material || item.material_name || '',
    qty: item.qty ?? item.quantity ?? '',
    unit: item.unit || 'gram',
  }))
}

function validateVariant(variant) {
  if (!variant.label.trim()) return 'Nama varian wajib diisi.'
  if (!Number.isFinite(Number(variant.price)) || Number(variant.price) <= 0) return 'Harga harus di atas Rp 0.'
  return validateRecipe(variant.recipe)
}

function validateRecipe(recipe) {
  if (!recipe.length) return 'Tambahkan minimal satu bahan.'
  const seen = new Set()
  for (let index = 0; index < recipe.length; index += 1) {
    const item = recipe[index]
    if (!item.material) return `Pilih bahan untuk baris ${index + 1}.`
    if (seen.has(item.material)) return `Bahan ${item.material} sudah ada di resep.`
    seen.add(item.material)
    if (!Number.isFinite(Number(item.qty)) || Number(item.qty) <= 0) return `Takaran baris ${index + 1} harus di atas 0.`
    if (!['gram', 'ml', 'pcs'].includes(item.unit)) return `Satuan baris ${index + 1} tidak valid.`
  }
  return ''
}

function categoryName(category) {
  return category === 'Coffee' ? 'Kopi' : category || 'Lainnya'
}

export default MenusPage

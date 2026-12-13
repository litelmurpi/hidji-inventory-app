from dataclasses import dataclass
from functools import lru_cache
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.services.intent_baseline import normalize_text
from app.services.kb_loader import MATERIAL_ALIASES, KnowledgeBase, get_knowledge_base


STATIC_OPERATIONAL_SOPS: list[dict[str, str]] = [
    {
        "slug": "jam_operasional",
        "title": "Jam Operasional Hidji Coffee & Matcha",
        "content": (
            "Jam operasional Hidji Coffee & Matcha (Farmasi UGM) adalah hari Senin sampai Jumat "
            "pukul 09.00-17.00 WIB."
        ),
        "keywords": "jam buka jam tutup hari buka jadwal operasional senin jumat 09.00 17.00",
    },
    {
        "slug": "jadwal_closing",
        "title": "Jadwal dan SOP Closing Stok Harian",
        "content": (
            "Jadwal closing stok harian dimulai pukul 16.40 WIB sebelum tutup operasional. "
            "Barista melakukan input sisa stok fisik bahan baku di menu Closing Stok dengan target "
            "waktu selesai kurang dari 2 menit."
        ),
        "keywords": "sop closing jadwal closing 16.40 input sisa stok fisik kurang dari 2 menit",
    },
    {
        "slug": "pencatatan_kendala_bahan",
        "title": "SOP Pencatatan Kendala Bahan Baku",
        "content": (
            "Jika terjadi kendala bahan baku seperti tumpah, rusak, basi, bocor, kadaluarsa, atau "
            "selisih stok fisik, barista wajib mencatat penyesuaian sisa fisik dan keterangan kendala "
            "di menu Closing Stok agar mutasi stok tercatat akurat."
        ),
        "keywords": "sop kendala bahan tumpah rusak basi bocor kadaluarsa selisih menu closing",
    },
    {
        "slug": "rasio_ukuran_menu",
        "title": "Standar Ukuran Minuman Reguler dan Large",
        "content": (
            "Menu minuman Hidji tersedia dalam varian ukuran Reguler (R) dan Large (L). "
            "Estimasi pemakaian bahan ukuran Large sekitar 1,3 kali ukuran Reguler, "
            "kecuali menu satu harga seperti Americano Hot, Cafe Latte Hot, dan Add On."
        ),
        "keywords": "ukuran reguler large rasio 1.3x pemakaian bahan varian gelas cup",
    },
]


@dataclass(frozen=True)
class KBDocument:
    source_id: str
    category: str
    title: str
    content: str
    search_text: str


class RAGIndex:
    def __init__(self, documents: list[KBDocument]):
        self.documents = documents
        self.vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            sublinear_tf=True,
            token_pattern=r"(?u)\b\w+\b",
        )
        corpus = [doc.search_text for doc in documents]
        self.matrix = self.vectorizer.fit_transform(corpus)

    def search(self, normalized_query: str, top_k: int = 3, min_score: float = 0.08) -> list[dict]:
        if not normalized_query or not self.documents:
            return []

        query_vec = self.vectorizer.transform([normalized_query])
        scores = cosine_similarity(query_vec, self.matrix).ravel()
        ranked_indices = scores.argsort()[::-1]

        results: list[dict] = []
        for idx in ranked_indices:
            score = float(scores[idx])
            if score < min_score:
                break
            doc = self.documents[int(idx)]
            results.append(
                {
                    "source_id": doc.source_id,
                    "category": doc.category,
                    "title": doc.title,
                    "content": doc.content,
                    "search_text": doc.search_text,
                    "score": round(score, 4),
                }
            )
            if len(results) >= top_k:
                break
        return results


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")
    return slug or "parameter"


def _format_num(value: float | int | None) -> str:
    if value is None:
        return "belum ditentukan"
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return f"{value:g}" if isinstance(value, (int, float)) else str(value)


def _build_menu_documents(kb: KnowledgeBase) -> list[KBDocument]:
    docs: list[KBDocument] = []
    for menu_id, menu in kb.menus.items():
        name = menu["name"]
        category = menu.get("category", "Menu")
        notes = menu.get("notes")
        recipes = kb.get_recipes_for_menu(menu_id)

        parts = [f"Menu {name} ({menu_id}), kategori {category}."]
        if notes:
            parts.append(f"Catatan: {notes}.")

        if recipes:
            variant_chunks: list[str] = []
            for rec in recipes:
                variant = rec.get("variant", "Reguler")
                ing_str = ", ".join(
                    f"{ing['material_name']} {ing['amount']} {ing['unit']}"
                    for ing in rec.get("ingredients", [])
                )
                variant_chunks.append(f"Varian {variant}: {ing_str}")
            parts.append("Resep/BOM: " + "; ".join(variant_chunks) + ".")
        else:
            cands = menu.get("candidate_ingredients", [])
            if cands:
                parts.append(f"Komposisi bahan: {', '.join(cands)}.")

        content = " ".join(parts)
        search_raw = f"menu resep bom takaran {name} {menu_id} {category} {notes or ''} {content}"
        docs.append(
            KBDocument(
                source_id=f"Menu:{menu_id}",
                category="menu",
                title=f"Menu {name} ({menu_id})",
                content=content,
                search_text=normalize_text(search_raw),
            )
        )
    return docs


def _build_material_documents(kb: KnowledgeBase) -> list[KBDocument]:
    docs: list[KBDocument] = []
    for mat_id, mat in kb.materials.items():
        name = mat["name"]
        group = mat.get("group", "Bahan Baku")
        sheet_unit = mat.get("sheet_unit") or "-"
        standard_unit = mat.get("standard_unit") or sheet_unit
        min_stock = _format_num(mat.get("minimum_stock"))
        pack_size = _format_num(mat.get("pack_size"))
        affected = kb.get_affected_menus(mat_id)

        unit_desc = (
            sheet_unit
            if sheet_unit == standard_unit or sheet_unit.startswith("(")
            else f"{sheet_unit} (standar {standard_unit})"
        )
        if sheet_unit.startswith("("):
            unit_desc = standard_unit

        parts = [
            f"Bahan baku {name} ({mat_id}), grup {group}, satuan {unit_desc}, "
            f"batas minimum {min_stock}, isi per kemasan {pack_size} {standard_unit}."
        ]
        if affected:
            parts.append(f"Menu terdampak: {', '.join(affected)}.")
        else:
            parts.append("Kebutuhan operasional bar (tidak terikat ke satu menu spesifik).")

        content = " ".join(parts)
        aliases = " ".join(MATERIAL_ALIASES.get(mat_id, []))
        search_raw = f"bahan baku master {name} {mat_id} {group} {aliases} {content}"
        docs.append(
            KBDocument(
                source_id=f"Master_Bahan:{mat_id}",
                category="material",
                title=f"Master Bahan {name} ({mat_id})",
                content=content,
                search_text=normalize_text(search_raw),
            )
        )
    return docs


def _build_sop_documents(kb: KnowledgeBase) -> list[KBDocument]:
    docs: list[KBDocument] = []

    for param_name, param_info in kb.simulation_parameters.items():
        slug = _slugify(param_name)
        val = param_info.get("value", "")
        status = param_info.get("status", "")
        val_text = _format_num(val) if isinstance(val, (int, float)) else str(val)
        status_note = f" (status: {status})" if status else ""
        content = f"Parameter operasional Hidji — {param_name}: {val_text}{status_note}."
        search_raw = f"sop parameter operasional {param_name} {val_text} {content}"
        docs.append(
            KBDocument(
                source_id=f"SOP:{slug}",
                category="sop",
                title=param_name,
                content=content,
                search_text=normalize_text(search_raw),
            )
        )

    for sop in STATIC_OPERATIONAL_SOPS:
        search_raw = f"sop operasional {sop['title']} {sop['content']} {sop['keywords']}"
        docs.append(
            KBDocument(
                source_id=f"SOP:{sop['slug']}",
                category="sop",
                title=sop["title"],
                content=sop["content"],
                search_text=normalize_text(search_raw),
            )
        )

    return docs


@lru_cache(maxsize=1)
def get_rag_index() -> RAGIndex:
    kb = get_knowledge_base()
    documents = (
        _build_menu_documents(kb)
        + _build_material_documents(kb)
        + _build_sop_documents(kb)
    )
    return RAGIndex(documents)


@lru_cache(maxsize=256)
def _retrieve_cached(normalized_query: str, top_k: int, min_score: float) -> tuple[dict, ...]:
    index = get_rag_index()
    return tuple(index.search(normalized_query, top_k=top_k, min_score=min_score))


def retrieve_kb_chunks(query: str, top_k: int = 3, min_score: float = 0.08) -> list[dict]:
    """Retrieve top-k relevant Hidji KB chunks using lightweight TF-IDF cosine similarity."""
    normalized_query = normalize_text(query)
    if not normalized_query:
        return []
    cached = _retrieve_cached(normalized_query, top_k, min_score)
    return [dict(item) for item in cached]

from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
import re
from app.config import settings
from app.prompts.templates import build_rag_chat_prompt
from app.services.intent_baseline import normalize_text


NO_MATCH_ANSWER = (
    "Maaf, informasi tersebut belum tersedia di knowledge base Hidji Coffee & Matcha. "
    "Silakan sebutkan nama menu, bahan baku, atau topik SOP operasional yang lebih spesifik."
)

_QUERY_STOPWORDS = {
    "apa", "apakah", "siapa", "kapan", "dimana", "di", "mana", "kemana", "dari",
    "bagaimana", "gimana", "berapa", "kenapa", "mengapa", "yang", "dan", "atau",
    "untuk", "buat", "ke", "pada", "dalam", "dengan", "sesuai", "jika", "kalau",
    "bila", "saat", "ketika", "ada", "adalah", "itu", "ini", "saja", "aja",
    "ya", "dong", "nih", "sih", "kah", "nya", "pakai", "memakai", "gunakan",
    "menggunakan", "dipakai", "digunakan", "hidji", "tolong", "info", "informasi",
    "tanya", "jelaskan", "sebutkan", "kasih", "tau", "tahu", "tentang", "mengenai",
    "soal", "terkait", "antara", "paling", "lebih", "selain", "harus", "wajib",
    "bisa", "boleh", "perlu", "biasa", "sudah", "belum", "akan",
}

_SPECIFIC_TOPIC_KEYWORDS = {
    "suhu", "temperatur", "derajat", "celcius", "celsius",
    "penyimpanan", "menyimpan", "simpan", "kulkas", "chiller", "freezer",
    "kelembaban", "kelembapan",
    "harga", "tarif", "biaya", "nominal", "rp", "rupiah", "modal", "hpp",
    "omzet", "profit", "laba", "gaji", "diskon", "promo",
    "kalori", "nutrisi", "gizi", "kafein", "alergi",
    "telepon", "telp", "hp", "whatsapp", "kontak", "email", "rekening",
    "alamat", "lokasi", "cabang", "outlet", "gudang",
    "pemilik", "owner", "pendiri", "founder",
    "membersihkan", "bersihkan", "cuci", "mencuci", "sterilisasi", "sanitasi",
    "kalibrasi", "maintenance", "perawatan", "servis",
    "garansi", "supplier", "vendor", "distributor",
    "seragam", "shift", "absensi", "lembur", "cuti",
}


_OPERATIONAL_SYNONYMS: dict[str, set[str]] = {
    "buka": {"operasional", "jadwal", "buka"},
    "tutup": {"operasional", "closing", "tutup"},
    "operasional": {"buka", "tutup", "jadwal", "operasional"},
    "closing": {"tutup", "shift", "closing"},
    "shift": {"closing", "shift"},
}


def _extract_tokens(text: str) -> list[str]:
    normalized = normalize_text(text)
    return re.findall(r"[a-z0-9]+", normalized)


def _stringify_doc_field(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, dict):
        return " ".join(str(v) for v in value.values() if v is not None)
    if isinstance(value, (list, tuple, set)):
        return " ".join(str(v) for v in value if v is not None)
    return str(value)


def _is_relevant_to_question(
    question: str,
    normalized_text: str,
    top_doc: dict,
) -> bool:
    """Verify that the top retrieved chunk actually addresses the question's specific topic."""
    raw_query = (question or normalized_text).strip()
    if not raw_query:
        return True

    query_tokens = _extract_tokens(raw_query)
    meaningful_tokens = [
        tok for tok in query_tokens if tok not in _QUERY_STOPWORDS and len(tok) > 1
    ]
    top_score = float(top_doc.get("score", 0.0))
    if not meaningful_tokens:
        return top_score >= 0.15

    doc_text = " ".join(
        part
        for part in (
            _stringify_doc_field(top_doc.get("title")),
            _stringify_doc_field(top_doc.get("content")),
            _stringify_doc_field(top_doc.get("search_text")),
            _stringify_doc_field(top_doc.get("keywords")),
            _stringify_doc_field(top_doc.get("metadata")),
        )
        if part
    )
    doc_tokens = set(_extract_tokens(doc_text))
    expanded_doc_tokens = set(doc_tokens)
    for tok in doc_tokens:
        if tok in _OPERATIONAL_SYNONYMS:
            expanded_doc_tokens.update(_OPERATIONAL_SYNONYMS[tok])

    for tok in meaningful_tokens:
        if tok in _SPECIFIC_TOPIC_KEYWORDS and tok not in expanded_doc_tokens:
            return False

    if top_score >= 0.25:
        return True

    overlap_count = sum(1 for tok in meaningful_tokens if tok in expanded_doc_tokens)
    if overlap_count == 0:
        return False

    overlap_ratio = overlap_count / len(meaningful_tokens)
    if len(meaningful_tokens) >= 3 and overlap_ratio < 0.45:
        return False
    if top_score < 0.18 and overlap_ratio < 0.60:
        return False

    return True


def build_local_rag_answer(
    retrieved_docs: list[dict],
    stock_context: str = "",
    question: str = "",
    normalized_text: str = "",
) -> str:
    """Build a deterministic Indonesian answer from top retrieved KB chunks."""
    if not retrieved_docs:
        return NO_MATCH_ANSWER

    top_doc = retrieved_docs[0]
    if not _is_relevant_to_question(question, normalized_text, top_doc):
        return NO_MATCH_ANSWER

    top_score = float(top_doc.get("score", 0.0))
    selected_contents: list[str] = [str(top_doc.get("content", "")).strip()]

    for doc in retrieved_docs[1:2]:
        score = float(doc.get("score", 0.0))
        content = str(doc.get("content", "")).strip()
        if content and content not in selected_contents and score >= 0.15 and score >= top_score * 0.55:
            selected_contents.append(content)

    answer = " ".join(part for part in selected_contents if part)
    if stock_context and stock_context.strip():
        answer = f"{answer} Info stok terkait: {stock_context.strip()}"
    return answer or NO_MATCH_ANSWER


def _call_gemini_text(prompt: str) -> str:
    from google import genai

    client = genai.Client(api_key=settings.gemini_api_key)
    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config={"temperature": 0.1},
    )
    return (response.text or "").strip()


def synthesize_rag_answer(
    question: str,
    normalized_text: str,
    retrieved_docs: list[dict],
    stock_context: str = "",
) -> tuple[str, bool, str | None]:
    """Synthesize a grounded RAG answer via Gemini with deterministic local fallback.

    Returns:
        (answer, fallback_used, fallback_reason)
    """
    local_answer = build_local_rag_answer(
        retrieved_docs,
        stock_context=stock_context,
        question=question,
        normalized_text=normalized_text,
    )

    if not retrieved_docs or local_answer == NO_MATCH_ANSWER:
        if not settings.is_llm_configured:
            return local_answer, True, "llm_not_configured"
        return local_answer, True, "no_kb_match"

    if not settings.is_llm_configured:
        return local_answer, True, "llm_not_configured"

    prompt = build_rag_chat_prompt(
        question=question,
        retrieved_docs=retrieved_docs,
        stock_context=stock_context,
    )

    pool = ThreadPoolExecutor(max_workers=1)
    future = pool.submit(_call_gemini_text, prompt)
    try:
        llm_answer = future.result(timeout=settings.llm_timeout_seconds)
    except FuturesTimeoutError:
        future.cancel()
        pool.shutdown(wait=False, cancel_futures=True)
        return local_answer, True, "llm_timeout"
    except Exception as exc:
        pool.shutdown(wait=False, cancel_futures=True)
        err_str = str(exc).lower()
        reason = "llm_quota_exceeded" if ("429" in err_str or "quota" in err_str) else "llm_error"
        return local_answer, True, reason
    else:
        pool.shutdown(wait=False)

    if not llm_answer:
        return local_answer, True, "llm_empty_response"

    return llm_answer, False, None

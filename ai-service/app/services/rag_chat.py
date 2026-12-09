from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
from app.config import settings
from app.prompts.templates import build_rag_chat_prompt


NO_MATCH_ANSWER = (
    "Maaf, informasi tersebut belum ditemukan di knowledge base Hidji Coffee & Matcha. "
    "Silakan sebutkan nama menu, bahan baku, atau topik SOP operasional yang lebih spesifik."
)


def build_local_rag_answer(retrieved_docs: list[dict], stock_context: str = "") -> str:
    """Build a deterministic Indonesian answer from top retrieved KB chunks."""
    if not retrieved_docs:
        return NO_MATCH_ANSWER

    top_doc = retrieved_docs[0]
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
    _ = normalized_text  # Reserved for caller consistency and telemetry/extensions
    local_answer = build_local_rag_answer(retrieved_docs, stock_context=stock_context)

    if not retrieved_docs:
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

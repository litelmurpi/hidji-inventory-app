import json

PROMPT_VERSION = "v1.0"


def build_rag_chat_prompt(
    question: str,
    retrieved_docs: list[dict],
    stock_context: str = "",
) -> str:
    """Build a strict anti-hallucination prompt for Hidji KB RAG chat."""
    if retrieved_docs:
        kb_lines = []
        for idx, doc in enumerate(retrieved_docs, start=1):
            source_id = doc.get("source_id", f"KB:{idx}")
            title = doc.get("title", "")
            content = doc.get("content", "")
            header = f"[{source_id}] {title}" if title else f"[{source_id}]"
            kb_lines.append(f"{idx}. {header}: {content}")
        kb_block = "\n".join(kb_lines)
    else:
        kb_block = "(Tidak ada dokumen knowledge base yang cocok.)"

    stock_block = (
        stock_context.strip()
        if stock_context and stock_context.strip()
        else "Tidak ada snapshot stok yang dilampirkan."
    )

    return (
        "Anda adalah asisten operasional inventori Hidji Coffee & Matcha (Farmasi UGM).\n"
        f"Versi Prompt: {PROMPT_VERSION}\n\n"
        "ATURAN KETAT (ANTI-HALUSINASI):\n"
        "1. Jawab HANYA berdasarkan Konteks Knowledge Base dan Konteks Stok di bawah ini.\n"
        "2. DILARANG mengarang angka, takaran, harga, omzet, HPP, data keuangan, atau informasi di luar konteks.\n"
        "3. Jika informasi yang ditanyakan tidak tersedia pada konteks, sampaikan secara jujur bahwa data belum tersedia di knowledge base Hidji.\n"
        "4. Gunakan bahasa Indonesia yang ringkas, jelas, dan sopan (maksimal 3-4 kalimat).\n\n"
        f"Konteks Knowledge Base:\n{kb_block}\n\n"
        f"Konteks Stok Saat Ini:\n{stock_block}\n\n"
        f"Pertanyaan Pengguna:\n{question}\n\n"
        "Jawaban Ringkas:"
    )


def build_restock_advice_prompt(prompt_payload: dict) -> str:
    """Build a structured JSON prompt for restock summary and supplier WhatsApp drafts."""
    return (
        "Anda adalah asisten operasional Hidji Coffee & Matcha (Farmasi UGM). "
        f"(Prompt {PROMPT_VERSION}) "
        "Buat ringkasan singkat restok (key 'summary') dan draf pesan WhatsApp sopan per supplier "
        "(key 'drafts': map supplier_id -> string pesan). "
        "ATURAN KERAS: Jangan mengubah angka recommended_qty yang diberikan, "
        "jangan mengarang harga, omzet, atau biaya, dan kembalikan JSON valid dengan key 'summary' dan 'drafts'. "
        f"Data pesanan: {json.dumps(prompt_payload, ensure_ascii=False)}"
    )

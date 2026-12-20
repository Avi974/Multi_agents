import os
from dotenv import load_dotenv
from agno.models.openrouter import OpenRouter
from agno.models.sarvam import Sarvam

load_dotenv()


def _build_models():
    sarvam_key = os.getenv("SARVAM_API_KEY")
    openrouter_key = os.getenv("OPENROUTER_API_KEY")

    if sarvam_key or not openrouter_key:
        sarvam_model_id = os.getenv("SARVAM_MODEL", "sarvam-105b")
        reasoning_effort = os.getenv("SARVAM_REASONING_EFFORT", "low")
        primary = Sarvam(
            id=sarvam_model_id,
            api_key=sarvam_key,
            reasoning_effort=reasoning_effort,
            temperature=0.3,
            max_tokens=16384,
        )
        secondary = Sarvam(
            id=sarvam_model_id,
            api_key=sarvam_key,
            reasoning_effort=reasoning_effort,
            temperature=0.1,
            max_tokens=16384,
        )
        return primary, secondary, secondary

    primary = OpenRouter(
        id="google/gemini-2.0-flash-001", temperature=0.3, max_tokens=8096
    )
    secondary = OpenRouter(id="openai/gpt-4o", temperature=0.1)
    zero = OpenRouter(
        id="google/gemini-2.0-flash-001", temperature=0.1, max_tokens=8096
    )
    return primary, secondary, zero


model, model2, model_zero = _build_models()

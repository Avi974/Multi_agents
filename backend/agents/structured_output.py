from typing import TypeVar, Type
from pydantic import BaseModel
from agno.agent import Agent
from loguru import logger
from config.llm import model2
import json
import re

T = TypeVar("T", bound=BaseModel)


def clean_json_string(json_str: str | None) -> str:
    """Clean a JSON string by removing markdown code blocks and surrounding prose."""
    if not json_str:
        return ""

    # Remove markdown code blocks
    cleaned = re.sub(r"```(?:json)?\s*(.*?)```", r"\1", json_str, flags=re.DOTALL).strip()

    # If surrounding text remains, isolate the outermost JSON object
    if cleaned and not cleaned.startswith("{"):
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1 and end > start:
            cleaned = cleaned[start : end + 1]

    return cleaned.strip()


def _extract_response_text(response) -> str:
    """Safely extract text content from an Agno RunOutput."""
    if getattr(response, "content", None):
        return str(response.content)
    messages = getattr(response, "messages", None) or []
    for msg in reversed(messages):
        if getattr(msg, "role", None) == "assistant" and getattr(msg, "content", None):
            return str(msg.content)
    return ""


async def convert_to_model(input_text: str, target_model: Type[T]) -> str:
    """Convert input text into a JSON string matching the Pydantic target_model schema."""
    logger.info(f"Converting input text to model: {target_model.__name__}")

    structured_output_agent = Agent(
        model=model2,
        description=(
            "You are an expert at extracting structured travel planning information from detailed travel plans. "
            "Your goal is to accurately populate a predefined JSON trip schema."
        ),
        instructions=[
            "Convert the input text into valid JSON matching the provided schema exactly.",
            "Return ONLY the raw JSON object starting with '{' and ending with '}' — no markdown fences or extra text.",
            "Use bullet points (•) inside string lists if needed and avoid unescaped quotes.",
        ],
        markdown=False,
    )

    schema = target_model.model_json_schema()
    schema_str = json.dumps(schema, indent=2)

    prompt = f"""
    Convert the travel plan below into a single valid JSON object matching this schema.
    Return ONLY the raw JSON object (no markdown fences, no commentary).

    Model schema:
    {schema_str}

    Rules:
    - Output must be valid JSON
    - All required fields must be included
    - Field types must match schema exactly
    - No extra fields allowed

    Input text to convert:
    {input_text}
    """

    last_error: Exception | None = None
    for attempt in range(1, 3):
        try:
            response = await structured_output_agent.arun(prompt)
            raw_text = _extract_response_text(response)
            json_string = clean_json_string(raw_text)
            if not json_string:
                raise ValueError("Model returned empty content")

            parsed = json.loads(json_string)
            validated = target_model.model_validate(parsed)
            return validated.model_dump_json(indent=2)
        except Exception as e:
            last_error = e
            logger.warning(
                f"Structured output attempt {attempt} failed for {target_model.__name__}: {e}"
            )

    logger.error(f"Failed to parse response into {target_model.__name__}: {last_error}")
    raise ValueError(
        f"Failed to parse response into {target_model.__name__}: {last_error}"
    )

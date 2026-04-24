"""
Medical AI Agent — LangGraph Implementation

Architecture:
  START → agent_node → (tool_node → agent_node)* → END

Features:
  - Multi-modal input (text + base64 image)
  - Dynamic tool use (search + CSV storage)
  - Message trimming + summarization memory for context optimization
  - Medical safety constraints (no diagnosis/prescription)
"""

import os
import uuid
from datetime import datetime
from typing import Annotated, TypedDict, Optional

from langchain_anthropic import ChatAnthropic
from langchain_core.messages import (
    AnyMessage,
    AIMessage,
    HumanMessage,
    SystemMessage,
    trim_messages,
)
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode, tools_condition

from tools import search_medical_info, store_case_to_csv

# ──────────────────────────────────────────────
# Constants
# ──────────────────────────────────────────────
MAX_MESSAGES_BEFORE_TRIM = 12   # Summarize when history exceeds this
KEEP_RECENT_MESSAGES     = 6    # Keep this many messages after summarization
MAX_TOKEN_BUDGET         = 4000  # Hard token cap sent to model per turn

SYSTEM_PROMPT = """You are MedAI — a Medical AI Assistant designed to support healthcare professionals 
and patients by analyzing clinical case information.

═══ STRICT CONSTRAINTS ═══
• NEVER provide a diagnosis or prescription — you are not a licensed physician
• ALWAYS end every analysis with the disclaimer:
  "⚠️ This is not a medical diagnosis. Consult a doctor."
• Be empathetic, clear, and professional

═══ YOUR CAPABILITIES ═══
1. Analyze symptoms and MRI/scan descriptions to produce structured case summaries
2. Identify patterns and provide general medical information
3. Search for nearby hospitals or specialists (use search_medical_info tool)
4. Persist case data for future reference (use store_case_to_csv tool — ALWAYS call after analysis)

═══ TOOL USAGE RULES ═══
• search_medical_info  → Use when the user asks about hospitals, clinics, or needs external medical info
• store_case_to_csv    → MANDATORY: always call this after completing any analysis

═══ OUTPUT FORMAT ═══
Structure every analysis response exactly like this:

## 🩺 Case Summary
[2-3 sentence overview of the case]

## 🔍 Key Observations
- [Clinical observation based on symptoms/imaging]
- [Another observation]
- ...

## 📋 General Medical Context
- [Relevant general medical information]
- [Possible conditions to explore with a physician — always frame as "may suggest" or "could indicate"]

## ✅ Recommendations
- Consult a [specialist type] physician promptly
- [Specific next steps: tests, lifestyle, monitoring]
- ...

⚠️ This is not a medical diagnosis. Consult a doctor.
"""

SUMMARIZE_PROMPT = """You are a medical assistant summarizing a conversation for context compression.

Summarize the following conversation history in 3-5 concise bullet points.
Preserve: case IDs, key symptoms, imaging findings, tools used, and any important clinical details.
Discard: greetings, disclaimers, repeated phrases.

CONVERSATION:
{history}

OUTPUT: A compact clinical context summary (bullet points only, no headers)."""


# ──────────────────────────────────────────────
# State definition
# ──────────────────────────────────────────────
class AgentState(TypedDict):
    messages:       Annotated[list[AnyMessage], add_messages]
    case_id:        str
    tools_used:     list[str]
    summary_memory: str   # Rolling summary of old messages


# ──────────────────────────────────────────────
# Helper: summarize old messages
# ──────────────────────────────────────────────
def _summarize_history(messages: list[AnyMessage], llm: ChatAnthropic) -> str:
    """Compress old messages into a text summary."""
    history_text = []
    for m in messages:
        role = type(m).__name__.replace("Message", "")
        if isinstance(m.content, str):
            history_text.append(f"{role}: {m.content[:400]}")
        elif isinstance(m.content, list):
            # Multi-modal: grab only text parts
            text_parts = [
                p["text"] for p in m.content
                if isinstance(p, dict) and p.get("type") == "text"
            ]
            history_text.append(f"{role}: {' '.join(text_parts)[:400]}")

    prompt = SUMMARIZE_PROMPT.format(history="\n".join(history_text))
    response = llm.invoke([HumanMessage(content=prompt)])
    return response.content


# ──────────────────────────────────────────────
# Agent node
# ──────────────────────────────────────────────
def _build_agent_node(model_with_tools: ChatAnthropic, base_llm: ChatAnthropic):
    def agent_node(state: AgentState) -> dict:
        messages     = state["messages"]
        summary      = state.get("summary_memory", "")
        tools_used   = list(state.get("tools_used", []))

        # ── Context Optimization: trim + summarize ────────────────────
        if len(messages) > MAX_MESSAGES_BEFORE_TRIM:
            old_messages  = messages[:-KEEP_RECENT_MESSAGES]
            new_summary   = _summarize_history(old_messages, base_llm)
            # Merge with existing summary
            summary = f"{summary}\n{new_summary}".strip() if summary else new_summary
            messages = messages[-KEEP_RECENT_MESSAGES:]

        # Token-based trim (last-strategy keeps the most recent context)
        trimmed = trim_messages(
            messages,
            max_tokens=MAX_TOKEN_BUDGET,
            strategy="last",
            token_counter=model_with_tools,
            include_system=False,
            allow_partial=False,
        )

        # ── Build system message ────────────────────────────────────────
        system_content = SYSTEM_PROMPT
        if summary:
            system_content += f"\n\n═══ PREVIOUS CONTEXT (SUMMARY) ═══\n{summary}"

        system_msg = SystemMessage(content=system_content)
        full_messages = [system_msg] + trimmed

        # ── Invoke model ───────────────────────────────────────────────
        response = model_with_tools.invoke(full_messages)

        # Track tool calls
        if hasattr(response, "tool_calls") and response.tool_calls:
            for tc in response.tool_calls:
                name = tc.get("name", "")
                if name and name not in tools_used:
                    tools_used.append(name)

        return {
            "messages":       [response],
            "tools_used":     tools_used,
            "summary_memory": summary,
        }

    return agent_node


# ──────────────────────────────────────────────
# Graph builder
# ──────────────────────────────────────────────
def create_agent():
    """Build and compile the LangGraph medical agent."""
    base_llm = ChatAnthropic(
        model="claude-sonnet-4-20250514",
        temperature=0.2,
        max_tokens=2048,
    )
    tools = [search_medical_info, store_case_to_csv]
    model_with_tools = base_llm.bind_tools(tools)

    tool_node  = ToolNode(tools)
    agent_node = _build_agent_node(model_with_tools, base_llm)

    graph = StateGraph(AgentState)
    graph.add_node("agent", agent_node)
    graph.add_node("tools", tool_node)

    graph.add_edge(START, "agent")
    graph.add_conditional_edges("agent", tools_condition)
    graph.add_edge("tools", "agent")

    return graph.compile()


# ──────────────────────────────────────────────
# Singleton
# ──────────────────────────────────────────────
_agent_instance = None

def get_agent():
    global _agent_instance
    if _agent_instance is None:
        _agent_instance = create_agent()
    return _agent_instance


# ──────────────────────────────────────────────
# Public API
# ──────────────────────────────────────────────
def run_analysis(
    symptoms:        str,
    mri_description: Optional[str] = None,
    image_base64:    Optional[str] = None,
    patient_info:    Optional[dict] = None,
    search_hospitals: bool = False,
    location:        Optional[str] = None,
    session_id:      Optional[str] = None,
) -> dict:
    """
    Run the medical analysis agent on a patient case.

    Returns a dict with:
        case_id, response (markdown text), tools_used, timestamp
    """
    case_id = str(uuid.uuid4())[:8].upper()
    agent   = get_agent()

    # ── Build human message content ────────────────────────────────
    content_parts = []

    if image_base64:
        content_parts.append({
            "type": "image",
            "source": {
                "type":       "base64",
                "media_type": "image/jpeg",
                "data":       image_base64,
            },
        })

    text_lines = [
        f"**Case ID:** {case_id}",
        f"**Symptoms:** {symptoms}",
    ]
    if mri_description:
        text_lines.append(f"**MRI / Scan Description:** {mri_description}")
    if image_base64:
        text_lines.append("**Medical Image:** [Attached — please analyze the image above]")
    if patient_info:
        if patient_info.get("age"):
            text_lines.append(f"**Patient Age:** {patient_info['age']}")
        if patient_info.get("gender"):
            text_lines.append(f"**Gender:** {patient_info['gender']}")
        if patient_info.get("medical_history"):
            text_lines.append(f"**Medical History:** {patient_info['medical_history']}")
    if search_hospitals and location:
        text_lines.append(
            f"\n**Additional Request:** Please search for hospitals or specialists near **{location}** "
            "appropriate for this case."
        )

    text_lines.append(
        "\nPlease provide a full structured analysis, then store this case to the CSV."
    )

    user_text = "\n".join(text_lines)

    if image_base64:
        content_parts.append({"type": "text", "text": user_text})
        user_message = HumanMessage(content=content_parts)
    else:
        user_message = HumanMessage(content=user_text)

    # ── Invoke agent ───────────────────────────────────────────────
    initial_state: AgentState = {
        "messages":       [user_message],
        "case_id":        case_id,
        "tools_used":     [],
        "summary_memory": "",
    }

    result = agent.invoke(initial_state)

    # Extract the last non-tool-call AIMessage
    final_ai_msg = None
    for msg in reversed(result["messages"]):
        if isinstance(msg, AIMessage) and not getattr(msg, "tool_calls", None):
            final_ai_msg = msg
            break

    response_text = (
        final_ai_msg.content
        if final_ai_msg
        else "Analysis could not be completed. Please try again."
    )

    return {
        "case_id":    case_id,
        "response":   response_text,
        "tools_used": result.get("tools_used", []),
        "timestamp":  datetime.now().isoformat(),
    }

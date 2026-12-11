"""
GENIUS HGMA (Hive Global Mind Archive) — Core AI Research & Generation Module
File: hgme_core.py
"""

from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import json


CHILD_CREDIT_CEILING = 500
CHILD_STORAGE_CEILING_MB = 20.0
PARENT_CREDIT_CEILING = 10000
PARENT_STORAGE_CEILING_MB = 2048.0  # 2 GB

DOMAIN_BRANCHES: Dict[int, str] = {
    1: "01 • Core AI & Systems",
    2: "02 • Robotics & Mechatronics",
    3: "03 • Electronics & Circuits",
    4: "04 • Software Engineering",
    5: "05 • Physics & Mechanics",
    6: "06 • Chemistry & Materials",
    7: "07 • Biology & Life Sciences",
    8: "08 • Mathematics & Logic",
    9: "09 • Cloud & Edge Workers",
    10: "10 • Databases & Storage",
    11: "11 • Security & Zero-Trust",
    12: "12 • Voice & Audio Synthesis",
    13: "13 • Computer Vision & OCR",
    14: "14 • Data Structures & Algorithms",
    15: "15 • Economics & Strategy",
    16: "16 • Marketing & Growth",
    17: "17 • Language & Linguistics",
    18: "18 • History & Archive",
    19: "19 • Space & Geospatial",
    20: "20 • Energy & Power Systems",
    21: "21 • Embedded & Microcontrollers",
    22: "22 • UI/UX & Design Systems",
    23: "23 • General Hive Index",
}


@dataclass
class QuotaAccount:
    owner_id: str
    role: str = "member"  # "member" or "developer"
    credits_remaining: int = CHILD_CREDIT_CEILING
    storage_used_mb: float = 0.0

    def credit_cap(self) -> int:
        return PARENT_CREDIT_CEILING if self.role == "developer" else CHILD_CREDIT_CEILING

    def storage_cap_mb(self) -> float:
        return PARENT_STORAGE_CEILING_MB if self.role == "developer" else CHILD_STORAGE_CEILING_MB

    def can_consume(self, credit_cost: int = 1, storage_delta_mb: float = 0.1) -> bool:
        if credit_cost < 0 or storage_delta_mb < 0:
            return False
        if self.credits_remaining < credit_cost:
            return False
        if (self.storage_used_mb + storage_delta_mb) > self.storage_cap_mb():
            return False
        return True

    def consume(self, credit_cost: int = 1, storage_delta_mb: float = 0.1) -> Dict[str, Any]:
        if not self.can_consume(credit_cost, storage_delta_mb):
            return {
                "ok": False,
                "error": "QUOTA_EXCEEDED",
                "credits_remaining": self.credits_remaining,
                "storage_used_mb": round(self.storage_used_mb, 2),
                "storage_cap_mb": self.storage_cap_mb(),
            }

        self.credits_remaining -= credit_cost
        self.storage_used_mb = round(self.storage_used_mb + storage_delta_mb, 2)
        return {
            "ok": True,
            "credits_remaining": self.credits_remaining,
            "storage_used_mb": self.storage_used_mb,
            "storage_cap_mb": self.storage_cap_mb(),
        }


@dataclass
class SynthesisResult:
    request_id: str
    prompt: str
    branch_id: int
    branch_label: str
    mode: str
    voice_profile: str
    answer_text: str
    offline_queued: bool = False
    created_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    extra: Dict[str, Any] = field(default_factory=dict)

    def to_json(self) -> str:
        return json.dumps(asdict(self), indent=2)


class HGMEBrainEngine:
    """
    Core research & answer generation engine for GENIUS HGMA.
    Supports 23 split domain branches, voice profiles (Adam, Eva, Junior),
    and offline-first queueing.
    """

    VALID_VOICES = {"Adam", "Eva", "Junior"}
    VALID_MODES = {"deep-synthesis", "rapid-answer", "first-principles", "code-blueprint"}

    def __init__(self, default_voice: str = "Adam") -> None:
        self.default_voice = default_voice if default_voice in self.VALID_VOICES else "Adam"

    def resolve_branch_id(self, prompt: str, preferred_branch_id: Optional[int] = None) -> int:
        if preferred_branch_id in DOMAIN_BRANCHES:
            return int(preferred_branch_id)

        text = (prompt or "").lower()
        keyword_map: Dict[int, List[str]] = {
            2: ["robot", "robotics", "mechatronics", "servo", "kinematics", "geospatial"],
            3: ["circuit", "transistor", "mosfet", "capacitor", "resistor", "amplifier", "battery", "motor", "19v", "12v"],
            4: ["html", "css", "javascript", "python", "api", "code", "frontend", "backend", "dom"],
            5: ["physics", "force", "velocity", "energy", "wave", "mechanics"],
            8: ["math", "mathematics", "equation", "logic", "puzzle", "probability"],
            9: ["cloudflare", "worker", "edge", "netlify", "vercel", "github pages"],
            10: ["firebase", "firestore", "database", "storage", "json", "quota"],
            11: ["security", "zero-trust", "auth", "token", "encryption"],
            12: ["voice", "speech", "adam", "eva", "junior", "audio", "tts"],
        }

        for branch_id, keywords in keyword_map.items():
            if any(word in text for word in keywords):
                return branch_id

        return 1  # 01 • Core AI & Systems

    def generate(
        self,
        prompt: str,
        account: QuotaAccount,
        branch_id: Optional[int] = None,
        mode: str = "deep-synthesis",
        voice_profile: Optional[str] = None,
        offline_mode: bool = False,
        context_records: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        clean_prompt = (prompt or "").strip()
        if not clean_prompt:
            return {"ok": False, "error": "EMPTY_PROMPT", "message": "Prompt cannot be empty."}

        selected_mode = mode if mode in self.VALID_MODES else "deep-synthesis"
        selected_voice = voice_profile if voice_profile in self.VALID_VOICES else self.default_voice
        resolved_branch = self.resolve_branch_id(clean_prompt, branch_id)
        branch_label = DOMAIN_BRANCHES[resolved_branch]

        quota_status = account.consume(credit_cost=1, storage_delta_mb=0.1)
        if not quota_status["ok"]:
            return {
                "ok": False,
                "error": quota_status["error"],
                "message": "Account credit or storage ceiling reached.",
                "quota": quota_status,
            }

        matched_count = len(context_records) if context_records else 0
        sync_tag = "OFFLINE_QUEUED" if offline_mode else "ARCHIVE_SYNTHESIZED"

        answer_text = (
            f"[{branch_label} | Mode: {selected_mode} | Voice: {selected_voice}]\n"
            f"Query: {clean_prompt}\n"
            f"Archive Context Matches: {matched_count} | Status: {sync_tag}\n"
            f"Synthesis: Structured response generated under GENIUS HGMA ('Ask Once. Get The Perfect Answer. Text + Voice.')."
        )

        req_id = f"hgme_{int(datetime.now(timezone.utc).timestamp() * 1000)}"
        result = SynthesisResult(
            request_id=req_id,
            prompt=clean_prompt,
            branch_id=resolved_branch,
            branch_label=branch_label,
            mode=selected_mode,
            voice_profile=selected_voice,
            answer_text=answer_text,
            offline_queued=bool(offline_mode),
        )

        return {
            "ok": True,
            "result": asdict(result),
            "quota": quota_status,
        }


if __name__ == "__main__":
    engine = HGMEBrainEngine(default_voice="Adam")
    user_acc = QuotaAccount(owner_id="user_01", role="member")
    out = engine.generate(
        prompt="Explain how a zero-trust edge worker protects API secrets",
        account=user_acc,
        mode="first-principles",
        voice_profile="Eva",
    )
    print(json.dumps(out, indent=2))

"""
GENIUS HGMA (Hive Global Mind Archive) — HGME Sync, Archive & Quota Ledger Module
File: hgme_sync.py
"""

from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
import json

from hgme_core import (
    CHILD_CREDIT_CEILING,
    CHILD_STORAGE_CEILING_MB,
    PARENT_CREDIT_CEILING,
    PARENT_STORAGE_CEILING_MB,
    DOMAIN_BRANCHES,
    QuotaAccount,
)


@dataclass
class QueuedEvent:
    event_name: str
    payload: Dict[str, Any]
    queued_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    synced: bool = False
    synced_at: Optional[str] = None


class HGMESyncManager:
    """
    Manages offline-queued Pub-Sub events, local/remote 23-branch JSON archive files,
    and parent/child quota accounting for HGME.
    """

    def __init__(self, archive_dir: str = "data") -> None:
        self.archive_dir = Path(archive_dir)
        self._pending_queue: List[QueuedEvent] = []
        self._branch_index: Dict[int, List[Dict[str, Any]]] = {bid: [] for bid in DOMAIN_BRANCHES}

    def branch_filename(self, branch_id: int) -> str:
        safe_id = int(branch_id) if int(branch_id) in DOMAIN_BRANCHES else 1
        return f"branch_{safe_id:02d}_archive.json"

    def enqueue_event(self, event_name: str, payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        ev = QueuedEvent(event_name=str(event_name), payload=dict(payload or {}))
        self._pending_queue.append(ev)
        return {"ok": True, "queued_count": len(self._pending_queue), "event": asdict(ev)}

    def pending_count(self) -> int:
        return sum(1 for item in self._pending_queue if not item.synced)

    def flush_queue(self) -> Dict[str, Any]:
        flushed = 0
        now_iso = datetime.now(timezone.utc).isoformat()
        for item in self._pending_queue:
            if not item.synced:
                item.synced = True
                item.synced_at = now_iso
                flushed += 1

        remaining = self.pending_count()
        return {
            "ok": True,
            "flushed": flushed,
            "remaining": remaining,
            "synced_at": now_iso,
        }

    def index_branch_entries(self, branch_id: int, entries: List[Dict[str, Any]]) -> Dict[str, Any]:
        bid = int(branch_id) if int(branch_id) in DOMAIN_BRANCHES else 1
        self._branch_index[bid] = list(entries or [])
        return {
            "ok": True,
            "branch_id": bid,
            "branch_label": DOMAIN_BRANCHES[bid],
            "indexed_count": len(self._branch_index[bid]),
        }

    def search_branch(self, branch_id: int, query: str) -> List[Dict[str, Any]]:
        bid = int(branch_id) if int(branch_id) in DOMAIN_BRANCHES else 1
        q = (query or "").strip().lower()
        records = self._branch_index.get(bid, [])
        if not q:
            return records
        return [
            rec
            for rec in records
            if q in json.dumps(rec, ensure_ascii=False).lower()
        ]

    def allocate_child_quota(
        self,
        parent_account: QuotaAccount,
        child_id: str,
        requested_credits: int = CHILD_CREDIT_CEILING,
        requested_storage_mb: float = CHILD_STORAGE_CEILING_MB,
    ) -> Dict[str, Any]:
        if parent_account.role != "developer":
            return {"ok": False, "error": "FORBIDDEN_ROLE", "message": "Only developer parent accounts can allocate child quotas."}

        clamped_credits = max(1, min(int(requested_credits), CHILD_CREDIT_CEILING))
        clamped_storage = max(0.5, min(float(requested_storage_mb), CHILD_STORAGE_CEILING_MB))

        if parent_account.credits_remaining < clamped_credits:
            return {
                "ok": False,
                "error": "INSUFFICIENT_PARENT_CREDITS",
                "parent_credits_remaining": parent_account.credits_remaining,
                "parent_credit_cap": PARENT_CREDIT_CEILING,
            }

        if (parent_account.storage_used_mb + clamped_storage) > PARENT_STORAGE_CEILING_MB:
            return {
                "ok": False,
                "error": "PARENT_STORAGE_CAP_EXCEEDED",
                "parent_storage_used_mb": parent_account.storage_used_mb,
                "parent_storage_cap_mb": PARENT_STORAGE_CEILING_MB,
            }

        parent_account.credits_remaining -= clamped_credits
        parent_account.storage_used_mb = round(parent_account.storage_used_mb + clamped_storage, 2)

        child_account = QuotaAccount(
            owner_id=str(child_id),
            role="member",
            credits_remaining=clamped_credits,
            storage_used_mb=0.0,
        )

        return {
            "ok": True,
            "child_account": asdict(child_account),
            "parent_credits_remaining": parent_account.credits_remaining,
            "parent_storage_used_mb": round(parent_account.storage_used_mb, 2),
        }


if __name__ == "__main__":
    sync_mgr = HGMESyncManager()
    sync_mgr.enqueue_event("hgme:query", {"prompt": "Reaction pathway analysis", "branch_id": 6})
    print("Pending before sync:", sync_mgr.pending_count())
    print("Flush result:", json.dumps(sync_mgr.flush_queue(), indent=2))
